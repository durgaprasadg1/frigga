import { EmptyState, PageHeader } from "../components/ui";

export default function BorrowersPage() {
  return <><PageHeader title="Borrowers" description="The people who have borrowed from you." /><EmptyState title="No borrowers yet" description="Your borrower list will appear here." /></>;
}
