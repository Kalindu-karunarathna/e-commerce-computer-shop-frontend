import apiClient from "./client";

export async function list(config = {}) {
  const response = await apiClient.get("/brands", config);
  return response.data;
}

export async function manage(config = {}) {
  const response = await apiClient.get("/brands/manage", config);
  return response.data;
}

export async function create(body) {
  const response = await apiClient.post("/brands", body);
  return response.data;
}

export async function update(id, body) {
  const response = await apiClient.put(
    `/brands/${encodeURIComponent(id)}`,
    body
  );
  return response.data;
}

export async function remove(id) {
  const response = await apiClient.delete(
    `/brands/${encodeURIComponent(id)}`
  );
  return response.data;
}
