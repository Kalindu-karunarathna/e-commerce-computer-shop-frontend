const priceFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return "LKR 0.00";
  }
  return `LKR ${priceFormatter.format(num)}`;
}

export function discountPercent(product) {
  if (!product) {
    return 0;
  }
  if (
    typeof product.discountPercent === "number" &&
    Number.isFinite(product.discountPercent) &&
    product.discountPercent >= 0
  ) {
    return Math.min(100, Math.round(product.discountPercent));
  }
  const price = Number(product.price);
  const labelPrice = Number(product.labelPrice);
  if (
    Number.isFinite(price) &&
    Number.isFinite(labelPrice) &&
    labelPrice > price &&
    labelPrice > 0
  ) {
    return Math.min(100, Math.round(((labelPrice - price) / labelPrice) * 100));
  }
  return 0;
}

export function getProductImage(product) {
  if (Array.isArray(product?.images) && product.images.length > 0 && product.images[0]) {
    return product.images[0];
  }
  return "/default.jpg";
}
