import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiFilter, FiSearch, FiX } from "react-icons/fi";
import ProductCard from "../components/product-card";
import FilterPanel from "../components/catalog/FilterPanel";
import SortSelect from "../components/catalog/SortSelect";
import ActiveFilters from "../components/catalog/ActiveFilters";
import Pagination from "../components/catalog/Pagination";
import ProductGridSkeleton from "../components/catalog/ProductGridSkeleton";
import { list as listProducts } from "../api/products";
import { list as listCategories } from "../api/categories";
import { list as listBrands } from "../api/brands";
import { getErrorMessage } from "../api/errors";
import {
  DEFAULT_CATALOG_STATE,
  parseCatalogParams,
  serializeCatalogParams,
  toCatalogApiParams,
} from "../utils/catalogParams";

const PAGE_LIMIT = 12;

function scrollMainToTop() {
  const container = document.getElementById("main-scroll-container");
  if (container && typeof container.scrollTo === "function") {
    container.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export default function ProductPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useMemo(() => parseCatalogParams(searchParams), [searchParams]);

  const [draftSearch, setDraftSearch] = useState({
    base: state.q,
    value: state.q,
  });
  const searchInput =
    draftSearch.base === state.q ? draftSearch.value : state.q;

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
    priceBounds: null,
  });
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const filterTriggerRef = useRef(null);
  const closeDrawerBtnRef = useRef(null);
  const requestSeqRef = useRef(0);

  const apiParams = useMemo(
    () => toCatalogApiParams(state, PAGE_LIMIT),
    [state]
  );
  const requestKey = useMemo(
    () => `${JSON.stringify(apiParams)}|${retryCount}`,
    [apiParams, retryCount]
  );
  const isFetching = loadedKey !== requestKey;

  const updateState = useCallback(
    (updater, { replace = false, resetPage = true } = {}) => {
      setSearchParams(
        (prev) => {
          const current = parseCatalogParams(prev);
          const next =
            typeof updater === "function"
              ? updater(current)
              : { ...current, ...updater };
          if (resetPage) {
            next.page = 1;
          }
          return serializeCatalogParams(next);
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  // Load categories and brands once for the filter panel
  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      listCategories({ signal: controller.signal }),
      listBrands({ signal: controller.signal }),
    ]).then(([catRes, brandRes]) => {
      if (controller.signal.aborted) {
        return;
      }
      if (catRes.status === "fulfilled" && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (brandRes.status === "fulfilled" && Array.isArray(brandRes.value)) {
        setBrands(brandRes.value);
      }
    });

    return () => {
      controller.abort();
    };
  }, []);

  // Debounced search query -> URL (replace)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === state.q) {
      return;
    }

    const timer = setTimeout(() => {
      updateState({ q: trimmed }, { replace: true, resetPage: true });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, state.q, updateState]);

  // Fetch catalog products whenever sanitized URL params or retryCount change
  useEffect(() => {
    const controller = new AbortController();
    const seq = ++requestSeqRef.current;

    listProducts(apiParams, { signal: controller.signal })
      .then((data) => {
        if (seq !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }
        const nextItems = Array.isArray(data?.items) ? data.items : [];
        const total = typeof data?.total === "number" ? data.total : nextItems.length;
        const limit = typeof data?.limit === "number" ? data.limit : PAGE_LIMIT;
        const totalPages =
          typeof data?.totalPages === "number"
            ? data.totalPages
            : total > 0
              ? Math.ceil(total / limit)
              : 0;
        const page = typeof data?.page === "number" ? data.page : apiParams.page;

        setItems(nextItems);
        setMeta({
          page,
          limit,
          total,
          totalPages,
          priceBounds: data?.priceBounds ?? null,
        });
        setError("");
        setHasLoadedOnce(true);
        setLoadedKey(requestKey);

        if (totalPages > 0 && apiParams.page > totalPages) {
          updateState({ page: totalPages }, { replace: true, resetPage: false });
        }
      })
      .catch((err) => {
        if (
          seq !== requestSeqRef.current ||
          controller.signal.aborted ||
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        const message = getErrorMessage(err, "Failed to load products");
        toast.error(message);
        setError(message);
        setHasLoadedOnce(true);
        setLoadedKey(requestKey);
      });

    return () => {
      controller.abort();
    };
  }, [apiParams, requestKey, updateState]);

  // Mobile drawer Escape key & focus management
  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    closeDrawerBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        filterTriggerRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    filterTriggerRef.current?.focus();
  };

  const handleToggleCategory = (slug) => {
    updateState((current) => {
      const exists = current.category.includes(slug);
      const nextCategories = exists
        ? current.category.filter((s) => s !== slug)
        : [...current.category, slug];
      return { ...current, category: nextCategories };
    });
  };

  const handleToggleBrand = (slug) => {
    updateState((current) => {
      const exists = current.brand.includes(slug);
      const nextBrands = exists
        ? current.brand.filter((s) => s !== slug)
        : [...current.brand, slug];
      return { ...current, brand: nextBrands };
    });
  };

  const handleApplyPrice = (minPrice, maxPrice) => {
    updateState({ minPrice, maxPrice });
  };

  const handleToggleFlag = (flag, checked) => {
    updateState({ [flag]: checked });
  };

  const handleSortChange = (sort) => {
    updateState({ sort });
  };

  const handlePageChange = (nextPage) => {
    updateState({ page: nextPage }, { resetPage: false });
    scrollMainToTop();
  };

  const handleRemoveFilter = (type, value) => {
    if (type === "q") {
      setDraftSearch({ base: "", value: "" });
      updateState({ q: "" });
    } else if (type === "category") {
      updateState((current) => ({
        ...current,
        category: current.category.filter((s) => s !== value),
      }));
    } else if (type === "brand") {
      updateState((current) => ({
        ...current,
        brand: current.brand.filter((s) => s !== value),
      }));
    } else if (type === "price") {
      updateState({ minPrice: "", maxPrice: "" });
    } else if (type === "inStock") {
      updateState({ inStock: false });
    } else if (type === "onSale") {
      updateState({ onSale: false });
    }
  };

  const handleClearAll = () => {
    setDraftSearch({ base: "", value: "" });
    setSearchParams(serializeCatalogParams(DEFAULT_CATALOG_STATE));
  };

  const handleRetry = () => {
    setError("");
    setRetryCount((c) => c + 1);
  };

  const activeFilterCount =
    state.category.length +
    state.brand.length +
    (state.minPrice !== "" || state.maxPrice !== "" ? 1 : 0) +
    (state.inStock ? 1 : 0) +
    (state.onSale ? 1 : 0);

  const hasAnyFilterOrSearch = activeFilterCount > 0 || Boolean(state.q);

  const startIndex = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const endIndex = Math.min(meta.total, (meta.page - 1) * meta.limit + items.length);

  const resultSummaryText = !hasLoadedOnce
    ? "Loading products..."
    : meta.total === 0
      ? "No products"
      : `Showing ${startIndex}–${endIndex} of ${meta.total} products`;

  const filterPanelProps = {
    state,
    categories,
    brands,
    priceBounds: meta.priceBounds,
    onToggleCategory: handleToggleCategory,
    onToggleBrand: handleToggleBrand,
    onApplyPrice: handleApplyPrice,
    onToggleFlag: handleToggleFlag,
    onClearAll: handleClearAll,
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Search Bar */}
      <div className="mb-6 flex justify-center">
        <div className="relative w-full max-w-2xl">
          <label htmlFor="catalog-search" className="sr-only">
            Search products
          </label>
          <FiSearch
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg"
          />
          <input
            id="catalog-search"
            type="search"
            placeholder="Search products..."
            value={searchInput}
            onChange={(e) =>
              setDraftSearch({ base: state.q, value: e.target.value })
            }
            className="w-full bg-white pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition text-sm sm:text-base"
          />
          {isFetching && hasLoadedOnce && (
            <div
              className="absolute right-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              <div className="w-4 h-4 border-2 border-gray-300 border-t-purple-600 rounded-full animate-spin" />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-start gap-6">
        {/* Desktop Sticky Filter Sidebar */}
        <aside
          aria-label="Product filters"
          className="hidden lg:block w-[260px] shrink-0 sticky top-6 self-start"
        >
          <FilterPanel {...filterPanelProps} />
        </aside>

        {/* Main Results Column */}
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl shadow-xs px-4 py-3 mb-4">
            <div className="flex items-center gap-3">
              <button
                ref={filterTriggerRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                <FiFilter className="w-4 h-4" aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-purple-600 text-white text-xs font-semibold min-w-[1.25rem] h-5 px-1.5">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <p
                role="status"
                aria-live="polite"
                className="text-sm text-gray-600 font-medium"
              >
                {resultSummaryText}
              </p>
            </div>

            <SortSelect value={state.sort} onChange={handleSortChange} />
          </div>

          {/* Active Filter Chips */}
          <ActiveFilters
            state={state}
            categories={categories}
            brands={brands}
            onRemove={handleRemoveFilter}
            onClearAll={handleClearAll}
          />

          {/* Results Area */}
          {!hasLoadedOnce ? (
            <ProductGridSkeleton count={PAGE_LIMIT} />
          ) : error ? (
            <div className="bg-white rounded-2xl shadow-md p-8 text-center space-y-3">
              <p className="text-red-600 font-medium">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-md p-10 text-center space-y-3">
              <p className="text-lg font-semibold text-gray-800">
                No products found
              </p>
              <p className="text-sm text-gray-500">
                {hasAnyFilterOrSearch
                  ? "No products match your current search or filters."
                  : "No products are available right now."}
              </p>
              {hasAnyFilterOrSearch && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="mt-2 inline-block px-5 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div
              aria-busy={isFetching}
              className={`transition-opacity duration-200 ${
                isFetching ? "opacity-60 pointer-events-none" : "opacity-100"
              }`}
            >
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {items.map((item) => (
                  <ProductCard key={item.productId} product={item} />
                ))}
              </div>

              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-In Filter Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-xs bg-primary h-full overflow-y-auto p-4 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
              <button
                ref={closeDrawerBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Close filters"
                className="p-2 rounded-lg text-gray-600 hover:bg-gray-200 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel {...filterPanelProps} />
          </div>
        </div>
      )}
    </div>
  );
}
