import { Link } from "react-router-dom";
import {
  discountPercent,
  formatPrice,
  getProductImage,
} from "../utils/format";

export default function ProductCard({ product }) {
  const discount = discountPercent(product);
  const isOutOfStock =
    product.inStock === false ||
    (typeof product.stock === "number" && product.stock <= 0);
  const imageUrl = getProductImage(product);

  return (
    <Link
      to={`/overview/${product.productId}`}
      className="group bg-white rounded-2xl shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
    >
      {/* Product Image */}
      <div className="relative w-full aspect-square bg-gray-100 flex items-center justify-center overflow-hidden">
        <img
          src={imageUrl}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
            isOutOfStock ? "opacity-75" : ""
          }`}
        />

        {discount > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-purple-600 text-white text-xs font-semibold px-2 py-0.5 rounded-full shadow-xs">
            -{discount}%
          </span>
        )}

        {isOutOfStock && (
          <span className="absolute top-2.5 right-2.5 bg-gray-900/85 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full">
            Out of stock
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className="p-3 sm:p-4 flex flex-col flex-grow">
        {(product.brand || product.category) && (
          <p className="text-xs text-gray-500 truncate mb-1">
            {[product.brand, product.category].filter(Boolean).join(" • ")}
          </p>
        )}

        {/* Product Name */}
        <h3 className="text-sm sm:text-base font-semibold text-gray-800 line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h3>

        {/* Price */}
        <div className="w-full flex flex-col items-center mt-3 mb-3">
          {discount > 0 && product.labelPrice > product.price ? (
            <span className="text-xs sm:text-sm text-gray-500 decoration-amber-400 decoration-2 line-through">
              {formatPrice(product.labelPrice)}
            </span>
          ) : (
            <span className="text-xs sm:text-sm invisible" aria-hidden="true">
              &nbsp;
            </span>
          )}
          <span className="text-base sm:text-xl text-gray-900 font-semibold">
            {formatPrice(product.price)}
          </span>
        </div>

        {/* View Details CTA */}
        <span className="mt-auto bg-purple-600 text-white py-2 rounded-lg text-sm font-medium group-hover:bg-purple-700 transition-colors text-center block">
          View Details
        </span>
      </div>
    </Link>
  );
}
