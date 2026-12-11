import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";
import {
  XMarkIcon,
  CloudArrowUpIcon,
  CheckCircleIcon,
  PhotoIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/solid";
import { useScreenshotUpload } from "../utils/r2Storage";
import type { R2UploadResult } from "../utils/r2Storage";
import { metaEvents } from "../utils/tracking";

type Category = "order_proof" | "support" | "feedback";

interface UploadScreenshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: Category;
  orderId?: string;
  productName?: string;
  onUploadSuccess?: (result: R2UploadResult) => void;
}

/* ───────────────────────── Constants ───────────────────────── */

const MAX_BYTES = 10 * 1024 * 1024;
// Explicit whitelist: "image/*" would also let SVG (can carry scripts) and HEIC through.
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

const CATEGORIES: { id: Category; label: string }[] = [
  { id: "order_proof", label: "Order Proof" },
  { id: "support", label: "Help & Issue" },
  { id: "feedback", label: "Feedback" },
];

const SUCCESS_TEXT: Record<Category, string> = {
  order_proof: "Your order proof has been received and submitted for cashback verification.",
  support: "Thanks - our team has your screenshot and will look into the issue.",
  feedback: "Thanks for the feedback - we've received your screenshot.",
};

// Amazon India / global order IDs look like 402-1234567-8901234.
const AMAZON_ORDER_ID = /^\d{3}-\d{7}-\d{7}$/;

function validateImage(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return "Please upload a PNG, JPG or WebP image.";
  if (file.size > MAX_BYTES) return "Screenshot must be under 10 MB.";
  return null;
}

/* ───────────────────────── Component ───────────────────────── */

