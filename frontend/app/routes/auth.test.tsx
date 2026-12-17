import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../features/auth/AuthProvider";
import AuthenticatedLayout from "./authenticated";
import LoginPage from "./login";

const authApiMocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
  registerRequest: vi.fn(),
  updateNameRequest: vi.fn(),
  changePasswordRequest: vi.fn(),
}));

vi.mock("../features/auth/authApi", () => authApiMocks);

function renderWithAuth(ui: ReactNode, initialPath = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApiMocks.getCurrentUser.mockRejectedValue({
      isAxiosError: true,
      response: { status: 401 },
      config: { url: "/auth/me" },
    });
  });

  it("shows inline validation messages for invalid credentials", async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />);

    await user.click(await screen.findByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(authApiMocks.loginRequest).not.toHaveBeenCalled();
  });
});

describe("AuthenticatedLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApiMocks.getCurrentUser.mockRejectedValue({
      isAxiosError: true,
      response: { status: 401 },
      config: { url: "/auth/me" },
    });
  });

  it("redirects an unauthenticated visitor to login", async () => {
    renderWithAuth(
      <Routes>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/private" element={<p>Private content</p>} />
        </Route>
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>,
      "/private",
    );

    await waitFor(() => expect(screen.getByText("Login page")).toBeInTheDocument());
    expect(screen.queryByText("Private content")).not.toBeInTheDocument();
  });
});
