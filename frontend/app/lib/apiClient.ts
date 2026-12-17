import axios from "axios";
import { notify } from "./notify";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

/** Endpoints where a 401 means "wrong credentials", not "session expired". */
const CREDENTIAL_ENDPOINTS = ["/auth/login", "/auth/register", "/auth/logout"];

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      notify.error("The request could not be completed.");
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const url = error.config?.url ?? "";
    const message =
      typeof error.response?.data?.error?.message === "string"
        ? error.response.data.error.message
        : error.response
          ? "The request could not be completed."
          : "Could not reach the server. Check your connection.";

    // The session probe on page load is expected to fail when logged out.
    if (status === 401 && url === "/auth/me") {
      return Promise.reject(error);
    }

    const isCredentialCall = CREDENTIAL_ENDPOINTS.some((path) => url.startsWith(path));
    if (status === 401 && !isCredentialCall && typeof window !== "undefined") {
      notify.warning("Your session has expired. Please sign in again.");
      window.location.assign("/login");
    } else {
      notify.error(message);
    }

    return Promise.reject(error);
  },
);

export default apiClient;
