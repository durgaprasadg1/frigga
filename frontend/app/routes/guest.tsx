import { Navigate, Outlet } from "react-router";
import { useAuth } from "../features/auth/AuthProvider";
import { FormSkeleton } from "../components/ui";

export default function GuestLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <main className="auth-page"><FormSkeleton /></main>;
  }
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
