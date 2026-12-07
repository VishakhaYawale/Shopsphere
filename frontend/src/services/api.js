
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

const API = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach access token to every authenticated request.
API.interceptors.request.use(
  (config) => {
    const accessToken = sessionStorage.getItem("accessToken");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Refresh the access token when it expires.
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/accounts/login/") &&
      !originalRequest.url?.includes("/accounts/token/refresh/")
    ) {
      originalRequest._retry = true;

      const refreshToken = sessionStorage.getItem("refreshToken");

      if (refreshToken) {
        try {
          const response = await axios.post(
            `${API_BASE_URL}/accounts/token/refresh/`,
            { refresh: refreshToken }
          );

          const newAccessToken = response.data.access;

          sessionStorage.setItem("accessToken", newAccessToken);

          originalRequest.headers.Authorization =
            `Bearer ${newAccessToken}`;

          return API(originalRequest);
        } catch (refreshError) {
          sessionStorage.removeItem("accessToken");
          sessionStorage.removeItem("refreshToken");

          window.dispatchEvent(new Event("auth:logout"));

          return Promise.reject(refreshError);
        }
      }

      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("refreshToken");
      window.dispatchEvent(new Event("auth:logout"));
    }

    return Promise.reject(error);
  }
);

export default API;
