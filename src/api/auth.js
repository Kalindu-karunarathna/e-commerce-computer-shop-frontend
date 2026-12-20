import apiClient from "./client";

export async function login({ email, password }) {
  const response = await apiClient.post("/users/login", { email, password });
  return response.data;
}

export async function googleLogin(token) {
  const response = await apiClient.post("/users/google-login", { token });
  return response.data;
}

export async function register({ email, password, firstName, lastName }) {
  const response = await apiClient.post("/users/", {
    email,
    password,
    firstName,
    lastName,
  });
  return response.data;
}

export async function sendOtp(email) {
  const response = await apiClient.post("/users/send-otp", { email });
  return response.data;
}

export async function validateOtp({ email, otp, newPassword }) {
  const response = await apiClient.post("/users/validate-otp", {
    email,
    otp,
    newPassword,
  });
  return response.data;
}
