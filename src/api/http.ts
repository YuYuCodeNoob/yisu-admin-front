import axios from "axios";
import { getToken, clearAuth } from "../auth/token";

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8182",
  timeout: 15000,
});

// 请求：自动带上 Bearer token
http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应：401 直接清理登录态
http.interceptors.response.use(
  (resp) => resp,
  (err) => {
    if (err?.response?.status === 401) {
      clearAuth();
      // 这里不要强依赖 window.location 也行；先简单处理
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);
