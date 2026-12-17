import { Link } from "react-router";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCardSkeleton,
} from "../components/ui";
import { useDashboard } from "../features/loans/useLoans";
import type { Loan } from "../features/loans/loanApi";
import { formatDate } from "../utils/dates";

function borrowerName(loan: Loan) {
  return loan.borrowerId && typeof loan.borrowerId === "object" ? loan.borrowerId.name : "a deleted borrower";
}

export default function DashboardPage() {
  const query = useDashboard();

  return (
    <>
      <PageHeader title="Dashboard" description="A quick view of everything you have lent." />
      {query.isLoading ? (
        <div className="stats-grid" aria-label="Loading dashboard">
          <StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton />
        </div>
      ) : query.isError ? (
        <Card><EmptyState title="Dashboard couldn't load" description="Check your connection and try again." /></Card>
      ) : query.data ? (
        <>
          <section className="stats-grid" aria-label="Loan summary">
            <Card className="stat-card"><span>Active</span><strong>{query.data.active}</strong><Link to="/loans?status=ACTIVE">View active loans</Link></Card>
            <Card className="stat-card"><span>Overdue</span><strong className="stat-overdue">{query.data.overdue}</strong><Link to="/loans?status=OVERDUE">View overdue loans</Link></Card>
            <Card className="stat-card"><span>Returned</span><strong className="stat-returned">{query.data.returned}</strong><Link to="/loans?status=RETURNED">View returned loans</Link></Card>
          </section>
          <Card className="due-soon-card">
            <header className="section-heading"><div><h2>Due in the next 7 days</h2><p>Keep these upcoming returns on your radar.</p></div><Link to="/loans">All loans</Link></header>
            {query.data.dueSoon.length === 0 ? (
              <EmptyState title="Nothing due soon" description="No active loans are due in the coming week." />
            ) : (
              <div className="due-list">
                {query.data.dueSoon.map((loan) => (
                  <div className="due-row" key={loan._id}>
                    <div><strong>{loan.itemName}</strong><span>Borrowed by {borrowerName(loan)}</span></div>
                    <div className="due-meta"><Badge tone="warning">{loan.category}</Badge><time dateTime={loan.dueOn}>{formatDate(loan.dueOn)}</time></div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      ) : <Skeleton />}
    </>
  );
}
