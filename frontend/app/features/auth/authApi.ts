import apiClient from "../../lib/apiClient";

export type User = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
};

type ApiResponse<T> = { data: T };

export async function getCurrentUser() {
  const response = await apiClient.get<ApiResponse<User>>("/auth/me");
  return response.data.data;
}

export async function loginRequest(input: { email: string; password: string }) {
  const response = await apiClient.post<ApiResponse<User>>("/auth/login", input);
  return response.data.data;
}

export async function registerRequest(input: {
  name: string;
  email: string;
  password: string;
}) {
  const response = await apiClient.post<ApiResponse<User>>("/auth/register", input);
  return response.data.data;
}

export async function logoutRequest() {
  await apiClient.post("/auth/logout");
}

export async function updateNameRequest(name: string) {
  const response = await apiClient.patch<ApiResponse<User>>("/users/me", { name });
  return response.data.data;
}

export async function changePasswordRequest(input: {
  currentPassword: string;
  newPassword: string;
}) {
  const response = await apiClient.patch<ApiResponse<{ message: string }>>(
    "/users/me/password",
    input,
  );
  return response.data.data;
}
