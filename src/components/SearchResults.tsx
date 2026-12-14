import { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import SiteLayout from "./layout/SiteLayout";
import ProductCard, { Product } from "./ProductCard";
import { API_BASE_URL } from "../config/api";
import { getActiveTrackingId, buildAffiliateUrl, buildMarketplaceSearchUrl, extractAsin } from "../utils/affiliate";
import { inferProductCategory } from "../utils/category";
import { ArrowLeftIcon, ArrowTopRightOnSquareIcon, InformationCircleIcon } from "@heroicons/react/24/solid";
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
  const queryTimestamp = useState(() => new Date().toLocaleString())[0];

  useEffect(() => {
    updateSEO({
      title: `Search: "${searchTerm}" | Yearnit Product Guides`,
      description: `Explore product guides, specifications, and buyer reviews matching "${searchTerm}" on Yearnit.`,
      url: `https://yearnit.in/search/${encodeURIComponent(searchTerm)}`,
      type: "website",
      keywords: [searchTerm, "Product Search", "Yearnit", "Buyer Guides", "India"],
    });

    if (!searchTerm) return;
    metaEvents.search(searchTerm);

    // TopBar already searched and passed the results in: don't fetch them a second time.
    if (Array.isArray(location.state?.results) && location.state?.term === searchTerm) {
      setSearchResults(location.state.results);
      setLoading(false);
      return;
    }

    // Abort on term change/unmount so an older, slower response can't overwrite a newer one.
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`${API_BASE_URL}/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: searchTerm,
        searchIndex: "All",
        partnerTag: getActiveTrackingId(),
      }),
      signal: AbortSignal.any
        ? AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)])
        : controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("Search request failed");
        return res.json();
      })
      .then((data) => {
        setSearchResults(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.warn("Search API fallback:", err);
        setSearchResults([]);
        setLoading(false);
      });

    return () => controller.abort();
    // location.state is read only for the term it was created for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  return (
    <SiteLayout mainClassName="py-4 sm:py-6">
        <div className="max-w-none mx-auto px-3 sm:px-6 lg:px-12">
          {/* Header & Back Link */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-4 sm:mb-6 border-b border-gray-200 pb-3 sm:pb-4">
            <div>
              <button
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-yn-ink mb-1.5 font-medium transition"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5" />
                <span>Back to All Product Guides</span>
              </button>
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900 leading-tight">
                Results for <span className="text-yn-ink">"{searchTerm}"</span>
              </h1>
              <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
                Showing verified results from live product catalog.
              </p>
            </div>
          </div>

          {/* Pricing Disclaimer Banner (Mandatory under Amazon Associates Policy) */}
          <div className="bg-yn-sunken border border-yn-line/80 rounded-xl sm:rounded-2xl p-3 sm:p-4 text-xs text-yn-ink mb-4 sm:mb-6 flex items-start gap-2.5">
            <InformationCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-yn-ink flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-xs">Amazon Associates Price & Availability Notice:</p>
              <p className="text-[10px] sm:text-[11px] text-yn-ink leading-relaxed">
                Product prices and availability are accurate as of {queryTimestamp} and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product.
              </p>
            </div>
          </div>

          {/* Results Area */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20">
              <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-yn-ink border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-gray-500 text-xs sm:text-sm font-medium">
                Searching product catalog...
              </p>
            </div>
          ) : error ? (
            <div className="bg-white rounded-2xl p-6 sm:p-8 text-center border border-gray-100 shadow-sm max-w-md mx-auto">
              <p className="text-red-500 font-medium mb-3 text-xs sm:text-sm">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-yn-action text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-yn-action-hover transition"
              >
                Try Again
              </button>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center border border-gray-100 shadow-sm max-w-lg mx-auto">
              <div className="text-3xl sm:text-4xl mb-2 sm:mb-3">🔍</div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-1">
                Looking for "{searchTerm}"?
              </h2>
              <p className="text-xs text-gray-500 mb-4 sm:mb-6 leading-relaxed">
                Direct search on official Amazon India storefront with our active Associate tag.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
                <a
                  href={buildMarketplaceSearchUrl(searchTerm)}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-gray-900 font-semibold text-xs sm:text-sm rounded-xl shadow-xs transition border border-[#FCD200] no-underline"
                >
                  <span>Search on Amazon.in</span>
                  <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                </a>
                <button
                  onClick={() => navigate("/")}
                  className="w-full sm:w-auto px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs sm:text-sm font-semibold transition"
                >
                  Browse Featured Guides
                </button>
              </div>
            </div>
          ) : (
            <div className="product-grid">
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
                };

                return (
                  <ProductCard key={productItem.id} product={productItem} />
                );
              })}
            </div>
          )}
        </div>
    </SiteLayout>
  );
}
