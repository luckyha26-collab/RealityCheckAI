import axios from "axios";

import { API_BASE_URL } from "../config/api";

const TOKEN_KEY = "reality_check_token";

const API = axios.create({
  baseURL: API_BASE_URL,
});

// Attach the login token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Missing or expired token: clear it and go to the login page
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default API;