import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HiPlus } from "react-icons/hi";
import { FiSearch } from "react-icons/fi";
import toast from "react-hot-toast";
import { manage as manageProducts } from "../../api/products";
import { manage as manageCategories } from "../../api/categories";
import { manage as manageBrands } from "../../api/brands";
import { getErrorMessage } from "../../api/errors";
import Loader from "../../components/loader";
import ProductDeleteButton from "../../components/productDeleteButton";
import Pagination from "../../components/catalog/Pagination";
import { formatPrice, getProductImage } from "../../utils/format";

const PAGE_LIMIT = 20;

const AVAILABILITY_OPTIONS = [
  { value: "all", label: "All availability" },
  { value: "available", label: "Available" },
  { value: "unavailable", label: "Unavailable" },
];

const STOCK_OPTIONS = [
  { value: "all", label: "All stock" },
  { value: "low", label: "Low stock (1–5)" },
  { value: "out", label: "Out of stock (0)" },
];

const ADMIN_SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "stock_asc", label: "Stock: Low to High" },
];

const VALID_AVAILABILITY = new Set(AVAILABILITY_OPTIONS.map((o) => o.value));
const VALID_STOCK = new Set(STOCK_OPTIONS.map((o) => o.value));
const VALID_SORT = new Set(ADMIN_SORT_OPTIONS.map((o) => o.value));

function parseAdminParams(searchParams) {
  const q = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim().toLowerCase();
  const brand = (searchParams.get("brand") || "").trim().toLowerCase();
  const rawAvail = (searchParams.get("availability") || "all").trim();
  const availability = VALID_AVAILABILITY.has(rawAvail) ? rawAvail : "all";
  const rawStock = (searchParams.get("stock") || "all").trim();
  const stock = VALID_STOCK.has(rawStock) ? rawStock : "all";
  const rawSort = (searchParams.get("sort") || "newest").trim();
  const sort = VALID_SORT.has(rawSort) ? rawSort : "newest";
  const rawPage = Number(searchParams.get("page") || "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  return { q, category, brand, availability, stock, sort, page };
}

function serializeAdminParams(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category) params.set("category", state.category);
  if (state.brand) params.set("brand", state.brand);
  if (state.availability && state.availability !== "all") {
    params.set("availability", state.availability);
  }
  if (state.stock && state.stock !== "all") {
    params.set("stock", state.stock);
  }
  if (state.sort && state.sort !== "newest") {
    params.set("sort", state.sort);
  }
  if (state.page > 1) {
    params.set("page", String(state.page));
  }
  return params;
}

