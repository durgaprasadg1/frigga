import { Navigate, Outlet } from "react-router";
import { useAuth } from "../features/auth/AuthProvider";
import { AppLayout } from "../components/layout/AppLayout";
import { FormSkeleton } from "../components/ui";

export default function AuthenticatedLayout() {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return <main className="main-content"><FormSkeleton /></main>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout user={user} onLogout={() => void logout()} />;
}

export function AuthenticatedOutlet() {
  return <Outlet />;
}

export function GuestLayout() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return <main className="auth-page"><FormSkeleton /></main>;
  }
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
