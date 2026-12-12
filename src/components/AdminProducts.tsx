import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { auth } from "../firebase";
import { firestore } from "../firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { supabase, supabaseUrl, supabaseKey } from "../supabase";
import { verifyIsAdmin } from "../utils/admin";
import { buildAffiliateUrl, extractAsin } from "../utils/affiliate";
import {
  Product,
  getAllCatalogProducts,
  getCustomProducts,
  getDeletedProductIds,
  saveCustomProduct,
  deleteProduct,
  deleteMultipleProducts,
  restoreProduct,
  resetCatalogToDefaults,
  syncProductsFromSupabase,
  getProductPath,
} from "../data/products";
import ProductCard from "./ProductCard";
import {
  PlusCircleIcon,
  HomeIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  TrashIcon,
  TagIcon,
  ShoppingBagIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  ArrowTopRightOnSquareIcon,
  XMarkIcon,
  EyeIcon,
  BoltIcon,
  ArrowPathIcon,
  CloudArrowUpIcon,
  PhotoIcon,
} from "@heroicons/react/24/solid";
import { uploadProductImageToR2 } from "../utils/r2Storage";
import { fetchProductDataFromUrl } from "../utils/amazonUrlParser";

// ==========================================
// CONSTANTS & TYPES
// ==========================================

const CATEGORIES = [
  "Audio & Wearables",
  "Mobiles & Tech",
  "Computers & Tech",
  "Home & Kitchen",
  "Books & Mindset",
  "Health & Wellness",
  "Automotive & Riding",
  "Fitness & Sports",
  "Fashion & Apparel",
  "Gadgets",
  "Everyday Essentials",
  "Other",
] as const;

const BADGES = [
  "Top Value Pick",
  "Editor's Choice",
  "Best Seller",
  "Flagship Audio",
  "Trending Now",
  "Premium Pick",
  "Budget Hero",
] as const;

interface SpecRow {
  key: string;
  value: string;
}

interface ProductFormState {
  name: string;
  asin: string;
  category: string;
  customCategory: string;
  url: string;
  price: string;
  mrp: string;
  editorBadge: string;
  image: string;
  image1: string;
  image2: string;
  shortDetail: string;
  summary: string;
  prosText: string;
  consText: string;
  whoItsFor: string;
  yearnitScore: string;
  verdictLine: string;
  bestFor: string;
  skipIf: string;
  rating: string;
  ratingCount: string;
  specRows: SpecRow[];
}

const INITIAL_FORM_STATE: ProductFormState = {
  name: "",
  asin: "",
  category: CATEGORIES[0],
  customCategory: "",
  url: "",
  price: "",
  mrp: "",
  editorBadge: BADGES[0],
  image: "",
  image1: "",
  image2: "",
  shortDetail: "",
  summary: "",
  prosText: "",
  consText: "",
  whoItsFor: "",
  yearnitScore: "",
  verdictLine: "",
  bestFor: "",
  skipIf: "",
  rating: "",
  ratingCount: "",
  specRows: [
    { key: "Brand", value: "" },
    { key: "Warranty", value: "1 Year Official Warranty" },
  ],
};

interface StatusMessageState {
  type: "success" | "error";
  text: string;
  undoId?: string;
}

interface FetchFeedbackState {
  type: "success" | "error" | "info";
  message: string;
}

// ==========================================
// DATABASE PERSISTENCE SERVICES (EXTRACTED)
// ==========================================

interface DatabaseSyncResult {
  synced: boolean;
  error?: string;
}

/**
 * Persist product to Supabase (SDK with REST fallback) and Firestore
 */
async function persistProductToDatabase(
  finalId: string,
  product: Product
): Promise<DatabaseSyncResult> {
  const corePayload = {
    id: finalId,
    name: product.name,
    price: product.price ? String(product.price).trim() : null,
    image: product.image.trim(),
    image1: product.image1 ? String(product.image1).trim() : null,
    image2: product.image2 ? String(product.image2).trim() : null,
    url: product.url,
  };

  const extendedPayload = {
    ...corePayload,
    mrp: product.mrp ? String(product.mrp).trim() : null,
    category: product.category || null,
    yearnit_score: typeof product.yearnitScore === "number" ? product.yearnitScore : null,
    verdict_line: product.verdictLine || null,
    best_for: product.bestFor || null,
    skip_if: product.skipIf || null,
  };

  let supabaseSynced = false;
  let supabaseErrorMsg = "";

  // 1. Primary: Supabase SDK upsert (extended verdict columns first, fallback to core columns if schema hasn't migrated)
  try {
    let { error: sbError } = await supabase.from("products").upsert(extendedPayload, {
      onConflict: "id",
    });
    if (sbError) {
      const retry = await supabase.from("products").upsert(corePayload, {
        onConflict: "id",
      });
      sbError = retry.error;
    }
    if (!sbError) {
      supabaseSynced = true;
    } else {
      supabaseErrorMsg = sbError.message;
    }
  } catch (sdkErr) {
    supabaseErrorMsg = sdkErr instanceof Error ? sdkErr.message : String(sdkErr);
  }

  const supabasePayload = corePayload;

  // 2. Secondary: Supabase Direct REST Fallback
  if (!supabaseSynced) {
    try {
      const restRes = await fetch(`${supabaseUrl}/rest/v1/products?on_conflict=id`, {
        method: "POST",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify(supabasePayload),
      });

      if (restRes.ok || restRes.status === 201 || restRes.status === 200 || restRes.status === 204) {
        supabaseSynced = true;
        supabaseErrorMsg = "";
      } else {
        const errText = await restRes.text();
        supabaseErrorMsg = errText || `HTTP ${restRes.status}`;
      }
    } catch (restErr) {
      supabaseErrorMsg = restErr instanceof Error ? restErr.message : String(restErr);
    }
  }

  // 3. Firestore Sync (non-blocking)
  try {
    await setDoc(doc(firestore, "products", finalId), product);
  } catch (err) {
    console.warn("Firestore sync skipped:", err);
  }

  return { synced: supabaseSynced, error: supabaseErrorMsg };
}

