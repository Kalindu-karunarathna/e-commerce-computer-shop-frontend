import axios from "axios";
import toast from "react-hot-toast";
import env from "../config/env";
import { clearToken, getToken } from "../utils/authStorage";

const LOGIN_ENDPOINTS = ["/users/login", "/users/google-login"];
const SESSION_EXPIRED_TOAST_ID = "session-expired";

const unauthorizedListeners = new Set();

export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized() {
  unauthorizedListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors
    }
  });
}

function isLoginEndpoint(url = "") {
  const path = url.split("?")[0].replace(/\/+$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return LOGIN_ENDPOINTS.some(
    (endpoint) => normalized === endpoint || normalized.endsWith(endpoint)
  );
}

const apiClient = axios.create({
  baseURL: env.BACKEND_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const requestUrl = error.config?.url || "";

    if (status === 401 && getToken() && !isLoginEndpoint(requestUrl)) {
      clearToken();
      toast.error("Your session has expired. Please log in again.", {
        id: SESSION_EXPIRED_TOAST_ID,
      });
      notifyUnauthorized();
    }

    return Promise.reject(error);
  }
);

export default apiClient;
