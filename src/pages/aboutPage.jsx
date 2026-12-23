import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import site from "../config/site";
import { listCached as listCategoriesCached } from "../api/categories";
import { buildCatalogUrl } from "../utils/catalogParams";

const ORDER_STEPS = Object.freeze([
  {
    step: "1",
    title: "Browse & filter",
    description:
      "Search by keyword or filter products by category, brand, price range, and availability.",
  },
  {
    step: "2",
    title: "Add to cart & checkout",
    description:
      "Review full specifications, add items to your cart, and submit your shipping details.",
  },
  {
    step: "3",
    title: "Track your orders",
    description:
      "Check your order history and current status any time from the My Orders page.",
  },
]);

export default function AboutPage() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    listCategoriesCached({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && Array.isArray(data)) {
          setCategories(data);
        }
      })
      .catch(() => {
        // Silent on failure
      });

    return () => controller.abort();
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Intro */}
      <section className="bg-white rounded-2xl shadow-md p-6 sm:p-10 space-y-4">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
          About {site.name}
        </h1>
        <p className="text-base text-gray-700 leading-relaxed">
          {site.name} is an online computer shop designed to make browsing
          computer hardware, systems, and peripherals straightforward. Compare
          specifications, check current pricing and availability, and place
          orders online in a few steps.
        </p>
      </section>

      {/* What we sell */}
      <section className="bg-white rounded-2xl shadow-md p-6 sm:p-10 space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">What we offer</h2>
        <p className="text-sm sm:text-base text-gray-600">
          Browse our catalog across a wide range of computing categories:
        </p>
        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-2.5 pt-2">
            {categories.map((cat) => (
              <Link
                key={cat._id || cat.slug}
                to={buildCatalogUrl({ category: [cat.slug] })}
                className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 px-4 py-1.5 text-sm font-medium hover:bg-purple-100 transition-colors"
              >
                <span>{cat.name}</span>
                {typeof cat.productCount === "number" && (
                  <span className="text-xs text-purple-600">
                    ({cat.productCount})
                  </span>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            Components, laptops, desktops, monitors, storage, and everyday
            accessories.
          </p>
        )}
      </section>

      {/* How ordering works */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">How ordering works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ORDER_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl shadow-md p-6 space-y-3"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-purple-600 text-white font-bold text-sm">
                {item.step}
              </span>
              <h3 className="text-lg font-semibold text-gray-900">
                {item.title}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white rounded-2xl shadow-md p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Ready to explore the catalog?
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Browse available products or reach out if you have a question.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/products"
            className="rounded-xl bg-purple-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-purple-700 transition"
          >
            Browse Products
          </Link>
          <Link
            to="/contact"
            className="rounded-xl border border-gray-300 bg-white text-gray-800 px-5 py-2.5 text-sm font-semibold hover:bg-gray-100 transition"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
