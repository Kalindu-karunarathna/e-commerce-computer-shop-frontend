const ALLOWED_PAYHERE_URLS = Object.freeze(
  new Set([
    "https://sandbox.payhere.lk/pay/checkout",
    "https://www.payhere.lk/pay/checkout",
  ])
);

export function submitPayHereForm({ actionUrl, fields } = {}) {
  if (typeof actionUrl !== "string" || !ALLOWED_PAYHERE_URLS.has(actionUrl)) {
    throw new Error("Unsupported payment gateway address");
  }

  if (
    !fields ||
    Object.prototype.toString.call(fields) !== "[object Object]"
  ) {
    throw new Error("Invalid payment form fields");
  }

  const entries = Object.entries(fields);
  for (const [key, value] of entries) {
    if (typeof key !== "string" || !key || typeof value !== "string") {
      throw new Error("Invalid payment form fields");
    }
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = actionUrl;
  form.style.display = "none";

  for (const [key, value] of entries) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  try {
    form.submit();
  } finally {
    form.remove();
  }
}
