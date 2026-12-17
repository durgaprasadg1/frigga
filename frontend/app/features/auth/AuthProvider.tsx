import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { notify } from "../../lib/notify";
import {
  getCurrentUser,
  loginRequest,
  logoutRequest,
  registerRequest,
  type User,
} from "./authApi";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  login: (values: { email: string; password: string }) => Promise<void>;
  register: (values: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const ME_KEY = ["auth", "me"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentUser = useQuery({
    queryKey: ME_KEY,
    queryFn: getCurrentUser,
    retry: false,
  });
  const { mutateAsync: loginAsync } = useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => {
      queryClient.setQueryData(ME_KEY, user);
      notify.success("Welcome back.");
    },
  });
  const { mutateAsync: registerAsync } = useMutation({ mutationFn: registerRequest });
  const { mutateAsync: logoutAsync } = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      // Drop every cached response so the next person on this browser never
      // sees the previous user's borrowers or loans.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "auth" });
      queryClient.setQueryData(ME_KEY, null);
    },
  });

  const user = currentUser.data ?? null;
  const isLoading = currentUser.isPending;

  const login = useCallback<AuthContextValue["login"]>(
    async (values) => {
      // Errors are already reported by the API client; just stay on the page.
      if (!(await attempt(() => loginAsync(values)))) return;
      await navigate("/dashboard");
    },
    [loginAsync, navigate],
  );

  const register = useCallback<AuthContextValue["register"]>(
    async (values) => {
      if (!(await attempt(() => registerAsync(values)))) return;
      notify.success("Account created. Sign in to continue.");
      await navigate("/login");
    },
    [registerAsync, navigate],
  );

  const logout = useCallback<AuthContextValue["logout"]>(async () => {
    if (!(await attempt(() => logoutAsync()))) return;
    notify.success("You have logged out.");
    await navigate("/login");
  }, [logoutAsync, navigate]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Runs an async action and reports success instead of throwing. */
async function attempt(action: () => Promise<unknown>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch {
    return false;
  }
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
