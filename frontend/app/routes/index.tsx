import { Navigate } from "react-router";
import { useAuth } from "../features/auth/AuthProvider";
import { FormSkeleton } from "../components/ui";

export default function IndexPage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <main className="auth-page"><FormSkeleton /></main>;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}
