import apiClient from "./client";

export async function getMe(config) {
  const response = await apiClient.get("/users/", config);
  return response.data;
}

export async function getAllUsers(config) {
  const response = await apiClient.get("/users/all", config);
  return response.data;
}

export async function toggleBlock(userId, isBlocked) {
  const response = await apiClient.put(
    `/users/toggle-block/${encodeURIComponent(userId)}`,
    { isBlocked }
  );
  return response.data;
}
