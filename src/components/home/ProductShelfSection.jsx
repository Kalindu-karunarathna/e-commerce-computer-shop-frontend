import { Link } from "react-router-dom";
import ProductCard from "../product-card";

export default function ProductShelfSection({
  id,
  title,
  viewAllTo,
  products = [],
  loading = false,
  error = "",
  onRetry,
}) {
  if (!loading && !error && products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby={id}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 id={id} className="text-xl sm:text-2xl font-bold text-gray-900">
          {title}
        </h2>
        <Link
          to={viewAllTo}
          className="text-sm font-medium text-purple-700 hover:text-purple-900"
        >
          View all
        </Link>
      </div>

      {loading ? (
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6"
          aria-busy="true"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl shadow-md overflow-hidden flex flex-col animate-pulse"
            >
              <div className="w-full aspect-square bg-gray-200" />
              <div className="p-4 space-y-2.5">
                <div className="h-3 w-1/2 bg-gray-200 rounded" />
                <div className="h-4 w-full bg-gray-200 rounded" />
                <div className="h-5 w-2/3 bg-gray-200 rounded mx-auto" />
                <div className="h-9 w-full bg-gray-200 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl shadow-sm p-6 text-center space-y-2">
          <p className="text-sm text-red-600">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-1.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
