import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Pagination,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
} from "../components/ui";
import { useBorrowerOptions } from "../features/borrowers/useBorrowers";
import type { Loan, LoanInput } from "../features/loans/loanApi";
import { LoanForm } from "../features/loans/LoanForm";
import { useLoanMutations, useLoans } from "../features/loans/useLoans";
import { useDebounce } from "../hooks/useDebounce";
import { notify } from "../lib/notify";
import { formatDate, isOverdue } from "../utils/dates";

type StatusFilter = "" | "ACTIVE" | "OVERDUE" | "RETURNED";

export default function LoansPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const status = (searchParams.get("status") || "") as StatusFilter;
  const urlQuery = searchParams.get("q") || "";
  const [searchValue, setSearchValue] = useState(urlQuery);
  const debouncedSearch = useDebounce(searchValue.trim());
  const [editing, setEditing] = useState<Loan | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Loan | null>(null);
  const query = useLoans(page, urlQuery, status);
  const borrowerQuery = useBorrowerOptions();
  const mutations = useLoanMutations();

  // Push the debounced search into the URL (resetting to page 1). Using the
  // functional form keeps the current status filter without re-running when it changes.
  useEffect(() => {
    setSearchParams(
      (previous) => {
        if ((previous.get("q") ?? "") === debouncedSearch) return previous;
        const next = new URLSearchParams(previous);
        if (debouncedSearch) next.set("q", debouncedSearch);
        else next.delete("q");
        next.set("page", "1");
        return next;
      },
      { replace: true },
    );
  }, [debouncedSearch, setSearchParams]);

  function closeForm() {
    setAdding(false);
    setEditing(null);
  }

  // Failures are already reported by the API client; we only need to keep
  // dialogs open (or do nothing) when a request fails.
  async function saveLoan(values: LoanInput) {
    try {
      if (editing) {
        await mutations.update.mutateAsync({ ...values, id: editing._id });
        notify.success("Loan updated.");
      } else {
        await mutations.create.mutateAsync(values);
        notify.success("Loan added.");
      }
      closeForm();
    } catch {
      // handled by the API client
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await mutations.remove.mutateAsync(deleting._id);
      notify.success("Loan deleted.");
    } catch {
      // handled by the API client
    } finally {
      setDeleting(null);
    }
  }

  async function markReturned(loan: Loan) {
    try {
      await mutations.returnLoan.mutateAsync(loan._id);
      notify.success("Loan marked as returned.");
    } catch {
      // handled by the API client
    }
  }

  const loans = query.data?.items ?? [];
  const meta = query.data?.meta;
  const borrowers = borrowerQuery.data ?? [];
  const canCreate = borrowers.length > 0;

  return (
    <>
      <PageHeader
        title="Loans"
        description="Keep track of items you have lent."
        action={<Button onClick={() => canCreate ? setAdding(true) : notify.info("Add a borrower before creating a loan.")}><Plus size={18} /> Add loan</Button>}
      />
      <Card>
        <div className="list-toolbar">
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <Input id="loan-search" label="Search items" value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Search by item" />
          </div>
          <Select id="loan-status" label="Status" value={status} onChange={(event) => {
            const nextStatus = event.target.value as StatusFilter;
            setSearchParams({ ...(urlQuery ? { q: urlQuery } : {}), ...(nextStatus ? { status: nextStatus } : {}), page: "1" });
          }}>
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="OVERDUE">Overdue</option>
            <option value="RETURNED">Returned</option>
          </Select>
          {meta && <span className="result-count">{meta.total} {meta.total === 1 ? "loan" : "loans"}</span>}
        </div>
        {query.isLoading ? <TableSkeleton /> : query.isError ? (
          <EmptyState title="Loans couldn't load" description="Check your connection and try again." action={<Button variant="secondary" onClick={() => void query.refetch()}>Try again</Button>} />
        ) : loans.length === 0 ? (
          <EmptyState title={urlQuery || status ? "No matching loans" : "No loans yet"} description={urlQuery || status ? "Try changing the search or status filter." : "Create a borrower first, then add a loan."} action={!urlQuery && !status && canCreate ? <Button onClick={() => setAdding(true)}><Plus size={18} /> Add loan</Button> : undefined} />
        ) : (
          <>
            <Table>
              <thead><tr><th>Item</th><th>Borrower</th><th>Due</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {loans.map((loan) => {
                  const overdue = isOverdue(loan);
                  // borrowerId is null when the borrower was deleted after the loan was returned.
                  const borrowerName = loan.borrowerId && typeof loan.borrowerId === "object" ? loan.borrowerId.name : "Deleted borrower";
                  return (
                    <tr key={loan._id}>
                      <td><span className="item-name">{loan.itemName}</span><small className="item-category">{loan.category.toLowerCase()}</small></td>
                      <td>{borrowerName}</td>
                      <td>{formatDate(loan.dueOn)}</td>
                      <td><Badge tone={overdue ? "overdue" : loan.status === "RETURNED" ? "returned" : "active"}>{overdue ? "Overdue" : loan.status === "RETURNED" ? "Returned" : "Active"}</Badge></td>
                      <td className="table-actions">
                        {loan.status === "ACTIVE" && <Button variant="secondary" onClick={() => void markReturned(loan)}>Mark returned</Button>}
                        {loan.status === "ACTIVE" && <Button variant="secondary" aria-label={`Edit ${loan.itemName}`} onClick={() => setEditing(loan)}><Pencil size={16} /> Edit</Button>}
                        <Button variant="danger" aria-label={`Delete ${loan.itemName}`} onClick={() => setDeleting(loan)}><Trash2 size={16} /> Delete</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            {meta && <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(nextPage) => setSearchParams({ ...(urlQuery ? { q: urlQuery } : {}), ...(status ? { status } : {}), page: String(nextPage) })} />}
          </>
        )}
      </Card>
      {(adding || editing) && <LoanForm loan={editing ?? undefined} borrowers={borrowers} onClose={closeForm} onSave={saveLoan} />}
      {deleting && <ConfirmDialog title="Delete loan?" message={`Delete the loan for ${deleting.itemName}? This cannot be undone.`} confirmLabel={mutations.remove.isPending ? "Deleting…" : "Delete loan"} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} />}
    </>
  );
}
