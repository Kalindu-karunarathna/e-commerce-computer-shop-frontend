import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CgChevronRight } from "react-icons/cg";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { FiMinus, FiPlus } from "react-icons/fi";
import Loader from "../components/loader";
import ImageSlider from "../components/imageSlider";
import ProductCard from "../components/product-card";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { get as getProduct, list as listProducts } from "../api/products";
import { listCached as listCategoriesCached } from "../api/categories";
import { getErrorMessage } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import {
  discountPercent,
  formatPrice,
} from "../utils/format";
import { buildCatalogUrl } from "../utils/catalogParams";

function ProductOverviewContent({ productId }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cart, busyIds, add: addToServerCart } = useCart();
  const {
    has: isInWishlist,
    toggle: toggleWishlist,
    busyIds: wishlistBusyIds,
  } = useWishlist();
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | error | success
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [categorySlug, setCategorySlug] = useState("");
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const buyNowInFlightRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    getProduct(productId, { signal: controller.signal })
      .then((data) => {
        setProduct(data);
        setErrorMessage("");
        setStatus("success");
      })
      .catch((error) => {
        if (
          error.code === "ERR_CANCELED" ||
          error.name === "CanceledError" ||
          error.name === "AbortError"
        ) {
          return;
        }
        const message = getErrorMessage(error, "Product not found");
        toast.error(message);
        setErrorMessage(message);
        setStatus("error");
      });

    return () => {
      controller.abort();
    };
  }, [productId, retryCount]);

  // Resolve category slug from cached categories and load related products
  useEffect(() => {
    if (!product?.category) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    listCategoriesCached({ signal: controller.signal })
      .then((cats) => {
        if (!active || !Array.isArray(cats)) {
          return;
        }
        const match = cats.find(
          (c) =>
            typeof c.name === "string" &&
            c.name.toLowerCase() === product.category.toLowerCase()
        );
        const slug = match?.slug || "";
        setCategorySlug(slug);

        if (slug) {
          return listProducts(
            {
              category: slug,
              exclude: product.productId,
              limit: 4,
              sort: "newest",
            },
            { signal: controller.signal }
          ).then((data) => {
            if (!active) {
              return;
            }
            setRelatedProducts(Array.isArray(data?.items) ? data.items : []);
          });
        }
      })
      .catch(() => {
        // Related products & breadcrumb lookup failures must not break the page
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [product]);

  const handleRetry = () => {
    setStatus("loading");
    setErrorMessage("");
    setRetryCount((count) => count + 1);
  };

  const isOutOfStock =
    product &&
    (product.inStock === false ||
      (typeof product.stock === "number" && product.stock <= 0));

  const isLowStock =
    product &&
    !isOutOfStock &&
    typeof product.stock === "number" &&
    product.stock <= 5;

  const existingCartItem = product
    ? cart?.items?.find((item) => item.productId === product.productId)
    : null;
  const inCartQty = existingCartItem?.quantity ?? 0;
  const maxStock =
    typeof product?.stock === "number" ? Math.max(0, product.stock) : 10;
  const remainingRoom = Math.max(0, Math.min(maxStock, 100) - inCartQty);
  const maxAddable = Math.min(10, remainingRoom);
  const clampedQuantity = maxAddable > 0 ? Math.min(quantity, maxAddable) : 1;
  const isCartBusy = product ? busyIds.has(product.productId) : false;

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      return;
    }
    if (!isAuthenticated) {
      toast.error(`Please login to add ${product.name} to cart`);
      navigate("/login");
      return;
    }
    if (maxAddable <= 0) {
      toast.error(`You already have the maximum available quantity in your cart.`);
      return;
    }

    try {
      await addToServerCart(product, clampedQuantity);
      setQuantity(1);
    } catch {
      // Toast shown by CartContext
    }
  };

  const handleBuyNow = async () => {
    if (isOutOfStock || isCartBusy || buyNowInFlightRef.current) {
      return;
    }
    if (!isAuthenticated) {
      toast.error(`Please login to buy ${product.name}`);
      navigate("/login");
      return;
    }

    if (maxAddable <= 0) {
      if (quantity > 1) {
        toast("You already have the maximum available quantity in your cart.");
      }
      navigate("/checkout");
      return;
    }

    if (inCartQty === 0 || quantity > 1) {
      buyNowInFlightRef.current = true;
      try {
        await addToServerCart(product, clampedQuantity, { silent: true });
        setQuantity(1);
      } catch {
        return;
      } finally {
        buyNowInFlightRef.current = false;
      }
    }

    navigate("/checkout");
  };

  if (status === "loading") {
    return <Loader fullScreen={false} />;
  }

  if (status === "error") {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl text-red-600 font-medium">
          {errorMessage || "Error loading product..."}
        </h1>
        <button
          type="button"
          onClick={handleRetry}
          className="px-5 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const discount = discountPercent(product);
  const savings =
    discount > 0 && product.labelPrice > product.price
      ? product.labelPrice - product.price
      : 0;
  const specs = Array.isArray(product.specs)
    ? product.specs.filter((s) => s?.key && s?.value)
    : [];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-gray-600">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/" className="hover:text-purple-700 transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <CgChevronRight className="inline text-gray-400" />
          </li>
          <li>
            <Link
              to="/products"
              className="hover:text-purple-700 transition-colors"
            >
              Products
            </Link>
          </li>
          {product.category && (
            <>
              <li aria-hidden="true">
                <CgChevronRight className="inline text-gray-400" />
              </li>
              <li>
                {categorySlug ? (
                  <Link
                    to={buildCatalogUrl({ category: [categorySlug] })}
                    className="hover:text-purple-700 transition-colors"
                  >
                    {product.category}
                  </Link>
                ) : (
                  <span>{product.category}</span>
                )}
              </li>
            </>
          )}
          <li aria-hidden="true">
            <CgChevronRight className="inline text-gray-400" />
          </li>
          <li
            aria-current="page"
            className="text-gray-900 font-medium truncate max-w-xs sm:max-w-md"
          >
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Product Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Left: Image Slider */}
        <div className="w-full bg-white shadow-md rounded-2xl p-4 sm:p-6">
          <ImageSlider images={product.images} altPrefix={product.name} />
        </div>

        {/* Right: Product Details */}
        <div className="w-full bg-white shadow-md rounded-2xl p-6 sm:p-8 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              {(product.brand || product.model) && (
                <p className="text-sm font-medium text-purple-700">
                  {[product.brand, product.model].filter(Boolean).join(" • ")}
                </p>
              )}
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                {product.name}
              </h1>
              <p className="text-sm text-gray-500">
                Product ID: <span className="font-mono">{product.productId}</span>
              </p>
            </div>
            <button
              type="button"
              disabled={wishlistBusyIds.has(product.productId)}
              onClick={() => toggleWishlist(product).catch(() => {})}
              aria-pressed={isInWishlist(product.productId)}
              aria-label={
                isInWishlist(product.productId)
                  ? "Remove from wishlist"
                  : "Add to wishlist"
              }
              className="shrink-0 w-11 h-11 rounded-full border border-gray-200 bg-white shadow-xs flex items-center justify-center text-lg hover:bg-gray-50 transition cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              {isInWishlist(product.productId) ? (
                <FaHeart className="text-red-500" aria-hidden="true" />
              ) : (
                <FaRegHeart className="text-gray-600" aria-hidden="true" />
              )}
            </button>
          </div>

          {product.altNames && product.altNames.length > 0 && (
            <p className="text-sm text-gray-500">
              Also known as: {product.altNames.join(" | ")}
            </p>
          )}

          {/* Price Block */}
          <div className="border-y border-gray-200 py-4 space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-gray-900">
                {formatPrice(product.price)}
              </span>
              {discount > 0 && (
                <span className="inline-flex items-center rounded-full bg-purple-100 text-purple-800 px-2.5 py-0.5 text-xs font-semibold">
                  -{discount}%
                </span>
              )}
            </div>
            {savings > 0 && (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-gray-400 line-through decoration-amber-400 decoration-2">
                  {formatPrice(product.labelPrice)}
                </span>
                <span className="text-green-700 font-medium">
                  You save {formatPrice(savings)}
                </span>
              </div>
            )}
          </div>

          {/* Stock Status */}
          <div>
            {isOutOfStock ? (
              <span className="inline-flex items-center rounded-full bg-red-100 text-red-800 px-3 py-1 text-xs font-semibold">
                Out of stock
              </span>
            ) : isLowStock ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                Only {product.stock} left
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 px-3 py-1 text-xs font-semibold">
                In stock
              </span>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
                Description
              </h2>
              <p className="text-sm sm:text-base text-gray-700 whitespace-pre-line leading-relaxed">
                {product.description}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 space-y-3">
            {inCartQty > 0 && (
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-medium text-purple-700"
              >
                {inCartQty} in your cart
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {/* Quantity Stepper */}
              <div className="inline-flex items-center border border-gray-300 rounded-lg bg-white overflow-hidden">
                <button
                  type="button"
                  disabled={isOutOfStock || isCartBusy || clampedQuantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-11 flex items-center justify-center text-gray-700 hover:bg-gray-100 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  <FiMinus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span
                  aria-label="Selected quantity"
                  className="px-4 text-sm font-semibold text-gray-900 min-w-[2.5rem] text-center"
                >
                  {clampedQuantity}
                </span>
                <button
                  type="button"
                  disabled={
                    isOutOfStock ||
                    isCartBusy ||
                    maxAddable <= 0 ||
                    clampedQuantity >= maxAddable
                  }
                  onClick={() =>
                    setQuantity((q) => Math.min(maxAddable, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="w-10 h-11 flex items-center justify-center text-gray-700 hover:bg-gray-100 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  <FiPlus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock || isCartBusy || (isAuthenticated && maxAddable <= 0)}
                onClick={handleAddToCart}
                className="flex-1 min-w-[140px] bg-white text-accent px-6 py-3 rounded-lg text-sm font-semibold border border-accent shadow-sm hover:bg-accent hover:text-white transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-accent"
              >
                {isCartBusy ? "Updating..." : "Add to Cart"}
              </button>

              <button
                type="button"
                disabled={isOutOfStock || isCartBusy}
                onClick={handleBuyNow}
                className="flex-1 min-w-[140px] bg-purple-600 text-white px-6 py-3 rounded-lg text-sm font-semibold shadow-sm hover:bg-purple-700 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-purple-600"
              >
                Buy Now
              </button>
            </div>
            {isOutOfStock && (
              <p className="text-xs text-red-600">
                This product is currently out of stock and cannot be added to
                cart.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      {specs.length > 0 && (
        <section
          aria-labelledby="specs-heading"
          className="bg-white rounded-2xl shadow-md overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-gray-200">
            <h2
              id="specs-heading"
              className="text-lg sm:text-xl font-bold text-gray-900"
            >
              Specifications
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <tbody>
                {specs.map((spec, idx) => (
                  <tr
                    key={`${spec.key}-${idx}`}
                    className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                  >
                    <th
                      scope="row"
                      className="px-6 py-3 font-medium text-gray-700 w-1/3 sm:w-1/4 align-top"
                    >
                      {spec.key}
                    </th>
                    <td className="px-6 py-3 text-gray-800">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="related-heading"
              className="text-xl sm:text-2xl font-bold text-gray-900"
            >
              You may also like
            </h2>
            {categorySlug && (
              <Link
                to={buildCatalogUrl({ category: [categorySlug] })}
                className="text-sm font-medium text-purple-700 hover:text-purple-900"
              >
                View all
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.productId} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductOverview() {
  const { productId } = useParams();
  return <ProductOverviewContent key={productId} productId={productId} />;
}
