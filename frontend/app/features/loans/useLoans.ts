import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createLoan,
  deleteLoan,
  fetchDashboard,
  fetchLoans,
  returnLoan,
  updateLoan,
} from "./loanApi";

export const loanKeys = {
  all: ["loans"] as const,
  list: (page: number, q: string, status: string) =>
    ["loans", page, q, status] as const,
  dashboard: ["dashboard"] as const,
};

export function useLoans(page: number, q: string, status: string) {
  return useQuery({
    queryKey: loanKeys.list(page, q, status),
    queryFn: () => fetchLoans({ page, q, status }),
  });
}

export function useDashboard() {
  return useQuery({ queryKey: loanKeys.dashboard, queryFn: fetchDashboard });
}

export function useLoanMutations() {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: loanKeys.all }),
      queryClient.invalidateQueries({ queryKey: loanKeys.dashboard }),
      queryClient.invalidateQueries({ queryKey: ["borrowers"] }),
    ]);
  };
  return {
    create: useMutation({ mutationFn: createLoan, onSuccess: refresh }),
    update: useMutation({ mutationFn: updateLoan, onSuccess: refresh }),
    returnLoan: useMutation({ mutationFn: returnLoan, onSuccess: refresh }),
    remove: useMutation({ mutationFn: deleteLoan, onSuccess: refresh }),
  };
}
