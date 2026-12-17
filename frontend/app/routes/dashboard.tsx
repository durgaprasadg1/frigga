import { Card, PageHeader } from "../components/ui";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="A quick view of everything you have lent." />
      <Card><p>Your lending overview will appear here.</p></Card>
    </>
  );
}
