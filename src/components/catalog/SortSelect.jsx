import { CATALOG_SORTS } from "../../utils/catalogParams";

export default function SortSelect({ value, onChange, id = "catalog-sort" }) {
  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor={id}
        className="text-sm font-medium text-gray-700 whitespace-nowrap"
      >
        Sort by
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
      >
        {CATALOG_SORTS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
