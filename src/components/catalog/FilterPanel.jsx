import { useState } from "react";
import { formatPrice } from "../../utils/format";

function PriceRangeFields({
  initialMin,
  initialMax,
  priceBounds,
  onApplyPrice,
}) {
  const [minInput, setMinInput] = useState(initialMin);
  const [maxInput, setMaxInput] = useState(initialMax);
  const [priceError, setPriceError] = useState("");

  const handlePriceSubmit = (e) => {
    e.preventDefault();
    const minTrim = minInput.trim();
    const maxTrim = maxInput.trim();

    if (minTrim !== "" && (Number.isNaN(Number(minTrim)) || Number(minTrim) < 0)) {
      setPriceError("Minimum price must be 0 or greater.");
      return;
    }
    if (maxTrim !== "" && (Number.isNaN(Number(maxTrim)) || Number(maxTrim) < 0)) {
      setPriceError("Maximum price must be 0 or greater.");
      return;
    }
    if (minTrim !== "" && maxTrim !== "" && Number(minTrim) > Number(maxTrim)) {
      setPriceError("Minimum price cannot exceed maximum price.");
      return;
    }

    setPriceError("");
    onApplyPrice(minTrim, maxTrim);
  };

  return (
    <form onSubmit={handlePriceSubmit} className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="filter-min-price"
            className="block text-xs text-gray-600 mb-1"
          >
            Min (LKR)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="any"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder={
              priceBounds?.min !== undefined ? String(priceBounds.min) : "0"
            }
            className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <div>
          <label
            htmlFor="filter-max-price"
            className="block text-xs text-gray-600 mb-1"
          >
            Max (LKR)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="any"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder={
              priceBounds?.max !== undefined ? String(priceBounds.max) : "Any"
            }
            className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {priceBounds &&
        priceBounds.min !== undefined &&
        priceBounds.max !== undefined && (
          <p className="text-xs text-gray-500">
            Range: {formatPrice(priceBounds.min)} – {formatPrice(priceBounds.max)}
          </p>
        )}

      {priceError && (
        <p className="text-xs text-red-600" role="alert">
          {priceError}
        </p>
      )}

      <button
        type="submit"
        className="w-full rounded-lg bg-purple-600 text-white text-sm font-medium py-1.5 hover:bg-purple-700 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      >
        Apply Price
      </button>
    </form>
  );
}

export default function FilterPanel({
  state,
  categories = [],
  brands = [],
  priceBounds = null,
  onToggleCategory,
  onToggleBrand,
  onApplyPrice,
  onToggleFlag,
  onClearAll,
}) {
  const [brandQuery, setBrandQuery] = useState("");

  const filteredBrands = brandQuery.trim()
    ? brands.filter((b) =>
        b.name.toLowerCase().includes(brandQuery.trim().toLowerCase())
      )
    : brands;

  const hasActiveFilters =
    Boolean(state.q) ||
    state.category.length > 0 ||
    state.brand.length > 0 ||
    state.minPrice !== "" ||
    state.maxPrice !== "" ||
    state.inStock ||
    state.onSale;

  return (
    <div className="bg-white rounded-2xl shadow-md p-4 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <h2 className="text-base font-semibold text-gray-900">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-purple-600 hover:text-purple-800 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-sm font-semibold text-gray-800 mb-2">Categories</h3>
        {categories.length === 0 ? (
          <p className="text-xs text-gray-500">No categories available.</p>
        ) : (
          <ul className="space-y-1 max-h-60 overflow-y-auto pr-1">
            {categories.map((cat) => {
              const selected = state.category.includes(cat.slug);
              return (
                <li key={cat._id || cat.slug}>
                  <button
                    type="button"
                    onClick={() => onToggleCategory(cat.slug)}
                    aria-pressed={selected}
                    className={`w-full flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg text-sm transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                      selected
                        ? "bg-purple-100 text-purple-900 font-medium"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    {typeof cat.productCount === "number" && (
                      <span
                        className={`ml-2 text-xs shrink-0 ${
                          selected ? "text-purple-700" : "text-gray-400"
                        }`}
                      >
                        ({cat.productCount})
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Brands */}
      <div>
        <h3 className="text-sm font-semibold text-gray-800 mb-2">Brands</h3>
        {brands.length > 8 && (
          <div className="mb-2">
            <label htmlFor="filter-brand-search" className="sr-only">
              Search brands
            </label>
            <input
              id="filter-brand-search"
              type="text"
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
              placeholder="Search brands..."
              className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        )}
        {filteredBrands.length === 0 ? (
          <p className="text-xs text-gray-500">No matching brands.</p>
        ) : (
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            {filteredBrands.map((b) => {
              const checked = state.brand.includes(b.slug);
              const checkboxId = `brand-filter-${b.slug}`;
              return (
                <label
                  key={b._id || b.slug}
                  htmlFor={checkboxId}
                  className="flex items-center justify-between text-sm text-gray-700 hover:text-gray-900 cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleBrand(b.slug)}
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="truncate">{b.name}</span>
                  </span>
                  {typeof b.productCount === "number" && (
                    <span className="text-xs text-gray-400 ml-2 shrink-0">
                      ({b.productCount})
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-sm font-semibold text-gray-800 mb-2">Price Range</h3>
        <PriceRangeFields
          key={`${state.minPrice}|${state.maxPrice}`}
          initialMin={state.minPrice}
          initialMax={state.maxPrice}
          priceBounds={priceBounds}
          onApplyPrice={onApplyPrice}
        />
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 border-t border-gray-200 pt-4">
        <label
          htmlFor="filter-in-stock"
          className="flex items-center justify-between text-sm text-gray-700 cursor-pointer"
        >
          <span>In stock only</span>
          <input
            id="filter-in-stock"
            type="checkbox"
            checked={state.inStock}
            onChange={(e) => onToggleFlag("inStock", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
          />
        </label>

        <label
          htmlFor="filter-on-sale"
          className="flex items-center justify-between text-sm text-gray-700 cursor-pointer"
        >
          <span>On sale</span>
          <input
            id="filter-on-sale"
            type="checkbox"
            checked={state.onSale}
            onChange={(e) => onToggleFlag("onSale", e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={onClearAll}
        className="w-full rounded-lg border border-gray-300 text-gray-700 text-sm font-medium py-1.5 hover:bg-gray-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      >
        Clear all filters
      </button>
    </div>
  );
}
