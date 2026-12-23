export const CATALOG_SORTS = Object.freeze([
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
  { value: "discount_desc", label: "Biggest discounts" },
]);

const VALID_SORT_VALUES = new Set(CATALOG_SORTS.map((s) => s.value));
const MAX_SLUG_LIST = 20;

export const DEFAULT_CATALOG_STATE = Object.freeze({
  q: "",
  category: [],
  brand: [],
  minPrice: "",
  maxPrice: "",
  inStock: false,
  onSale: false,
  sort: "newest",
  page: 1,
});

function parseCsvSlugs(raw) {
  if (!raw || typeof raw !== "string") {
    return [];
  }
  const seen = new Set();
  const result = [];
  for (const part of raw.split(",")) {
    const slug = part.trim().toLowerCase();
    if (slug && !seen.has(slug)) {
      seen.add(slug);
      result.push(slug);
      if (result.length >= MAX_SLUG_LIST) {
        break;
      }
    }
  }
  return result;
}

function parseNonNegativePrice(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return "";
  }
  const trimmed = String(raw).trim();
  if (!trimmed) {
    return "";
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) {
    return "";
  }
  return String(num);
}

function parsePage(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return 1;
  }
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1) {
    return 1;
  }
  return num;
}

export function parseCatalogParams(searchParams) {
  const params =
    searchParams instanceof URLSearchParams
      ? searchParams
      : new URLSearchParams(searchParams || "");

  const q = (params.get("q") || "").trim();
  const category = parseCsvSlugs(params.get("category"));
  const brand = parseCsvSlugs(params.get("brand"));
  let minPrice = parseNonNegativePrice(params.get("minPrice"));
  let maxPrice = parseNonNegativePrice(params.get("maxPrice"));

  if (minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice)) {
    minPrice = "";
    maxPrice = "";
  }

  const inStock = params.get("inStock") === "true";
  const onSale = params.get("onSale") === "true";

  const rawSort = (params.get("sort") || "").trim();
  const sort = VALID_SORT_VALUES.has(rawSort) ? rawSort : "newest";
  const page = parsePage(params.get("page"));

  return {
    q,
    category,
    brand,
    minPrice,
    maxPrice,
    inStock,
    onSale,
    sort,
    page,
  };
}

export function serializeCatalogParams(state) {
  const params = new URLSearchParams();
  const merged = { ...DEFAULT_CATALOG_STATE, ...state };

  const q = typeof merged.q === "string" ? merged.q.trim() : "";
  if (q) {
    params.set("q", q);
  }

  const categories = Array.isArray(merged.category)
    ? Array.from(new Set(merged.category.map((s) => String(s).trim().toLowerCase()).filter(Boolean))).slice(0, MAX_SLUG_LIST)
    : [];
  if (categories.length > 0) {
    params.set("category", categories.join(","));
  }

  const brands = Array.isArray(merged.brand)
    ? Array.from(new Set(merged.brand.map((s) => String(s).trim().toLowerCase()).filter(Boolean))).slice(0, MAX_SLUG_LIST)
    : [];
  if (brands.length > 0) {
    params.set("brand", brands.join(","));
  }

  const minPrice = parseNonNegativePrice(merged.minPrice);
  const maxPrice = parseNonNegativePrice(merged.maxPrice);
  if (minPrice !== "") {
    params.set("minPrice", minPrice);
  }
  if (maxPrice !== "") {
    params.set("maxPrice", maxPrice);
  }

  if (merged.inStock) {
    params.set("inStock", "true");
  }
  if (merged.onSale) {
    params.set("onSale", "true");
  }

  const sort = VALID_SORT_VALUES.has(merged.sort) ? merged.sort : "newest";
  if (sort !== "newest") {
    params.set("sort", sort);
  }

  const page = parsePage(merged.page);
  if (page > 1) {
    params.set("page", String(page));
  }

  return params;
}

export function toCatalogApiParams(state, limit = 12) {
  const apiParams = {
    page: parsePage(state.page),
    limit,
    sort: VALID_SORT_VALUES.has(state.sort) ? state.sort : "newest",
  };

  if (state.q) {
    apiParams.q = state.q;
  }
  if (Array.isArray(state.category) && state.category.length > 0) {
    apiParams.category = state.category.join(",");
  }
  if (Array.isArray(state.brand) && state.brand.length > 0) {
    apiParams.brand = state.brand.join(",");
  }
  if (state.minPrice !== "") {
    apiParams.minPrice = Number(state.minPrice);
  }
  if (state.maxPrice !== "") {
    apiParams.maxPrice = Number(state.maxPrice);
  }
  if (state.inStock) {
    apiParams.inStock = true;
  }
  if (state.onSale) {
    apiParams.onSale = true;
  }

  return apiParams;
}

export function buildCatalogUrl(partialState = {}) {
  const qs = serializeCatalogParams(partialState).toString();
  return qs ? `/products?${qs}` : "/products";
}