/**
 * Remove product from remote Supabase & Firestore databases
 */
async function removeProductFromDatabase(productId: string): Promise<void> {
  try {
    const { error: sbErr } = await supabase.from("products").delete().eq("id", productId);
    if (sbErr) {
      await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(productId)}`, {
        method: "DELETE",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      });
    }
  } catch (sbErr) {
    console.warn("Supabase delete notice:", sbErr);
  }

  try {
    await deleteDoc(doc(firestore, "products", productId));
  } catch (err) {
    console.warn("Firestore delete skipped:", err);
  }
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AdminProducts() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customProducts, setCustomProducts] = useState<Product[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [statusMessage, setStatusMessage] = useState<StatusMessageState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  // Consolidated Form State
  const [form, setForm] = useState<ProductFormState>(INITIAL_FORM_STATE);

  // URL Auto-Fetch feature state
  const [isFetchingUrlData, setIsFetchingUrlData] = useState(false);
  const [fetchFeedback, setFetchFeedback] = useState<FetchFeedbackState | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<"image" | "image1" | "image2" | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  // Helper to update specific form field
  const updateFormField = useCallback(<K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const resetForm = useCallback(() => {
    setForm(INITIAL_FORM_STATE);
  }, []);

  // Upload image to Cloudflare R2 bucket: yearnit-storage/Product-image/
  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: "image" | "image1" | "image2"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file (PNG, JPG, WebP, AVIF).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Image size must be under 10MB.");
      return;
    }

    setUploadingSlot(slot);
    setUploadError(null);

    try {
      const res = await uploadProductImageToR2(file, {
        slot,
        productId: form.asin || "custom_product",
        filename: file.name,
      });

      updateFormField(slot, res.url);
      setStatusMessage({
        type: "success",
        text: `Image uploaded & stored in yearnit-storage/Product-image/ (${file.name})`,
      });
    } catch (err: any) {
      console.error("Product image upload failed:", err);
      const msg = err.message || "Failed to upload image to Cloudflare R2";
      setUploadError(msg);
      setStatusMessage({
        type: "error",
        text: msg,
      });
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
  };

  // Auto-Fetch data from Amazon URL
  const handleAutoFetch = async (targetUrl?: string) => {
    const urlToFetch = (targetUrl !== undefined ? targetUrl : form.url).trim();
    if (!urlToFetch) {
      setFetchFeedback({
        type: "error",
        message: "Please enter or paste an Amazon product URL first.",
      });
      return;
    }

    setIsFetchingUrlData(true);
    setFetchFeedback({
      type: "info",
      message: "Scraping live product page, prices, specs & high-resolution imagery from URL...",
    });

    try {
      const data = await fetchProductDataFromUrl(urlToFetch);

      const hasCategory = (CATEGORIES as readonly string[]).includes(data.category);
      const isOther = !hasCategory && Boolean(data.category);

      setForm((prev) => ({
        ...prev,
        name: data.name || "",
        asin: data.asin || "",
        url: data.url || urlToFetch,
        category: isOther ? "Other" : data.category || prev.category,
        customCategory: isOther ? data.category : prev.customCategory,
        price: data.price || "",
        mrp: data.mrp || "",
        rating: data.rating || "",
        ratingCount: data.ratingCount || "",
        image: data.image || "",
        image1: data.image1 || "",
        image2: data.image2 || "",
        editorBadge: data.editorBadge || prev.editorBadge,
        shortDetail: data.shortDetail || prev.shortDetail,
        summary: data.summary || prev.summary,
        prosText: data.pros?.length ? data.pros.join("\n") : prev.prosText,
        consText: data.cons?.length ? data.cons.join("\n") : prev.consText,
        whoItsFor: data.whoItsFor || prev.whoItsFor,
        specRows: data.specs && Object.keys(data.specs).length > 0
          ? Object.entries(data.specs).map(([key, value]) => ({ key, value }))
          : prev.specRows,
      }));

      setFetchFeedback({
        type: "success",
        message: `✨ Verified product data extracted: "${(data.name || '').substring(0, 42)}..." | Price: ₹${data.price} | MRP: ₹${data.mrp}. All input fields have been populated.`,
      });
    } catch (err: unknown) {
      setFetchFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to extract product data from URL.",
      });
    } finally {
      setIsFetchingUrlData(false);
    }
  };

  // Synchronize route query with add form toggle
  useEffect(() => {
    const locState = location.state as { openAdd?: boolean } | null;
    if (location.search.includes("add=true") || locState?.openAdd) {
      setShowAddForm(true);
    }
  }, [location]);

  // Authentication check
  useEffect(() => {
    let isMounted = true;
    const checkAccess = async (user: User | null) => {
      const verified = await verifyIsAdmin(user);
      if (isMounted) {
        setIsAdmin(verified);
        if (!verified) navigate("/");
      }
    };

    const unsubscribe = onAuthStateChanged(auth, checkAccess);
    checkAccess(auth.currentUser);

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [navigate]);

  // Load catalog
  const refreshCatalog = useCallback(() => {
    setProducts(getAllCatalogProducts());
    setCustomProducts(getCustomProducts());
    setDeletedIds(getDeletedProductIds());
  }, []);

  useEffect(() => {
    refreshCatalog();
    syncProductsFromSupabase();
    const handleUpdate = () => refreshCatalog();
    window.addEventListener("catalogUpdated", handleUpdate);
    return () => window.removeEventListener("catalogUpdated", handleUpdate);
  }, [refreshCatalog]);

  // Filter products by search and category
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const catFilter = selectedCategoryFilter.toLowerCase();

    return products.filter((p) => {
      const matchesSearch =
        q.length === 0 ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q);

      const matchesCat =
        catFilter === "all" ||
        (p.category || "").toLowerCase() === catFilter;

      return matchesSearch && matchesCat;
    });
  }, [products, searchQuery, selectedCategoryFilter]);

  // Live preview product object
  const previewProduct: Product = useMemo(() => {
    const finalCategory = form.customCategory.trim() || form.category;
    const pros = form.prosText.split("\n").map((s) => s.trim()).filter(Boolean);
    const cons = form.consText.split("\n").map((s) => s.trim()).filter(Boolean);
    const specsMap: { [key: string]: string } = {};
    form.specRows.forEach((r) => {
      if (r.key.trim() && r.value.trim()) {
        specsMap[r.key.trim()] = r.value.trim();
      }
    });

    return {
      id: form.asin.trim().toUpperCase() || "B0_PREVIEW",
      name: form.name.trim() || "Sample Product Title - High Performance Specifications",
      category: finalCategory,
      price: form.price.trim() || "1,999",
      mrp: form.mrp.trim() || "3,999",
      rating: form.rating ? parseFloat(form.rating) || undefined : undefined,
      ratingCount: form.ratingCount ? parseInt(form.ratingCount, 10) || undefined : undefined,
      image: form.image.trim() || "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=60",
      image1: form.image1.trim() || undefined,
      image2: form.image2.trim() || undefined,
      url: form.url.trim() || "https://www.amazon.in",
      editorBadge: form.editorBadge.trim() || undefined,
      shortDetail: form.shortDetail.trim() || "Active Noise Cancellation • 30-Hour Battery Life • Fast USB-C Charging",
      summary: form.summary.trim() || "An in-depth review evaluating design, durability, daily convenience, and audio fidelity.",
      pros: pros.length > 0 ? pros : ["Premium sound profile", "Fast charging capability"],
      cons: cons.length > 0 ? cons : ["Carrying pouch not included"],
      whoItsFor: form.whoItsFor.trim() || "Commuters, students, and professionals.",
      yearnitScore: form.yearnitScore ? parseFloat(form.yearnitScore) || undefined : undefined,
      verdictLine: form.verdictLine.trim() || undefined,
      bestFor: form.bestFor.trim() || undefined,
      skipIf: form.skipIf.trim() || undefined,
      specs: Object.keys(specsMap).length > 0 ? specsMap : { Warranty: "1 Year Official Brand Warranty" },
    };
  }, [form]);

  // Spec row helpers
  const handleAddSpecRow = () => {
    updateFormField("specRows", [...form.specRows, { key: "", value: "" }]);
  };

  const handleRemoveSpecRow = (idx: number) => {
    updateFormField("specRows", form.specRows.filter((_, i) => i !== idx));
  };

  const handleSpecChange = (idx: number, field: "key" | "value", val: string) => {
    updateFormField(
      "specRows",
      form.specRows.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  // Form Submit Handler
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!form.name.trim()) {
      setStatusMessage({ type: "error", text: "Product title is required." });
      return;
    }

    if (!form.image.trim()) {
      setStatusMessage({ type: "error", text: "Primary image URL is required." });
      return;
    }

    if (!form.url.trim()) {
      setStatusMessage({ type: "error", text: "Amazon Product URL is required." });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const extractedAsin = extractAsin(form.url.trim());
      const finalId =
        form.asin.trim().toUpperCase() ||
        extractedAsin ||
        `PROD-${Date.now().toString(36).toUpperCase()}`;

      const finalCategory = form.customCategory.trim() || form.category;
      const pros = form.prosText.split("\n").map((s) => s.trim()).filter(Boolean);
      const cons = form.consText.split("\n").map((s) => s.trim()).filter(Boolean);
      const specsMap: { [key: string]: string } = {};
      form.specRows.forEach((r) => {
        if (r.key.trim() && r.value.trim()) {
          specsMap[r.key.trim()] = r.value.trim();
        }
      });

      const newProduct: Product = {
        id: finalId,
        name: form.name.trim(),
        category: finalCategory,
        price: form.price.trim() || undefined,
        mrp: form.mrp.trim() || undefined,
        rating: form.rating ? parseFloat(form.rating) || undefined : undefined,
        ratingCount: form.ratingCount ? parseInt(form.ratingCount, 10) || undefined : undefined,
        priceTimestamp:
          new Date().toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
          }) + " IST",
        lastUpdated: new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        image: form.image.trim(),
        image1: form.image1.trim() || undefined,
        image2: form.image2.trim() || undefined,
        url: buildAffiliateUrl(form.url.trim()),
        editorBadge: form.editorBadge.trim() || undefined,
        shortDetail: form.shortDetail.trim() || undefined,
        summary: form.summary.trim() || undefined,
        pros: pros.length > 0 ? pros : undefined,
        cons: cons.length > 0 ? cons : undefined,
        whoItsFor: form.whoItsFor.trim() || undefined,
        yearnitScore: form.yearnitScore ? parseFloat(form.yearnitScore) || undefined : undefined,
        verdictLine: form.verdictLine.trim() || undefined,
        bestFor: form.bestFor.trim() || undefined,
        skipIf: form.skipIf.trim() || undefined,
        specs: Object.keys(specsMap).length > 0 ? specsMap : undefined,
      };

      // 1. Save locally and emit broadcast event
      saveCustomProduct(newProduct);

      // 2. Persist to Supabase & Firestore
      const syncResult = await persistProductToDatabase(finalId, newProduct);

      if (syncResult.synced) {
        setStatusMessage({
          type: "success",
          text: `Product "${newProduct.name}" successfully added to Supabase database & catalog! 🎉`,
        });
      } else {
        setStatusMessage({
          type: "error",
          text: `Product was saved locally, but Supabase sync reported an issue: ${syncResult.error}. Please check network.`,
        });
      }

      resetForm();
      setShowAddForm(false);
      refreshCatalog();
    } catch (err) {
      console.error("Failed to add product:", err);
      setStatusMessage({
        type: "error",
        text: "Could not add product. Please check values and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete product handler
  const confirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    const prod = productToDelete;

    try {
      deleteProduct(prod.id);
      await removeProductFromDatabase(prod.id);

      setStatusMessage({
        type: "success",
        text: `Product "${prod.name}" was removed from the store catalog.`,
        undoId: prod.id,
      });
      refreshCatalog();
    } catch (err) {
      console.error("Error removing product:", err);
      setStatusMessage({
        type: "error",
        text: `Could not delete product ${prod.id}. Please try again.`,
      });
    } finally {
      setIsDeleting(false);
      setProductToDelete(null);
    }
  };

  const isAllSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedProductIds.includes(p.id));

  const isSomeSelected =
    selectedProductIds.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const visibleSet = new Set(filteredProducts.map((p) => p.id));
      setSelectedProductIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const newSelected = new Set(selectedProductIds);
      filteredProducts.forEach((p) => newSelected.add(p.id));
      setSelectedProductIds(Array.from(newSelected));
    }
  };

  const toggleSelectProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const confirmBulkDelete = async () => {
    if (!selectedProductIds.length) return;
    setIsBulkDeleting(true);
    const count = selectedProductIds.length;
    const idsToDelete = [...selectedProductIds];

    try {
      // 1. Delete locally & fire catalogUpdated
      deleteMultipleProducts(idsToDelete);

      // 2. Cloud DB sync (Supabase)
      try {
        const { error: sbErr } = await supabase.from("products").delete().in("id", idsToDelete);
        if (sbErr) {
          for (const id of idsToDelete) {
            await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(id)}`, {
              method: "DELETE",
              headers: {
                apikey: supabaseKey,
                Authorization: `Bearer ${supabaseKey}`,
              },
            }).catch(() => {});
          }
        }
      } catch (sbErr) {
        console.warn("Supabase bulk delete notice:", sbErr);
      }

      // 3. Firestore delete
      try {
        for (const id of idsToDelete) {
          await deleteDoc(doc(firestore, "products", id)).catch(() => {});
        }
      } catch (fsErr) {
        console.warn("Firestore bulk delete notice:", fsErr);
      }

      setSelectedProductIds([]);
      setShowBulkDeleteModal(false);
      setStatusMessage({
        type: "success",
        text: `Successfully deleted ${count} selected product${count > 1 ? "s" : ""} from catalog.`,
      });
      refreshCatalog();
    } catch (err) {
      console.error("Bulk delete error:", err);
      setStatusMessage({
        type: "error",
        text: "Could not complete bulk deletion. Please try again.",
      });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleUndo = (productId: string) => {
    restoreProduct(productId);
    setStatusMessage({
      type: "success",
      text: "Product restored to store catalog successfully! 🎉",
    });
    refreshCatalog();
  };

  const handleRestoreAll = () => {
    if (window.confirm("Are you sure you want to restore all default catalog products?")) {
      resetCatalogToDefaults();
      setStatusMessage({
        type: "success",
        text: "Default store catalog has been restored.",
      });
      refreshCatalog();
    }
  };

  if (isAdmin === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-gray-600 text-sm font-semibold">Verifying Administrator Access...</p>
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-gray-900 font-poppins">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => navigate("/admin/dashboard")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition"
            >
              <ArrowLeftIcon className="w-4 h-4 text-gray-500" />
              <span className="hidden xs:inline">Admin Dashboard</span>
              <span className="xs:hidden">Dashboard</span>
            </button>
            <button
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition hidden sm:inline-flex"
            >
              <HomeIcon className="w-4 h-4 text-gray-500" />
              <span>Storefront</span>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-sm transition"
            >
              {showAddForm ? (
                <>
                  <XMarkIcon className="w-4 h-4" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <PlusCircleIcon className="w-4 h-4" />
                  <span>Add New Product</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Status Notification */}
        {statusMessage && (
          <div
            className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between border ${
              statusMessage.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />
              <span className="truncate">{statusMessage.text}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {statusMessage.undoId && (
                <button
                  type="button"
                  onClick={() => handleUndo(statusMessage.undoId!)}
                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs shadow-xs transition"
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="p-1 hover:opacity-70 text-gray-500"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Title & Stats */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Catalog & Manual Product Manager
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Add custom products, affiliate links, pricing, multi-image carousels, and editorial reviews to your storefront.
            </p>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider">Total Products</p>
              <h3 className="text-xl sm:text-2xl font-black text-gray-900 mt-1">{products.length}</h3>
            </div>
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <ShoppingBagIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider">Custom Added</p>
              <h3 className="text-xl sm:text-2xl font-black text-purple-700 mt-1">{customProducts.length}</h3>
            </div>
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <SparklesIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider">Categories</p>
              <h3 className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                {new Set(products.map((p) => p.category)).size}
              </h3>
            </div>
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <TagIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>
        </div>

        {/* Expandable Manual Product Creation Form */}
        {showAddForm && (
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 shadow-xl p-4 sm:p-8 animate-fade-in space-y-5 sm:space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <PlusCircleIcon className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Add New Product to Store Catalog</h2>
                  <p className="text-xs text-gray-500">Fill in product information, Amazon link, and reviews.</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Form Fields (7 cols) */}
              <form onSubmit={handleFormSubmit} className="lg:col-span-7 space-y-4">
                {/* 🚀 Quick Add: Auto-Fetch from Product URL */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent border border-amber-300/60 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 bg-amber-400 text-slate-950 rounded-lg shadow-xs">
                        <BoltIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-gray-900 flex items-center gap-1.5">
                          <span>Live URL Scraper &amp; Auto-Fill</span>
                          <span className="text-[10px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider">
                            Live Scraper
                          </span>
                        </h3>
                        <p className="text-[11px] text-gray-500">
                          Paste any Amazon product link to scrape live Title, ASIN, Real Price, MRP, High-Res Images &amp; Specs.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        type="url"
                        value={form.url}
                        onChange={(e) => updateFormField("url", e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAutoFetch();
                          }
                        }}
                        onPaste={(e) => {
                          const pasted = e.clipboardData.getData("text")?.trim();
                          if (pasted && (pasted.includes("amazon") || pasted.includes("amzn") || pasted.includes("a.co") || pasted.startsWith("http"))) {
                            updateFormField("url", pasted);
                            setTimeout(() => handleAutoFetch(pasted), 50);
                          }
                        }}
                        placeholder="Paste Amazon product link (e.g. https://www.amazon.in/dp/B0CHX1W1XY...)"
                        className="w-full pl-3.5 pr-8 py-2.5 text-xs sm:text-sm bg-white border border-amber-300/80 rounded-xl outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-400/20 text-gray-900 placeholder-gray-400 font-medium"
                      />
                      {form.url && (
                        <button
                          type="button"
                          onClick={() => updateFormField("url", "")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                        >
                          <XMarkIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAutoFetch()}
                      disabled={isFetchingUrlData}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 active:from-amber-600 active:to-amber-700 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-sm hover:shadow transition disabled:opacity-50 flex-shrink-0 cursor-pointer"
                    >
                      {isFetchingUrlData ? (
                        <>
                          <ArrowPathIcon className="w-4 h-4 animate-spin" />
                          <span>Scraping Data...</span>
                        </>
                      ) : (
                        <>
                          <BoltIcon className="w-4 h-4" />
                          <span>⚡ Scrape from URL</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Feedback Message */}
                  {fetchFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs flex items-start gap-2.5 transition-all ${
                        fetchFeedback.type === "success"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : fetchFeedback.type === "error"
                          ? "bg-red-50 text-red-800 border border-red-200"
                          : "bg-blue-50 text-blue-800 border border-blue-200"
                      }`}
                    >
                      {fetchFeedback.type === "success" && (
                        <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      )}
                      {fetchFeedback.type === "error" && (
                        <XMarkIcon className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                      )}
                      {fetchFeedback.type === "info" && (
                        <ArrowPathIcon className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5 animate-spin" />
                      )}
                      <span className="flex-1 font-medium leading-relaxed">
                        {fetchFeedback.message}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFetchFeedback(null)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                {/* 1. Title */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Product Title / Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => updateFormField("name", e.target.value)}
                    placeholder="e.g. Sony WH-1000XM5 Wireless Noise Canceling Headphones"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* 2. ASIN / ID & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Amazon ASIN / Product ID
                    </label>
                    <input
                      type="text"
                      value={form.asin}
                      onChange={(e) => updateFormField("asin", e.target.value.toUpperCase())}
                      placeholder="e.g. B09XS7JWHH (Auto-generated if empty)"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Department / Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => updateFormField("category", e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none bg-gray-50 focus:border-blue-500 cursor-pointer"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    {form.category === "Other" && (
                      <input
                        type="text"
                        value={form.customCategory}
                        onChange={(e) => updateFormField("customCategory", e.target.value)}
                        placeholder="Enter custom category name..."
                        className="mt-2 w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                      />
                    )}
                  </div>
                </div>

                {/* 3. Product URL & Editor Badge */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-gray-700">
                        Amazon Product URL <span className="text-red-500">*</span>
                      </label>
                      {form.url && (
                        <button
                          type="button"
                          onClick={() => handleAutoFetch()}
                          className="text-[11px] text-amber-600 hover:text-amber-700 font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <BoltIcon className="w-3 h-3 text-amber-500" />
                          <span>Scrape from URL</span>
                        </button>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <input
                        type="url"
                        required
                        value={form.url}
                        onChange={(e) => updateFormField("url", e.target.value)}
                        placeholder="https://www.amazon.in/dp/..."
                        className="w-full pr-16 px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAutoFetch()}
                        disabled={isFetchingUrlData || !form.url.trim()}
                        className="absolute right-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-950 transition disabled:opacity-40 cursor-pointer shadow-xs"
                      >
                        {isFetchingUrlData ? "..." : "Fetch"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Editorial Badge (Ribbon)
                    </label>
                    <input
                      type="text"
                      value={form.editorBadge}
                      onChange={(e) => updateFormField("editorBadge", e.target.value)}
                      placeholder="e.g. Top Value Pick, Editor's Choice"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* 4. Pricing & Rating */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Price (₹)</label>
                    <input
                      type="text"
                      value={form.price}
                      onChange={(e) => updateFormField("price", e.target.value)}
                      placeholder="e.g. 1,499"
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">M.R.P. (₹)</label>
                    <input
                      type="text"
                      value={form.mrp}
                      onChange={(e) => updateFormField("mrp", e.target.value)}
                      placeholder="e.g. 3,999"
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Rating (1-5)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={form.rating}
                      onChange={(e) => updateFormField("rating", e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Review Count</label>
                    <input
                      type="number"
                      value={form.ratingCount}
                      onChange={(e) => updateFormField("ratingCount", e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* 4b. Yearnit Verdict Card Fields */}
                <div className="bg-orange-50/50 border border-orange-200/80 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-[#F25C05] uppercase tracking-wider">
                    Yearnit Verdict Card (Product Page)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Yearnit Score (0–10)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="e.g. 8.3"
                        value={form.yearnitScore}
                        onChange={(e) => updateFormField("yearnitScore", e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl bg-white outline-none focus:border-[#F25C05]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">One-Line Verdict</label>
                      <input
                        type="text"
                        placeholder="e.g. Best battery life under ₹1,000"
                        value={form.verdictLine}
                        onChange={(e) => updateFormField("verdictLine", e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl bg-white outline-none focus:border-[#F25C05]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Best For (1 line)</label>
                      <input
                        type="text"
                        placeholder="e.g. Daily commuters who charge once a week"
                        value={form.bestFor}
                        onChange={(e) => updateFormField("bestFor", e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl bg-white outline-none focus:border-[#F25C05]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Skip If (1 line)</label>
                      <input
                        type="text"
                        placeholder="e.g. You need Active Noise Cancellation"
                        value={form.skipIf}
                        onChange={(e) => updateFormField("skipIf", e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl bg-white outline-none focus:border-[#F25C05]"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. Images (Upload to yearnit-storage/Product-image/ & Multi-Image Carousel Support) */}
                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label className="block text-xs font-bold text-gray-700">
                      Product Images & Upload (Multi-Image Carousel) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] text-amber-700 font-medium flex items-center gap-1">
                      <CloudArrowUpIcon className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                      <span>Saves to <strong>yearnit-storage/Product-image/</strong></span>
                    </span>
                  </div>

                  {uploadError && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-medium">
                      {uploadError}
                    </div>
                  )}

                  {/* Primary Image Upload & Input */}
                  <div className="bg-gray-50/70 p-3 rounded-2xl border border-gray-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800">Primary Product Image <span className="text-red-500">*</span></span>
                      {form.image && (
                        <span className="text-[10px] text-gray-500 font-mono truncate max-w-[200px]">
                          {form.image.includes("Product-image") ? "✓ Stored in R2" : "External URL"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch gap-2">
                      <input
                        type="url"
                        required
                        value={form.image}
                        onChange={(e) => updateFormField("image", e.target.value)}
                        placeholder="Paste image URL OR click Upload Image →"
                        className="flex-1 px-3.5 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-blue-500 bg-white"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-gray-950 font-bold text-xs rounded-xl shadow-xs cursor-pointer transition flex-shrink-0">
                        {uploadingSlot === "image" ? (
                          <>
                            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading to R2...</span>
                          </>
                        ) : (
                          <>
                            <CloudArrowUpIcon className="w-4 h-4" />
                            <span>Upload Image</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingSlot !== null}
                          onChange={(e) => handleImageFileUpload(e, "image")}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Image Preview Thumbnail */}
                    {form.image && (
                      <div className="flex items-center gap-3 pt-1 border-t border-gray-200/50">
                        <img
                          src={form.image}
                          alt="Primary preview"
                          className="w-12 h-12 object-contain rounded-xl bg-white p-1 border border-gray-200 flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-gray-800 truncate">
                            {form.image}
                          </p>
                          <p className="text-[10px] text-emerald-600 font-medium">
                            {form.image.includes("Product-image")
                              ? "✓ Ready in yearnit-storage/Product-image/"
                              : "Live image source connected"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateFormField("image", "")}
                          className="p-1 text-gray-400 hover:text-red-500 transition"
                          title="Remove image"
                        >
                          <XMarkIcon className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Additional Carousel Images (Image 1 & Image 2) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Additional Image 1 */}
                    <div className="bg-gray-50/70 p-2.5 rounded-2xl border border-gray-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-gray-700">Additional Image 1 (Optional)</span>
                        {form.image1 && (
                          <button
                            type="button"
                            onClick={() => updateFormField("image1", "")}
                            className="text-[10px] text-red-500 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={form.image1}
                          onChange={(e) => updateFormField("image1", e.target.value)}
                          placeholder="Image 1 URL or Upload"
                          className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-xl outline-none focus:border-blue-500 bg-white"
                        />
                        <label className="p-2 bg-white hover:bg-gray-100 border border-gray-200 rounded-xl cursor-pointer text-gray-700 hover:text-gray-900 transition flex-shrink-0" title="Upload Image 1 to R2">
                          {uploadingSlot === "image1" ? (
                            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin text-amber-600" />
                          ) : (
                            <PhotoIcon className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot !== null}
                            onChange={(e) => handleImageFileUpload(e, "image1")}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {form.image1 && (
                        <div className="flex items-center gap-2">
                          <img
                            src={form.image1}
                            alt="Image 1 preview"
                            className="w-8 h-8 object-contain rounded-lg bg-white p-0.5 border border-gray-200 flex-shrink-0"
                          />
                          <span className="text-[10px] text-gray-500 truncate">{form.image1}</span>
                        </div>
                      )}
                    </div>

                    {/* Additional Image 2 */}
                    <div className="bg-gray-50/70 p-2.5 rounded-2xl border border-gray-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-gray-700">Additional Image 2 (Optional)</span>
                        {form.image2 && (
                          <button
                            type="button"
                            onClick={() => updateFormField("image2", "")}
                            className="text-[10px] text-red-500 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={form.image2}
                          onChange={(e) => updateFormField("image2", e.target.value)}
                          placeholder="Image 2 URL or Upload"
                          className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-xl outline-none focus:border-blue-500 bg-white"
                        />
                        <label className="p-2 bg-white hover:bg-gray-100 border border-gray-200 rounded-xl cursor-pointer text-gray-700 hover:text-gray-900 transition flex-shrink-0" title="Upload Image 2 to R2">
                          {uploadingSlot === "image2" ? (
                            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin text-amber-600" />
                          ) : (
                            <PhotoIcon className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot !== null}
                            onChange={(e) => handleImageFileUpload(e, "image2")}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {form.image2 && (
                        <div className="flex items-center gap-2">
                          <img
                            src={form.image2}
                            alt="Image 2 preview"
                            className="w-8 h-8 object-contain rounded-lg bg-white p-0.5 border border-gray-200 flex-shrink-0"
                          />
                          <span className="text-[10px] text-gray-500 truncate">{form.image2}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 6. Short Highlights & Review Summary */}
                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Short Spec Highlights (Subtitle)
                    </label>
                    <input
                      type="text"
                      value={form.shortDetail}
                      onChange={(e) => updateFormField("shortDetail", e.target.value)}
                      placeholder="e.g. 40mm Drivers • 40H Playback • Active Noise Cancellation"
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Editorial Review & Summary
                    </label>
                    <textarea
                      rows={3}
                      value={form.summary}
                      onChange={(e) => updateFormField("summary", e.target.value)}
                      placeholder="Detailed evaluation of product performance, ergonomics, build quality, and value..."
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* 7. Pros & Cons (Strengths & Tradeoffs) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                  <div>
                    <label className="block text-xs font-bold text-emerald-800 mb-1">
                      Key Strengths (Pros - One per line)
                    </label>
                    <textarea
                      rows={3}
                      value={form.prosText}
                      onChange={(e) => updateFormField("prosText", e.target.value)}
                      placeholder="Rich, detailed bass&#10;All-day comfort with plush earcups&#10;Fast USB-C charging"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-emerald-500 bg-emerald-50/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-amber-800 mb-1">
                      Tradeoffs (Cons - One per line)
                    </label>
                    <textarea
                      rows={3}
                      value={form.consText}
                      onChange={(e) => updateFormField("consText", e.target.value)}
                      placeholder="No multipoint Bluetooth pairing&#10;Earcups do not fold completely flat"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-amber-500 bg-amber-50/20"
                    />
                  </div>
                </div>

                {/* 8. Who It's For */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Audience Recommendation (Who It's For)
                  </label>
                  <input
                    type="text"
                    value={form.whoItsFor}
                    onChange={(e) => updateFormField("whoItsFor", e.target.value)}
                    placeholder="e.g. Commuters, remote workers, and audiophiles seeking high fidelity."
                    className="w-full px-3.5 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                  />
                </div>

                {/* 9. Technical Specifications */}
                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-gray-700">
                      Technical Specifications
                    </label>
                    <button
                      type="button"
                      onClick={handleAddSpecRow}
                      className="text-xs text-blue-600 hover:underline font-semibold"
                    >
                      + Add Spec Field
                    </button>
                  </div>
                  <div className="space-y-2">
                    {form.specRows.map((row, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.key}
                          onChange={(e) => handleSpecChange(idx, "key", e.target.value)}
                          placeholder="Spec Name (e.g. Battery)"
                          className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg outline-none"
                        />
                        <input
                          type="text"
                          value={row.value}
                          onChange={(e) => handleSpecChange(idx, "value", e.target.value)}
                          placeholder="Value (e.g. 40 Hours)"
                          className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg outline-none"
                        />
                        {form.specRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSpecRow(idx)}
                            className="p-1.5 text-gray-400 hover:text-red-500"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit CTA */}
                <div className="pt-4 border-t border-gray-100 flex flex-col-reverse xs:flex-row items-stretch xs:items-center justify-end gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="w-full xs:w-auto px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full xs:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-md transition disabled:opacity-50 text-center"
                  >
                    {isSubmitting ? "Adding Product..." : "Save Product to Store"}
                  </button>
                </div>
              </form>

              {/* Right Column: Live Card Preview (5 cols) */}
              <div className="lg:col-span-5 bg-gray-50/70 p-5 rounded-2xl border border-gray-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 mb-1">
                  <EyeIcon className="w-4 h-4 text-blue-600" />
                  <span>Live Storefront Card Preview</span>
                </div>
                <div className="max-w-[280px] sm:max-w-[320px] mx-auto">
                  <ProductCard product={previewProduct} />
                </div>
                <p className="text-[11px] text-gray-400 text-center">
                  This preview renders with live 3-second carousel transitions, pricing badges, and direct Amazon affiliate links.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Catalog Search & Filter Bar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-2xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products by title, ASIN, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
            {filteredProducts.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAll}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition ${
                  isAllSelected
                    ? "bg-amber-500 text-gray-950 border-amber-500"
                    : selectedProductIds.length > 0
                    ? "bg-amber-50 text-amber-900 border-amber-300"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-200"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isSomeSelected;
                  }}
                  onChange={() => {}}
                  className="w-3.5 h-3.5 rounded text-amber-500 focus:ring-amber-500 border-gray-300 cursor-pointer accent-amber-500 pointer-events-none"
                />
                <span>{isAllSelected ? "Deselect All" : `Select All (${filteredProducts.length})`}</span>
              </button>
            )}
            {deletedIds.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreAll}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition"
                title="Restore all default catalog products"
              >
                Restore Defaults ({deletedIds.length})
              </button>
            )}
            <label htmlFor="category-filter" className="text-xs font-semibold text-gray-500 whitespace-nowrap">Category:</label>
            <select
              id="category-filter"
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 text-xs border border-gray-200 rounded-xl font-medium bg-gray-50 outline-none cursor-pointer"
            >
              <option value="all">All Departments ({products.length})</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Bulk Selection Action Bar */}
        {selectedProductIds.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 via-amber-100/60 to-amber-50 border border-amber-300/80 rounded-2xl p-3 sm:px-4 flex items-center justify-between gap-3 animate-fade-in shadow-xs">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-gray-900">
                <span className="text-amber-800 font-extrabold">{selectedProductIds.length}</span> product{selectedProductIds.length > 1 ? "s" : ""} selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedProductIds([])}
                className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-white border border-gray-200 rounded-xl transition"
              >
                Deselect All
              </button>
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
              >
                <TrashIcon className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedProductIds.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Products Table (Desktop & Tablet) & Cards (Mobile) */}
        <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
          {/* Mobile Product Card List (sm:hidden) */}
          <div className="sm:hidden divide-y divide-gray-100">
            {filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-xs">
                No products match your search.
              </div>
            ) : (
              filteredProducts.map((p) => {
                const isCustom = customProducts.some((c) => c.id.toUpperCase() === p.id.toUpperCase());
                const isChecked = selectedProductIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    className={`p-4 space-y-2.5 transition ${
                      isChecked ? "bg-amber-50/50" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectProduct(p.id)}
                        aria-label={`Select product ${p.name}`}
                        className="w-4 h-4 mt-1 rounded text-amber-500 focus:ring-amber-500 border-gray-300 cursor-pointer accent-amber-500 flex-shrink-0"
                      />
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-14 h-14 object-contain rounded-xl bg-gray-50 p-1 border border-gray-100 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          {isCustom ? (
                            <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-md border border-purple-100">
                              Custom Added
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-semibold rounded-md">
                              Curated Catalog
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-gray-400">{p.id}</span>
                        </div>
                        <h4 className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">{p.name}</h4>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                      <div>
                        <span className="font-extrabold text-gray-900">₹{p.price || "Check Price"}</span>
                        {p.mrp && <span className="text-[10px] text-gray-400 line-through ml-1.5">₹{p.mrp}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(getProductPath(p))}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold rounded-lg text-xs"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductToDelete(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-600 font-bold rounded-lg text-xs transition border border-red-200"
                          title="Delete product from catalog"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Tablet & Desktop Table (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={toggleSelectAll}
                      aria-label="Select all products"
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-gray-300 cursor-pointer accent-amber-500"
                    />
                  </th>
                  <th className="py-3.5 px-4">Item & Images</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price / MRP</th>
                  <th className="py-3.5 px-4">Rating</th>
                  <th className="py-3.5 px-4">Source</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-400 font-medium">
                      No products match your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const isCustom = customProducts.some((c) => c.id.toUpperCase() === p.id.toUpperCase());
                    const isChecked = selectedProductIds.includes(p.id);
                    return (
                      <tr
                        key={p.id}
                        className={`hover:bg-gray-50/60 transition ${
                          isChecked ? "bg-amber-50/60" : ""
                        }`}
                      >
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectProduct(p.id)}
                            aria-label={`Select product ${p.name}`}
                            className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-gray-300 cursor-pointer accent-amber-500"
                          />
                        </td>
                        <td className="py-3 px-4 max-w-sm">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-12 h-12 object-contain rounded-xl bg-gray-50 p-1 border border-gray-100 flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 truncate" title={p.name}>
                                {p.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-[10px] text-gray-400">ID: {p.id}</span>
                                {p.editorBadge && (
                                  <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded">
                                    {p.editorBadge}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600 font-medium">
                          {p.category || "General"}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-black text-gray-950 text-sm">₹{p.price || "Check Price"}</span>
                          {p.mrp && (
                            <span className="text-[11px] text-gray-400 line-through block">₹{p.mrp}</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-amber-600">★ {p.rating?.toFixed(1) || "4.5"}</span>
                          <span className="text-[10px] text-gray-400 block">({p.ratingCount || 1000} ratings)</span>
                        </td>
                        <td className="py-3 px-4">
                          {isCustom ? (
                            <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-lg border border-purple-100">
                              Custom Added
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-gray-100 text-gray-600 text-[10px] font-semibold rounded-lg">
                              Curated Catalog
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => navigate(getProductPath(p))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold rounded-xl text-xs transition"
                              title="View product detail page"
                            >
                              <span>View</span>
                              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(p)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-600 font-bold rounded-xl text-xs transition border border-red-200 hover:border-red-300"
                              title="Delete product from catalog"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => {
            if (!isDeleting) setProductToDelete(null);
          }}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 text-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0">
                <TrashIcon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-gray-950">
                  Delete Product from Catalog?
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  This will immediately remove this product from your live store catalog, carousels, and search results.
                </p>
              </div>
            </div>

            {/* Product Snapshot */}
            <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-200/80 flex items-center gap-3 mb-5">
              <img
                src={productToDelete.image}
                alt={productToDelete.name}
                className="w-14 h-14 object-contain rounded-xl bg-white p-1 border border-gray-100 flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-gray-900 line-clamp-2">
                  {productToDelete.name}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-extrabold text-gray-950">
                    ₹{productToDelete.price || "Check Price"}
                  </span>
                  <span className="font-mono text-[10px] text-gray-400">
                    ID: {productToDelete.id}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Removing...</span>
                  </>
                ) : (
                  <>
                    <TrashIcon className="w-4 h-4" />
                    <span>Yes, Delete Product</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteModal && selectedProductIds.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => {
            if (!isBulkDeleting) setShowBulkDeleteModal(false);
          }}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 text-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0">
                <TrashIcon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-gray-950">
                  Delete {selectedProductIds.length} Products?
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  This will immediately remove {selectedProductIds.length} selected products from your live store catalog, carousels, and search results.
                </p>
              </div>
            </div>

            {/* Selected Items Summary Preview */}
            <div className="bg-gray-50 rounded-2xl p-3 border border-gray-200/80 mb-5 max-h-40 overflow-y-auto divide-y divide-gray-100">
              {filteredProducts
                .filter((p) => selectedProductIds.includes(p.id))
                .map((p) => (
                  <div key={p.id} className="py-2 flex items-center gap-2.5 first:pt-0 last:pb-0">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-8 h-8 object-contain rounded-lg bg-white p-0.5 border border-gray-200 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-900 truncate">
                        {p.name}
                      </p>
                      <p className="text-[10px] text-gray-400 font-mono">
                        {p.id} • ₹{p.price || "Check Price"}
                      </p>
                    </div>
                  </div>
                ))}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => setShowBulkDeleteModal(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={confirmBulkDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50"
              >
                {isBulkDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Deleting {selectedProductIds.length}...</span>
                  </>
                ) : (
                  <>
                    <TrashIcon className="w-4 h-4" />
                    <span>Yes, Delete All Selected ({selectedProductIds.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