export default function UploadScreenshotModal({
  isOpen,
  onClose,
  defaultCategory = "order_proof",
  orderId: initialOrderId = "",
  productName,
  onUploadSuccess,
}: UploadScreenshotModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [orderId, setOrderId] = useState(initialOrderId);
  const [notes, setNotes] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const ids = useId();
  const { upload, isUploading, error, result, reset } = useScreenshotUpload();
  const resetRef = useRef(reset);
  resetRef.current = reset;

  /* Reset everything each time the modal opens (also covers the parent
     closing it directly via isOpen=false), using the latest props */
  useEffect(() => {
    if (!isOpen) return;
    resetRef.current();
    setSelectedFile(null);
    setCategory(defaultCategory);
    setOrderId(initialOrderId);
    setNotes("");
    setFileError(null);
  }, [isOpen, defaultCategory, initialOrderId]);

  /* Object URL preview: instant and light, unlike a 10 MB base64 data URL.
     Revoked whenever the file changes or the modal unmounts. */
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  /* One entry point for browse, drop and paste - all get the same checks */
  const acceptFile = useCallback((file: File | null | undefined) => {
    if (!file) return;
    const problem = validateImage(file);
    if (problem) {
      setFileError(problem);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  }, []);

  const clearFile = () => {
    setSelectedFile(null);
    setFileError(null);
  };

  const handleClose = useCallback(() => {
    if (isUploading) return; // don't abandon an upload half-way
    reset();
    setSelectedFile(null);
    setNotes("");
    setFileError(null);
    onClose();
  }, [isUploading, reset, onClose]);

  /* Clipboard paste (Ctrl+V) + Escape to close, only while open */
  useEffect(() => {
    if (!isOpen) return;

    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (!item) return; // plain-text paste into the inputs works as normal
      e.preventDefault();
      acceptFile(item.getAsFile());
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };

    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, acceptFile, handleClose]);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    acceptFile(e.target.files?.[0]);
    e.target.value = ""; // lets the user pick the same file again after removing it
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    acceptFile(e.dataTransfer.files?.[0]);
  };

  const trimmedOrderId = orderId.trim();
  const orderIdLooksWrong =
    category === "order_proof" && trimmedOrderId !== "" && !AMAZON_ORDER_ID.test(trimmedOrderId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile || isUploading) return;

    let res: R2UploadResult;
    try {
      res = await upload(selectedFile, {
        category,
        orderId: category === "order_proof" ? trimmedOrderId : "",
        filename: selectedFile.name,
        notes: notes.trim(), // previously typed but never sent
      });
    } catch {
      return; // the hook exposes the error message
    }
    if (!res?.success) return;

    // Tracking must never block the success callback.
    try {
      if (category === "order_proof") {
        metaEvents.submitApplication({
          content_name: "Order Proof Verification",
          content_category: "Cashback Claim",
        });
      } else {
        metaEvents.contact({ method: "screenshot_upload", category });
      }
    } catch (err) {
      console.warn("Tracking failed:", err);
    }

    onUploadSuccess?.(res);
  };

  const shownError = fileError || error;
  const title = productName ? "Verify Your Amazon Order" : "Upload Verification Screenshot";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in font-poppins"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose(); // click on the backdrop
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <CloudArrowUpIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 id={`${ids}-title`} className="text-sm font-bold text-slate-900">
                {title}
              </h3>
              <p className="text-[11px] text-slate-500">
                {productName
                  ? "Upload a screenshot of the 'Order Placed' screen to verify your cashback"
                  : "Your screenshot is stored securely and used only for verification"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            aria-label="Close"
            className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition disabled:opacity-40"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {result?.success ? (
            <div className="text-center py-6 space-y-4" role="status">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 mx-auto flex items-center justify-center shadow-inner">
                <CheckCircleIcon className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Screenshot Uploaded Successfully!</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{SUCCESS_TEXT[category]}</p>
              </div>
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={handleClose}
                  autoFocus
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {productName && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3 shadow-xs">
                  <div
                    aria-hidden="true"
                    className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center flex-shrink-0 text-sm shadow-xs"
                  >
                    🛍️
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 text-[13px]">Amazon checkout opened in a new tab!</p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Complete your purchase on Amazon, then capture your <strong>"Order Placed / Thank You"</strong>{" "}
                      screen and upload or paste (
                      <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono">Ctrl+V</kbd>
                      ) it below to claim your cashback.
                    </p>
                  </div>
                </div>
              )}

              {/* Category */}
              <fieldset>
                <legend className="block text-xs font-semibold text-slate-700 mb-1.5">Screenshot Purpose</legend>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(cat.id)}
                        className={`py-2 px-3 rounded-xl text-xs border text-center transition ${active
                            ? "bg-amber-500 text-slate-950 font-bold border-amber-500 shadow-xs"
                            : "bg-white text-slate-600 font-medium border-slate-200 hover:bg-slate-50"
                          }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Order ID */}
              {category === "order_proof" && (
                <div>
                  <label htmlFor={`${ids}-order`} className="block text-xs font-semibold text-slate-700 mb-1">
                    Order ID (Optional)
                  </label>
                  <input
                    id={`${ids}-order`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. 402-1234567-8901234"
                    aria-invalid={orderIdLooksWrong}
                    aria-describedby={orderIdLooksWrong ? `${ids}-order-hint` : undefined}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                  />
                  {orderIdLooksWrong && (
                    <p id={`${ids}-order-hint`} className="mt-1 text-[11px] text-amber-700">
                      Amazon order IDs usually look like 402-1234567-8901234. You can still upload.
                    </p>
                  )}
                </div>
              )}

              {/* File picker */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">Select Screenshot</span>

                {previewUrl ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 group">
                    <img
                      src={previewUrl}
                      alt="Selected screenshot preview"
                      className="w-full h-44 object-contain bg-slate-950/80"
                    />
                    {/* Visible on hover AND keyboard focus (hover-only hid it on touch screens) */}
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 bg-white text-slate-900 rounded-lg text-xs font-semibold shadow hover:bg-slate-100"
                      >
                        Change Image
                      </button>
                      <button
                        type="button"
                        onClick={clearFile}
                        className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold shadow hover:bg-red-500"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`w-full border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-2 ${isDragging
                        ? "border-amber-400 bg-amber-50/60"
                        : "border-slate-200 hover:border-amber-400 bg-slate-50/60 hover:bg-amber-50/30"
                      }`}
                  >
                    <span className="w-10 h-10 rounded-full bg-slate-200/70 text-slate-500 flex items-center justify-center">
                      <PhotoIcon className="w-5 h-5" />
                    </span>
                    <span className="block text-xs font-bold text-slate-800">
                      {isDragging ? "Drop the screenshot here" : "Click to browse, drag & drop, or paste (Ctrl+V)"}
                    </span>
                    <span className="block text-[11px] text-slate-400">PNG, JPG or WebP up to 10 MB</span>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_TYPES.join(",")}
                  onChange={handleFileChange}
                  className="hidden"
                  tabIndex={-1}
                />
              </div>

              {/* Notes */}
              <div>
                <label htmlFor={`${ids}-notes`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Notes (Optional)
                </label>
                <textarea
                  id={`${ids}-notes`}
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any details regarding this screenshot..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition resize-none"
                />
              </div>

              {shownError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs">
                  {shownError}
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                <ShieldCheckIcon className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>Your screenshot is kept strictly private and accessed only for verification.</span>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isUploading}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || isUploading}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-xl shadow-md shadow-amber-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {isUploading ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <CloudArrowUpIcon className="w-4 h-4" />
                      <span>Upload Screenshot</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}