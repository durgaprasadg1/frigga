import { Link } from "react-router";
import { Button, Card } from "../components/ui";

export default function NotFoundPage() {
  return (
    <main className="not-found-page">
      <Card>
        <p className="eyebrow">404 · Page not found</p>
        <h1>We couldn't find that page.</h1>
        <p>It may have moved, or the address may be mistyped.</p>
        <Link to="/"><Button>Back to Lendbook</Button></Link>
      </Card>
    </main>
  );
}
