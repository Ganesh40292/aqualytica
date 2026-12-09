const trimTrailingSlash = (url) => String(url || "").replace(/\/+$/, "");

/**
 * Resolves the configured Spring Boot backend origin from Settings (localStorage),
 * Vite environment configuration, or the local default.
 */
export const getBackendOrigin = () => {
  const stored = typeof window !== "undefined" ? localStorage.getItem("wqms-api-backend-url") : null;
  if (stored && stored.trim()) return trimTrailingSlash(stored.trim());
  if (import.meta.env.VITE_API_BASE_URL) {
    return trimTrailingSlash(import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, ""));
  }
  return "http://localhost:8080";
};

/**
 * Resolves the Spring Boot REST API base path (`/api`).
 */
export const getApiBaseUrl = () => `${getBackendOrigin()}/api`;

/**
 * Resolves the configured Python Flask ML service origin from Settings (localStorage),
 * Vite environment configuration, or the local default.
 */
export const getMlOrigin = () => {
  const stored = typeof window !== "undefined" ? localStorage.getItem("wqms-api-ml-url") : null;
  if (stored && stored.trim()) return trimTrailingSlash(stored.trim());
  if (import.meta.env.VITE_ML_API_BASE_URL) {
    return trimTrailingSlash(import.meta.env.VITE_ML_API_BASE_URL);
  }
  return "http://localhost:5000";
};
