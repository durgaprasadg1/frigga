import apiClient from "../../lib/apiClient";
import { PAGE_SIZE, type PageMeta } from "../../lib/pagination";

export type Borrower = {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
};

export type BorrowerInput = {
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
};

/** On update, `null` asks the API to clear an optional field. */
export type BorrowerUpdateInput = {
  _id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
};

type ApiResponse<T> = { data: T; meta?: PageMeta };

export async function fetchBorrowers(params: { page: number; q: string; limit?: number }) {
  const response = await apiClient.get<ApiResponse<Borrower[]>>("/borrowers", {
    params: { limit: PAGE_SIZE, ...params },
  });
  return { items: response.data.data, meta: response.data.meta };
}

export async function createBorrower(input: BorrowerInput) {
  const response = await apiClient.post<ApiResponse<Borrower>>("/borrowers", input);
  return response.data.data;
}

export async function updateBorrower(input: BorrowerUpdateInput) {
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
