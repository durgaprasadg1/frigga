import apiClient from "../../lib/apiClient";
import { PAGE_SIZE, type PageMeta } from "../../lib/pagination";

export type LoanStatus = "ACTIVE" | "RETURNED";
export type LoanCategory = "BOOK" | "GADGET" | "CLOTHING" | "MONEY" | "OTHER";
export type Loan = {
  _id: string;
  // null when the borrower was deleted after the loan was returned
  borrowerId: { _id: string; name: string } | string | null;
  itemName: string;
  category: LoanCategory;
  description?: string;
  lentOn: string;
  dueOn: string;
  returnedOn?: string;
  status: LoanStatus;
};

export type LoanInput = {
  borrowerId: string;
  itemName: string;
  category: LoanCategory;
  /** On update, `null` clears the description. */
  description?: string | null;
  /** Date-only strings (YYYY-MM-DD); the API stores them as UTC midnight. */
  lentOn: string;
  dueOn: string;
};

type ApiResponse<T> = { data: T; meta?: PageMeta };

export async function fetchLoans(params: {
  page: number;
  q: string;
  status: string;
}) {
  const response = await apiClient.get<ApiResponse<Loan[]>>("/loans", {
    params: { ...params, limit: PAGE_SIZE },
  });
  return { items: response.data.data, meta: response.data.meta };
}

export async function createLoan(input: LoanInput) {
  const response = await apiClient.post<ApiResponse<Loan>>("/loans", input);
  return response.data.data;
}

export async function updateLoan(input: LoanInput & { id: string }) {
  const { id, ...data } = input;
  const response = await apiClient.patch<ApiResponse<Loan>>(`/loans/${id}`, data);
  return response.data.data;
}

export async function returnLoan(id: string) {
  const response = await apiClient.post<ApiResponse<Loan>>(`/loans/${id}/return`);
  return response.data.data;
}

export async function deleteLoan(id: string) {
  const response = await apiClient.delete<ApiResponse<{ message: string }>>(
    `/loans/${id}`,
  );
  return response.data.data;
}

export type DashboardSummary = {
  active: number;
  overdue: number;
  returned: number;
  dueSoon: Loan[];
};

export async function fetchDashboard() {
  const response = await apiClient.get<ApiResponse<DashboardSummary>>("/dashboard");
  return response.data.data;
}