export default function AdminProductPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useMemo(() => parseAdminParams(searchParams), [searchParams]);

  const [draftSearch, setDraftSearch] = useState({
    base: state.q,
    value: state.q,
  });
  const searchInput =
    draftSearch.base === state.q ? draftSearch.value : state.q;

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
    summary: { total: 0, unavailable: 0, lowStock: 0, outOfStock: 0 },
  });
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestSeqRef = useRef(0);

  const apiParams = useMemo(
    () => ({
      page: state.page,
      limit: PAGE_LIMIT,
      q: state.q || undefined,
      category: state.category || undefined,
      brand: state.brand || undefined,
      availability: state.availability,
      stock: state.stock,
      sort: state.sort,
    }),
    [state]
  );

  const requestKey = useMemo(
    () => `${JSON.stringify(apiParams)}|${reloadTick}`,
    [apiParams, reloadTick]
  );
  const isFetching = loadedKey !== requestKey;

  const updateState = useCallback(
    (patch, { replace = false, resetPage = true } = {}) => {
      setSearchParams(
        (prev) => {
          const current = parseAdminParams(prev);
          const next = { ...current, ...patch };
          if (resetPage) {
            next.page = 1;
          }
          return serializeAdminParams(next);
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  // Load categories & brands for filter selects
  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      manageCategories({ signal: controller.signal }),
      manageBrands({ signal: controller.signal }),
    ]).then(([catRes, brandRes]) => {
      if (controller.signal.aborted) return;
      if (catRes.status === "fulfilled" && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (brandRes.status === "fulfilled" && Array.isArray(brandRes.value)) {
        setBrands(brandRes.value);
      }
    });
    return () => controller.abort();
  }, []);

  // Debounced search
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

  // Fetch products
  useEffect(() => {
    const controller = new AbortController();
    const seq = ++requestSeqRef.current;

    manageProducts(apiParams, { signal: controller.signal })
      .then((data) => {
        if (seq !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }
        const items = Array.isArray(data?.items) ? data.items : [];
        const total = typeof data?.total === "number" ? data.total : items.length;
        const limit = typeof data?.limit === "number" ? data.limit : PAGE_LIMIT;
        const totalPages =
          typeof data?.totalPages === "number"
            ? data.totalPages
            : total > 0
              ? Math.ceil(total / limit)
              : 0;
        const page = typeof data?.page === "number" ? data.page : apiParams.page;
        const summary = data?.summary || {
          total,
          unavailable: 0,
          lowStock: 0,
          outOfStock: 0,
        };

        setProducts(items);
        setMeta({ page, limit, total, totalPages, summary });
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

    return () => controller.abort();
  }, [apiParams, requestKey, updateState]);

  const handleAfterDelete = () => {
    if (products.length <= 1 && state.page > 1) {
      updateState({ page: state.page - 1 }, { replace: true, resetPage: false });
    } else {
      setReloadTick((t) => t + 1);
    }
  };

  const handleClearFilters = () => {
    setDraftSearch({ base: "", value: "" });
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters =
    Boolean(state.q) ||
    Boolean(state.category) ||
    Boolean(state.brand) ||
    state.availability !== "all" ||
    state.stock !== "all";

  const { summary } = meta;

  const chipClass = (active) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
      active
        ? "bg-purple-600 text-white border-purple-600"
        : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100"
    }`;

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 p-6 bg-primary min-h-screen">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-300 flex justify-between items-center gap-4">
            <h2 className="text-2xl font-bold text-gray-800 my-2">
              Product Inventory
            </h2>
            <Link
              to="/admin/add-products"
              aria-label="Add product"
              title="Add product"
              className="rounded-full border-4 border-accent text-accent duration-300 hover:bg-accent hover:text-white cursor-pointer text-4xl shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              <HiPlus aria-hidden="true" />
            </Link>
          </div>

          {/* Summary Chips */}
          <div className="px-6 pt-4 pb-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateState({ availability: "all", stock: "all" })}
              className={chipClass(
                state.availability === "all" && state.stock === "all"
              )}
            >
              All ({summary.total})
            </button>
            <button
              type="button"
              onClick={() =>
                updateState({ availability: "unavailable", stock: "all" })
              }
              className={chipClass(state.availability === "unavailable")}
            >
              Unavailable ({summary.unavailable})
            </button>
            <button
              type="button"
              onClick={() => updateState({ stock: "low", availability: "all" })}
              className={chipClass(state.stock === "low")}
            >
              Low stock ({summary.lowStock})
            </button>
            <button
              type="button"
              onClick={() => updateState({ stock: "out", availability: "all" })}
              className={chipClass(state.stock === "out")}
            >
              Out of stock ({summary.outOfStock})
            </button>
          </div>

          {/* Filters Toolbar */}
          <div className="px-6 py-3 border-b border-gray-200 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <label htmlFor="admin-products-search" className="sr-only">
                Search products
              </label>
              <FiSearch
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                id="admin-products-search"
                type="search"
                value={searchInput}
                onChange={(e) =>
                  setDraftSearch({ base: state.q, value: e.target.value })
                }
                placeholder="Search ID, name, brand, category..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label htmlFor="admin-filter-category" className="sr-only">
                Filter by category
              </label>
              <select
                id="admin-filter-category"
                value={state.category}
                onChange={(e) => updateState({ category: e.target.value })}
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat._id || cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-filter-brand" className="sr-only">
                Filter by brand
              </label>
              <select
                id="admin-filter-brand"
                value={state.brand}
                onChange={(e) => updateState({ brand: e.target.value })}
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All brands</option>
                {brands.map((b) => (
                  <option key={b._id || b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-filter-availability" className="sr-only">
                Filter by availability
              </label>
              <select
                id="admin-filter-availability"
                value={state.availability}
                onChange={(e) => updateState({ availability: e.target.value })}
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-filter-stock" className="sr-only">
                Filter by stock
              </label>
              <select
                id="admin-filter-stock"
                value={state.stock}
                onChange={(e) => updateState({ stock: e.target.value })}
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {STOCK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-filter-sort" className="sr-only">
                Sort products
              </label>
              <select
                id="admin-filter-sort"
                value={state.sort}
                onChange={(e) => updateState({ sort: e.target.value })}
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {ADMIN_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-3 py-1.5 text-sm font-medium text-purple-700 hover:bg-purple-50 rounded-lg transition cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Table */}
          <div
            className={`overflow-x-auto transition-opacity ${
              hasLoadedOnce && isFetching ? "opacity-60" : "opacity-100"
            }`}
            aria-busy={isFetching}
          >
            {!hasLoadedOnce ? (
              <Loader fullScreen={false} />
            ) : error ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-red-600 font-medium">{error}</p>
                <button
                  type="button"
                  onClick={() => setReloadTick((t) => t + 1)}
                  className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Image</th>
                    <th className="px-4 py-3.5">Product Id</th>
                    <th className="px-4 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Labelled Price</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Brand</th>
                    <th className="px-4 py-3.5">Model</th>
                    <th className="px-4 py-3.5">Stock</th>
                    <th className="px-4 py-3.5">Availability</th>
                    <th className="px-4 py-3.5">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {products.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-6 py-10 text-center text-gray-500 space-y-2"
                      >
                        <p className="font-medium">
                          {hasActiveFilters
                            ? "No products match your filters"
                            : "No products yet"}
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={handleClearFilters}
                            className="inline-block mt-1 px-4 py-1.5 bg-purple-600 text-white text-xs font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
                          >
                            Clear filters
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    products.map((item, index) => {
                      const stockNum = Number(item.stock ?? 0);
                      const stockBadgeClass =
                        stockNum <= 0
                          ? "bg-red-100 text-red-800"
                          : stockNum <= 5
                            ? "bg-amber-100 text-amber-800"
                            : "bg-green-100 text-green-800";

                      return (
                        <tr
                          key={item.productId || index}
                          className="hover:bg-gray-50 transition"
                        >
                          <td className="px-4 py-3">
                            <img
                              src={getProductImage(item)}
                              alt={item.name}
                              loading="lazy"
                              className="w-9 h-9 rounded object-cover bg-gray-100"
                            />
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {item.productId}
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {formatPrice(item.price)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                            {formatPrice(item.labelPrice)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block rounded-full bg-purple-50 text-purple-800 px-2.5 py-0.5 text-xs font-medium">
                              {item.category}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block rounded-full bg-gray-100 text-gray-700 px-2.5 py-0.5 text-xs font-medium">
                              {item.brand}
                            </span>
                          </td>
                          <td className="px-4 py-3">{item.model}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${stockBadgeClass}`}
                            >
                              {stockNum}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                item.isAvailable
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-200 text-gray-700"
                              }`}
                            >
                              {item.isAvailable ? "Available" : "Unavailable"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Link
                                to="/admin/update-product"
                                className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 active:bg-blue-800 transition"
                                state={item}
                              >
                                edit
                              </Link>
                              <ProductDeleteButton
                                productId={item.productId}
                                reload={handleAfterDelete}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {hasLoadedOnce && !error && meta.totalPages > 1 && (
            <div className="px-6 pb-6">
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={(nextPage) =>
                  updateState({ page: nextPage }, { resetPage: false })
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
