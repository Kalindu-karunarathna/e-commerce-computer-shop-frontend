import apiClient from "./client";

function cleanQueryParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }
    if (typeof value === "boolean") {
      if (value) {
        cleaned[key] = "true";
      }
      return;
    }
    if (Array.isArray(value)) {
      const joined = value.filter(Boolean).join(",");
      if (joined) {
        cleaned[key] = joined;
      }
      return;
    }
    cleaned[key] = value;
  });
  return cleaned;
}

export async function list(params = {}, config = {}) {
  const response = await apiClient.get("/products", {
    ...config,
    params: cleanQueryParams(params),
  });
  return response.data;
}

export async function manage(params = {}, config = {}) {
  const response = await apiClient.get("/products/manage", {
    ...config,
    params: cleanQueryParams(params),
  });
  return response.data;
}

export async function get(productId, config = {}) {
  const response = await apiClient.get(
    `/products/${encodeURIComponent(productId)}`,
    config
  );
  return response.data;
}

export async function create(productData) {
  const response = await apiClient.post("/products/", productData);
  return response.data;
}

export async function update(productId, productData) {
  const response = await apiClient.put(
    `/products/${encodeURIComponent(productId)}`,
    productData
  );
  return response.data;
}

export async function remove(productId) {
  const response = await apiClient.delete(
    `/products/${encodeURIComponent(productId)}`
  );
  return response.data;
}
