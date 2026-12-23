import { Link } from "react-router-dom";
import site from "../../config/site";
import { buildCatalogUrl } from "../../utils/catalogParams";

export default function HeroSection() {
  const dealsUrl = buildCatalogUrl({ onSale: true, sort: "discount_desc" });

  return (
    <section className="w-full bg-gradient-to-br from-purple-900 via-purple-700 to-indigo-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="max-w-2xl space-y-6">
          <p className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs sm:text-sm font-medium tracking-wide uppercase">
            {site.name} Online Store
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
            Build, Upgrade, and Power Your Setup
          </h1>
          <p className="text-base sm:text-lg text-purple-100 leading-relaxed">
            {site.tagline} Explore processors, graphics cards, laptops,
            monitors, and everyday peripherals in one place.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/products"
              className="inline-flex items-center justify-center rounded-xl bg-white text-purple-800 font-semibold px-6 py-3 text-sm sm:text-base shadow-md hover:bg-purple-50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Shop now
            </Link>
            <Link
              to={dealsUrl}
              className="inline-flex items-center justify-center rounded-xl bg-purple-600/80 text-white border border-white/30 font-semibold px-6 py-3 text-sm sm:text-base hover:bg-purple-600 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Shop deals
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
