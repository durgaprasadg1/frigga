import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createBorrower,
  deleteBorrower,
  fetchBorrowers,
  type Borrower,
  updateBorrower,
} from "./borrowerApi";
import { MAX_PAGE_SIZE } from "../../lib/pagination";

export const borrowerKeys = {
  all: ["borrowers"] as const,
  list: (page: number, q: string) => ["borrowers", "list", page, q] as const,
  options: ["borrowers", "options"] as const,
};

export function useBorrowers(page: number, q: string) {
  return useQuery({
    queryKey: borrowerKeys.list(page, q),
    queryFn: () => fetchBorrowers({ page, q }),
  });
}

/**
 * Every borrower, for dropdowns. Walks all pages so the loan form is never
 * limited to the first page of the borrowers table.
 */
export function useBorrowerOptions() {
  return useQuery({
    queryKey: borrowerKeys.options,
    queryFn: async () => {
      const all: Borrower[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const result = await fetchBorrowers({ page, q: "", limit: MAX_PAGE_SIZE });
        all.push(...result.items);
        totalPages = result.meta?.totalPages ?? 1;
        page += 1;
      } while (page <= totalPages);
      return all;
    },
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
