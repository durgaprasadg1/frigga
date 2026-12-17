import axios from "axios";
import { notify } from "./notify";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message =
        typeof error.response?.data?.error?.message === "string"
          ? error.response.data.error.message
          : "The request could not be completed.";

      if (status === 401 && error.config?.url === "/auth/me") {
        return Promise.reject(error);
      }

      if (status === 401 && typeof window !== "undefined") {
        if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
          notify.warning("Your session has expired. Please sign in again.");
          window.location.assign("/login");
        }
      } else {
        notify.error(message);
      }
    } else {
      notify.error("The request could not be completed.");
    }

    return Promise.reject(error);
  },
);

export default apiClient;
