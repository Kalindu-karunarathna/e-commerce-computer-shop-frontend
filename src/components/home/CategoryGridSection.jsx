import { Link } from "react-router-dom";
import {
  LuCpu,
  LuHardDrive,
  LuHeadphones,
  LuKeyboard,
  LuLaptop,
  LuMemoryStick,
  LuMonitor,
  LuPackage,
  LuPcCase,
  LuPlug,
} from "react-icons/lu";
import { buildCatalogUrl } from "../../utils/catalogParams";

function getCategoryIcon(name = "") {
  const lower = name.toLowerCase();
  if (lower.includes("cpu") || lower.includes("processor")) return LuCpu;
  if (lower.includes("laptop")) return LuLaptop;
  if (lower.includes("monitor") || lower.includes("display")) return LuMonitor;
  if (lower.includes("ram") || lower.includes("memory")) return LuMemoryStick;
  if (lower.includes("storage") || lower.includes("ssd") || lower.includes("drive")) return LuHardDrive;
  if (lower.includes("keyboard") || lower.includes("mouse")) return LuKeyboard;
  if (lower.includes("case") || lower.includes("computer") || lower.includes("pc")) return LuPcCase;
  if (lower.includes("power") || lower.includes("cable")) return LuPlug;
  if (lower.includes("accessor") || lower.includes("audio")) return LuHeadphones;
  return LuPackage;
}

export default function CategoryGridSection({
  categories = [],
  loading = false,
  error = "",
  onRetry,
}) {
  if (!loading && !error && categories.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-categories-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
    >
      <div className="flex items-center justify-between mb-6">
        <h2
          id="home-categories-heading"
          className="text-xl sm:text-2xl font-bold text-gray-900"
        >
          Shop by category
        </h2>
        <Link
          to="/products"
          className="text-sm font-medium text-purple-700 hover:text-purple-900"
        >
          View all
        </Link>
      </div>

      {loading ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
          aria-busy="true"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl shadow-sm p-4 flex flex-col items-center gap-3 animate-pulse"
            >
              <div className="w-14 h-14 rounded-xl bg-gray-200" />
              <div className="h-4 w-20 bg-gray-200 rounded" />
              <div className="h-3 w-14 bg-gray-200 rounded" />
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
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.name);
            return (
              <Link
                key={cat._id || cat.slug}
                to={buildCatalogUrl({ category: [cat.slug] })}
                className="group bg-white rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-4 flex flex-col items-center text-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-14 h-14 rounded-xl object-cover bg-gray-100"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-100 transition-colors">
                    <Icon className="w-7 h-7" aria-hidden="true" />
                  </div>
                )}
                <span className="text-sm font-semibold text-gray-800 line-clamp-2">
                  {cat.name}
                </span>
                {typeof cat.productCount === "number" && (
                  <span className="text-xs text-gray-500">
                    {cat.productCount}{" "}
                    {cat.productCount === 1 ? "product" : "products"}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
