import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { FiSearch } from "react-icons/fi"; // 🔍 modern search icon
import Loader from "../components/loader";
import ProductCard from "../components/product-card";
import { list as listProducts, search as searchProducts } from "../api/products";
import { getErrorMessage } from "../api/errors";

// TODO(Step 2): catalog filters and pagination

export default function ProductPage() {
  const [products, setProducts] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const hasLoadedOnceRef = useRef(false);

  // Debounced search and initial load
  useEffect(() => {
    const controller = new AbortController();
    const isInitialLoad = !hasLoadedOnceRef.current;
    const delay = isInitialLoad && query.trim() === "" ? 0 : 400;

    const delayDebounce = setTimeout(async () => {
      try {
        if (!isInitialLoad) {
          setSearching(true);
        }

        const trimmed = query.trim();
        const data = trimmed
          ? await searchProducts(trimmed, { signal: controller.signal })
          : await listProducts({ signal: controller.signal });

        setProducts(data || []);
        setError("");
        hasLoadedOnceRef.current = true;
        setLoaded(true);
        setSearching(false);
      } catch (err) {
        if (
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        const message = getErrorMessage(err, "Failed to load products");
        toast.error(message);
        setError(message);
        setLoaded(true);
        setSearching(false);
      }
    }, delay);

    return () => {
      clearTimeout(delayDebounce);
      controller.abort();
    };
  }, [query, retryCount]);

  const handleRetry = () => {
    setError("");
    hasLoadedOnceRef.current = false;
    setLoaded(false);
    setRetryCount((count) => count + 1);
  };

  return (
    <div className="w-full min-h-[calc(100vh-100px)] p-4 sm:p-6 lg:p-8">
      <div className="w-full h-25 flex items-center justify-center">
        {/* Search Bar */}
        <div className="mb-6 relative w-full max-w-2xl">
          {/* Modern Search Icon */}
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />

          <input
            type="text"
            placeholder="Search products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 border border-gray-400 rounded-xl shadow-sm 
                        focus:outline-none focus:ring-2 focus:ring-blue-500 
                        focus:border-blue-500 transition"
          />

          {/* Loader Spinner */}
          {searching && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
          )}
        </div>
      </div>

      {/* Initial Page Loader */}
      {!loaded ? (
        <Loader />
      ) : error ? (
        <div className="text-center mt-10 space-y-3">
          <p className="text-red-600 font-medium">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* No Results */}
          {products.length === 0 ? (
            <div className="text-center text-gray-500 mt-10">
              <p className="text-lg font-medium">No products found</p>
              <p className="text-sm">Try searching something else</p>
            </div>
          ) : (
            /* Products Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {products.map((item) => (
                <ProductCard key={item.productId} product={item} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
