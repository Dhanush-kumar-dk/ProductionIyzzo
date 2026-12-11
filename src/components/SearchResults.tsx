import { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import TopBar from "../components/TopBar";
import LogIn from "../components/Login";
import Footer from "../components/Footer";
import ProductCard, { Product } from "./ProductCard";
import { API_BASE_URL } from "../config/api";
import { getActiveTrackingId, buildAffiliateUrl, buildMarketplaceSearchUrl, extractAsin } from "../utils/affiliate";
import { inferProductCategory } from "../utils/category";
import {
  ArrowLeftIcon,
  ArrowTopRightOnSquareIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import { updateSEO } from "../utils/seo";
import { metaEvents } from "../utils/tracking";

interface SearchResult {
  DetailPageURL: string;
  Title: string;
  DisplayAmount?: string;
  image: string;
}

export default function SearchResults() {
  const { searchTerm = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchResults, setSearchResults] = useState<SearchResult[]>(
    location.state?.results || []
  );
  const [loading, setLoading] = useState(!location.state?.results);
  const [error, setError] = useState<string | null>(null);
  const [openLogIn, setOpenLogIn] = useState(false);
  const queryTimestamp = useState(() =>
    new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
  )[0];

  useEffect(() => {
    updateSEO({
      title: `Search: "${searchTerm}" | Yearnit Product Guides`,
      description: `Explore product guides, specifications, and buyer reviews matching "${searchTerm}" on Yearnit.`,
      url: `https://yearnit.in/search/${encodeURIComponent(searchTerm)}`,
      type: "website",
      keywords: [searchTerm, "Product Search", "Yearnit", "Buyer Guides", "India"],
    });

    if (searchTerm) {
      metaEvents.search(searchTerm);
      const partnerTag = getActiveTrackingId();

      setLoading(true);
      setError(null);
      fetch(`${API_BASE_URL}/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          keyword: searchTerm,
          searchIndex: "All",
          partnerTag: partnerTag,
        }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("Search request failed");
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data)) {
            setSearchResults(data);
          } else {
            setSearchResults([]);
          }
        })
        .catch((err) => {
          console.warn("Search API fallback:", err);
          setSearchResults([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [searchTerm]);

  return (
    <div className="min-h-screen bg-surface-page flex flex-col font-sans text-ink">
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-overlay z-modal flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}

      <TopBar openLogIn={() => setOpenLogIn(true)} />

      <main className="flex-1 py-6">
        <div className="yn-container px-3 sm:px-6 lg:px-12">
          {/* Header & Back Link */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 border-b border-border pb-4">
            <div>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-1.5 text-caption text-link hover:underline mb-2 font-semibold transition"
              >
                <ArrowLeftIcon className="w-4 h-4" />
                <span>Back to all product guides</span>
              </button>
              <h1 className="yn-h1 text-ink">
                Results for <span className="text-action">&ldquo;{searchTerm}&rdquo;</span>
              </h1>
              <p className="text-caption text-ink-muted mt-1">
                Showing verified results from live product catalog.
              </p>
            </div>
          </div>

          {/* Pricing Disclaimer Banner */}
          <div className="bg-warning-bg border border-warning/25 rounded-xl p-4 text-caption text-ink mb-6 flex items-start gap-2.5">
            <InformationCircleIcon className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-warning">Amazon Associates price &amp; availability notice</p>
              <p className="text-caption text-ink-muted leading-relaxed">
                Product prices and availability are accurate as of {queryTimestamp} and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply.
              </p>
            </div>
          </div>

          {/* Results Area */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-ink-muted text-body font-medium">
                Searching product catalog...
              </p>
            </div>
          ) : error ? (
            <div className="yn-card p-8 text-center max-w-md mx-auto">
              <p className="text-danger font-medium mb-4 text-body">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="yn-btn yn-btn--action"
              >
                Try again
              </button>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="yn-card p-6 sm:p-12 text-center max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-full bg-surface-sunken text-ink-muted flex items-center justify-center mx-auto mb-3">
                <MagnifyingGlassIcon className="w-6 h-6" />
              </div>
              <h2 className="text-h3 text-ink mb-1.5">
                Looking for &ldquo;{searchTerm}&rdquo;?
              </h2>
              <p className="text-body text-ink-muted mb-6">
                Search directly on the official Amazon India storefront.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={buildMarketplaceSearchUrl(searchTerm)}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  className="yn-btn yn-btn--retail w-full sm:w-auto"
                >
                  <span>Search on Amazon.in</span>
                  <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="yn-btn w-full sm:w-auto bg-surface-sunken hover:bg-border/50 text-ink border border-border-control"
                >
                  Browse featured guides
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 md:gap-4">
              {searchResults.map((item, index) => {
                const imageUrl = item.image
                  ? item.image.includes("_SL160_")
                    ? item.image.replace("_SL160_", "_SL500_")
                    : item.image
                  : "";

                const extractedAsin = extractAsin(item.DetailPageURL);
                const productItem: Product = {
                  id: extractedAsin || `SEARCH-${index + 1}`,
                  name: item.Title,
                  category: inferProductCategory(item.Title),
                  price: item.DisplayAmount ? item.DisplayAmount.replace(/[^0-9.]/g, "") : undefined,
                  isLivePrice: Boolean(item.DisplayAmount),
                  priceTimestamp: queryTimestamp,
                  image: imageUrl,
                  url: buildAffiliateUrl(item.DetailPageURL),
                  editorBadge: "Catalog match",
                };

                return (
                  <ProductCard key={productItem.id} product={productItem} />
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
