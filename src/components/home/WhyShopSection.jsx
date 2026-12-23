import { LuLayers, LuShoppingBag, LuTag } from "react-icons/lu";

const BENEFITS = Object.freeze([
  {
    icon: LuLayers,
    title: "Wide selection of PC parts & systems",
    description:
      "Browse processors, graphics cards, laptops, monitors, storage, and accessories organized by category and brand.",
  },
  {
    icon: LuTag,
    title: "Clear, upfront pricing",
    description:
      "Compare current prices, discounts, and detailed technical specifications directly on every product page.",
  },
  {
    icon: LuShoppingBag,
    title: "Simple online ordering",
    description:
      "Filter the catalog, add items to your cart, place your order, and follow your order status from your account.",
  },
]);

export default function WhyShopSection() {
  return (
    <section
      aria-labelledby="why-shop-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
    >
      <h2
        id="why-shop-heading"
        className="text-xl sm:text-2xl font-bold text-gray-900 mb-6 text-center"
      >
        Why shop with us
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {BENEFITS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-white rounded-2xl shadow-sm p-6 flex flex-col items-start gap-3"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <Icon className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-gray-900">
                {item.title}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
