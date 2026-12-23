import { FiPlus, FiTrash2 } from "react-icons/fi";

export const MAX_SPECS = 30;

// eslint-disable-next-line react-refresh/only-export-components
export function sanitizeSpecs(rows = []) {
  const cleaned = [];
  for (let i = 0; i < rows.length; i += 1) {
    const key = typeof rows[i]?.key === "string" ? rows[i].key.trim() : "";
    const value = typeof rows[i]?.value === "string" ? rows[i].value.trim() : "";

    if (!key && !value) {
      continue;
    }
    if (!key || !value) {
      return {
        specs: [],
        error: `Specification row ${i + 1} must have both a key and a value.`,
      };
    }
    if (key.length > 50) {
      return {
        specs: [],
        error: `Specification key "${key.slice(0, 20)}..." must be 50 characters or fewer.`,
      };
    }
    if (value.length > 200) {
      return {
        specs: [],
        error: `Specification value for "${key}" must be 200 characters or fewer.`,
      };
    }
    cleaned.push({ key, value });
  }

  if (cleaned.length > MAX_SPECS) {
    return {
      specs: [],
      error: `At most ${MAX_SPECS} specifications are allowed.`,
    };
  }

  return { specs: cleaned, error: null };
}

export default function SpecsEditor({ specs = [], onChange, fieldErrors = [] }) {
  const handleAddRow = () => {
    if (specs.length >= MAX_SPECS) {
      return;
    }
    onChange([...specs, { key: "", value: "" }]);
  };

  const handleRemoveRow = (index) => {
    onChange(specs.filter((_, i) => i !== index));
  };

  const handleRowChange = (index, field, val) => {
    const next = specs.map((row, i) =>
      i === index ? { ...row, [field]: val } : row
    );
    onChange(next);
  };

  const specErrors = fieldErrors.filter(
    (err) => err?.field && err.field.startsWith("specs")
  );

  return (
    <div className="sm:col-span-2 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="block text-sm font-medium text-gray-700">
            Specifications ({specs.length}/{MAX_SPECS})
          </span>
          <p className="text-xs text-gray-500">
            Optional technical specs (e.g. Cores, VRAM, Clock Speed). Empty rows
            are ignored.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddRow}
          disabled={specs.length >= MAX_SPECS}
          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1.5 text-xs font-semibold hover:bg-purple-100 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FiPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Add spec
        </button>
      </div>

      {specErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 space-y-1"
        >
          {specErrors.map((err, idx) => (
            <p key={idx}>{err.message}</p>
          ))}
        </div>
      )}

      {specs.length > 0 && (
        <div className="space-y-2">
          {specs.map((row, index) => (
            <div key={index} className="flex items-center gap-2">
              <div className="w-2/5">
                <label htmlFor={`spec-key-${index}`} className="sr-only">
                  Spec key {index + 1}
                </label>
                <input
                  id={`spec-key-${index}`}
                  type="text"
                  maxLength={50}
                  value={row.key}
                  onChange={(e) =>
                    handleRowChange(index, "key", e.target.value)
                  }
                  placeholder="Key (e.g. Memory)"
                  className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <div className="flex-1">
                <label htmlFor={`spec-value-${index}`} className="sr-only">
                  Spec value {index + 1}
                </label>
                <input
                  id={`spec-value-${index}`}
                  type="text"
                  maxLength={200}
                  value={row.value}
                  onChange={(e) =>
                    handleRowChange(index, "value", e.target.value)
                  }
                  placeholder="Value (e.g. 16GB GDDR6)"
                  className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => handleRemoveRow(index)}
                aria-label={`Remove specification row ${index + 1}`}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition cursor-pointer"
              >
                <FiTrash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
