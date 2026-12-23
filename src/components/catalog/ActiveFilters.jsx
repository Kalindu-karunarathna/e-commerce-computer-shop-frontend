import { FiX } from "react-icons/fi";
import { formatPrice } from "../../utils/format";

export default function ActiveFilters({
  state,
  categories = [],
  brands = [],
  onRemove,
  onClearAll,
}) {
  const categoryMap = new Map(categories.map((c) => [c.slug, c.name]));
  const brandMap = new Map(brands.map((b) => [b.slug, b.name]));

  const chips = [];

  if (state.q) {
    chips.push({
      key: "q",
      label: `Search: "${state.q}"`,
      onRemove: () => onRemove("q"),
    });
  }

  state.category.forEach((slug) => {
    chips.push({
      key: `cat-${slug}`,
      label: `Category: ${categoryMap.get(slug) || slug}`,
      onRemove: () => onRemove("category", slug),
    });
  });

  state.brand.forEach((slug) => {
    chips.push({
      key: `brand-${slug}`,
      label: `Brand: ${brandMap.get(slug) || slug}`,
      onRemove: () => onRemove("brand", slug),
    });
  });

  if (state.minPrice !== "" || state.maxPrice !== "") {
    const minLabel = state.minPrice !== "" ? formatPrice(state.minPrice) : "Any";
    const maxLabel = state.maxPrice !== "" ? formatPrice(state.maxPrice) : "Any";
    chips.push({
      key: "price",
      label: `Price: ${minLabel} – ${maxLabel}`,
      onRemove: () => onRemove("price"),
    });
  }

  if (state.inStock) {
    chips.push({
      key: "inStock",
      label: "In stock only",
      onRemove: () => onRemove("inStock"),
    });
  }

  if (state.onSale) {
    chips.push({
      key: "onSale",
      label: "On sale",
      onRemove: () => onRemove("onSale"),
    });
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 bg-purple-50 text-purple-800 border border-purple-200 rounded-full px-3 py-1 text-xs font-medium"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove filter ${chip.label}`}
            className="hover:text-purple-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-full p-0.5 cursor-pointer"
          >
            <FiX className="w-3.5 h-3.5" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-medium text-purple-700 hover:text-purple-900 underline px-1 py-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded"
      >
        Clear all
      </button>
    </div>
  );
}
