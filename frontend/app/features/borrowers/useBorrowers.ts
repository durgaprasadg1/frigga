import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createBorrower,
  deleteBorrower,
  fetchBorrowers,
  updateBorrower,
} from "./borrowerApi";

export const borrowerKeys = {
  all: ["borrowers"] as const,
  list: (page: number, q: string) => ["borrowers", page, q] as const,
};

export function useBorrowers(page: number, q: string) {
  return useQuery({
    queryKey: borrowerKeys.list(page, q),
    queryFn: () => fetchBorrowers({ page, q }),
  });
}

export function useBorrowerMutations() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: borrowerKeys.all });

  return {
    create: useMutation({ mutationFn: createBorrower, onSuccess: refresh }),
    update: useMutation({ mutationFn: updateBorrower, onSuccess: refresh }),
    remove: useMutation({ mutationFn: deleteBorrower, onSuccess: refresh }),
  };
}
