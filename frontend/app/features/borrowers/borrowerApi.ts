import apiClient from "../../lib/apiClient";

export type Borrower = {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
};

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ApiResponse<T> = { data: T; meta?: PageMeta };

export async function fetchBorrowers(params: { page: number; q: string }) {
  const response = await apiClient.get<ApiResponse<Borrower[]>>("/borrowers", {
    params: { ...params, limit: 10 },
  });
  return { items: response.data.data, meta: response.data.meta };
}

export async function createBorrower(input: Omit<Borrower, "_id">) {
  const response = await apiClient.post<ApiResponse<Borrower>>("/borrowers", input);
  return response.data.data;
}

export async function updateBorrower(input: Borrower) {
  const { _id, ...data } = input;
  const response = await apiClient.patch<ApiResponse<Borrower>>(
    `/borrowers/${_id}`,
    data,
  );
  return response.data.data;
}

export async function deleteBorrower(id: string) {
  const response = await apiClient.delete<ApiResponse<{ message: string }>>(
    `/borrowers/${id}`,
  );
  return response.data.data;
}
