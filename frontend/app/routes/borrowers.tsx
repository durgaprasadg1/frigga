import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Pagination,
  PageHeader,
  Table,
  TableSkeleton,
} from "../components/ui";
import { BorrowerForm, type BorrowerFormValues } from "../features/borrowers/BorrowerForm";
import type { Borrower } from "../features/borrowers/borrowerApi";
import { useBorrowerMutations, useBorrowers } from "../features/borrowers/useBorrowers";
import { useDebounce } from "../hooks/useDebounce";
import { notify } from "../lib/notify";

const blankToNull = (value: string) => (value.trim() === "" ? null : value);
const blankToUndefined = (value: string) => (value.trim() === "" ? undefined : value);

export default function BorrowersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const q = searchParams.get("q") || "";
  const [searchValue, setSearchValue] = useState(q);
  const [editing, setEditing] = useState<Borrower | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Borrower | null>(null);
  const query = useBorrowers(page, q);
  const mutations = useBorrowerMutations();

  const debouncedSearch = useDebounce(searchValue.trim());

  // Push the debounced search into the URL (resetting to page 1) so the table
  // is not re-queried on every keystroke.
  useEffect(() => {
    setSearchParams(
      (previous) => {
        if ((previous.get("q") ?? "") === debouncedSearch) return previous;
        return debouncedSearch ? new URLSearchParams({ q: debouncedSearch, page: "1" }) : new URLSearchParams();
      },
      { replace: true },
    );
  }, [debouncedSearch, setSearchParams]);

  function closeForm() {
    setAdding(false);
    setEditing(null);
  }

  // The API client already shows an error toast; here we only keep the dialog
  // open on failure so the user can correct the form.
  async function saveBorrower(values: BorrowerFormValues) {
    try {
      if (editing) {
        await mutations.update.mutateAsync({
          _id: editing._id,
          name: values.name,
          phone: blankToNull(values.phone),
          email: blankToNull(values.email),
          notes: blankToNull(values.notes),
        });
        notify.success("Borrower updated.");
      } else {
        await mutations.create.mutateAsync({
          name: values.name,
          phone: blankToUndefined(values.phone),
          email: blankToUndefined(values.email),
          notes: blankToUndefined(values.notes),
        });
        notify.success("Borrower added.");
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
      notify.success("Borrower deleted.");
      setDeleting(null);
    } catch {
      setDeleting(null);
    }
  }

  const borrowers = query.data?.items ?? [];
  const meta = query.data?.meta;

  return (
    <>
      <PageHeader
        title="Borrowers"
        description="The people who have borrowed from you."
        action={<Button onClick={() => setAdding(true)}><Plus size={18} /> Add borrower</Button>}
      />
      <Card>
        <div className="list-toolbar">
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <Input id="borrower-search" label="Search borrowers" value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Find by name" />
          </div>
          {meta && <span className="result-count">{meta.total} {meta.total === 1 ? "borrower" : "borrowers"}</span>}
        </div>
        {query.isLoading ? <TableSkeleton /> : query.isError ? (
          <EmptyState title="Borrowers couldn't load" description="Check your connection and try again." action={<Button variant="secondary" onClick={() => void query.refetch()}>Try again</Button>} />
        ) : borrowers.length === 0 ? (
          <EmptyState title={q ? "No matching borrowers" : "No borrowers yet"} description={q ? "Try a different search." : "Add a borrower to keep their lending history together."} action={!q && <Button onClick={() => setAdding(true)}><Plus size={18} /> Add borrower</Button>} />
        ) : (
          <>
            <Table>
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {borrowers.map((borrower) => (
                  <tr key={borrower._id}>
                    <td>{borrower.name}</td><td>{borrower.phone || "—"}</td><td>{borrower.email || "—"}</td>
                    <td className="table-actions">
                      <Button variant="secondary" aria-label={`Edit ${borrower.name}`} onClick={() => setEditing(borrower)}><Pencil size={16} /> Edit</Button>
                      <Button variant="danger" aria-label={`Delete ${borrower.name}`} onClick={() => setDeleting(borrower)}><Trash2 size={16} /> Delete</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {meta && <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(nextPage) => setSearchParams({ ...(q ? { q } : {}), page: String(nextPage) })} />}
          </>
        )}
      </Card>
      {(adding || editing) && <BorrowerForm borrower={editing ?? undefined} onClose={closeForm} onSave={saveBorrower} />}
      {deleting && <ConfirmDialog title="Delete borrower?" message={`Delete ${deleting.name}? This cannot be undone. Borrowers with active loans cannot be deleted.`} confirmLabel={mutations.remove.isPending ? "Deleting…" : "Delete borrower"} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} />}
    </>
  );
}
