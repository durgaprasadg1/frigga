import { EmptyState, PageHeader } from "../components/ui";

export default function LoansPage() {
  return <><PageHeader title="Loans" description="Keep track of items you have lent." /><EmptyState title="Your loans will appear here" description="Add a loan in the next phase to start your ledger." /></>;
}
