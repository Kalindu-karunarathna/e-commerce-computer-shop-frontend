const LEGACY_CART_KEY = "cart";

export function readLegacyCart() {
  try {
    const raw = localStorage.getItem(LEGACY_CART_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item) => ({
        productId:
          typeof item?.productId === "string" ? item.productId.trim() : "",
        quantity: Number(item?.quantity),
      }))
      .filter(
        (item) =>
          item.productId &&
          Number.isInteger(item.quantity) &&
          item.quantity >= 1 &&
          item.quantity <= 100
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function clearLegacyCart() {
  try {
    localStorage.removeItem(LEGACY_CART_KEY);
  } catch {
    // Ignore storage errors
  }
}
