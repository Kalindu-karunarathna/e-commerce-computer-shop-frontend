import { useEffect, useState } from "react";
import { FiHeart, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import * as wishlistApi from "../api/wishlist";
import { getErrorMessage } from "../api/errors";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import Loader from "../components/loader";
import ProductCard from "../components/product-card";

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [movingIds, setMovingIds] = useState(() => new Set());

  const { add: addToCart } = useCart();
  const { remove: removeFromWishlist } = useWishlist();

  useEffect(() => {
    const controller = new AbortController();

    wishlistApi
      .get({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        setError("");
        setLoaded(true);
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        const msg = getErrorMessage(err, "Failed to load your wishlist.");
        toast.error(msg);
        setError(msg);
        setLoaded(true);
      });

    return () => controller.abort();
  }, [reloadTick]);

  const handleRemove = async (productId) => {
    setMovingIds((prev) => new Set(prev).add(productId));
    try {
      await removeFromWishlist(productId);
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      toast.success("Removed from wishlist.");
    } catch {
      // Toast shown by context
    } finally {
      setMovingIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  const handleMoveToCart = async (product) => {
    const productId = product.productId;
    setMovingIds((prev) => new Set(prev).add(productId));
    try {
      await addToCart(product, 1);
      await removeFromWishlist(productId);
      setItems((prev) => prev.filter((item) => item.productId !== productId));
    } catch {
      // Error toast already shown
    } finally {
      setMovingIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            My Wishlist
            {loaded && !error && (
              <span className="ml-2 text-base font-medium text-gray-500">
                ({items.length})
              </span>
            )}
          </h1>
        </div>

        {!loaded ? (
          <Loader fullScreen={false} />
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-md p-8 text-center space-y-4">
            <p className="text-red-600 font-medium">{error}</p>
            <button
              type="button"
              onClick={() => {
                setError("");
                setLoaded(false);
                setReloadTick((t) => t + 1);
              }}
              className="px-5 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
              <FiHeart className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">
              Your wishlist is empty
            </h2>
            <p className="text-sm text-gray-600">
              Save products you like so you can find them quickly later.
            </p>
            <Link
              to="/products"
              className="inline-block bg-purple-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700 transition"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {items.map((product) => {
              const isUnavailable = product.isAvailable === false;
              const isOutOfStock =
                product.inStock === false ||
                (typeof product.stock === "number" && product.stock <= 0);
              const cannotMove = isUnavailable || isOutOfStock;
              const isBusy = movingIds.has(product.productId);

              return (
                <div
                  key={product.productId}
                  className="flex flex-col gap-2 h-full"
                >
                  <div className="flex-1">
                    <ProductCard product={product} />
                  </div>
                  <div className="bg-white rounded-xl shadow-sm p-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={cannotMove || isBusy}
                      onClick={() => handleMoveToCart(product)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold px-3 py-2 hover:bg-purple-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <FiShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isUnavailable
                          ? "Unavailable"
                          : isOutOfStock
                            ? "Out of stock"
                            : isBusy
                              ? "Moving..."
                              : "Move to cart"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(product.productId)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="inline-flex items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 p-2 transition cursor-pointer disabled:opacity-50"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
