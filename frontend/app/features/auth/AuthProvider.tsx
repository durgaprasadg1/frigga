import {
  createContext,
  type ReactNode,
  useContext,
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentUser = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getCurrentUser,
    retry: false,
  });
  const loginMutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (user) => {
      queryClient.setQueryData(["auth", "me"], user);
      notify.success("Welcome back.");
    },
  });
  const registerMutation = useMutation({ mutationFn: registerRequest });
  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.setQueryData(["auth", "me"], null);
      void navigate("/login");
      notify.success("You have logged out.");
    },
  });

  const value: AuthContextValue = {
    user: currentUser.data ?? null,
    isLoading: currentUser.isPending,
    login: async (values) => {
      await loginMutation.mutateAsync(values);
      await navigate("/dashboard");
    },
    register: async (values) => {
      await registerMutation.mutateAsync(values);
      notify.success("Account created. Sign in to continue.");
      await navigate("/login");
    },
    logout: async () => {
      await logoutMutation.mutateAsync();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
