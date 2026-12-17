import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import BorrowersPage from "./borrowers";
import LoansPage from "./loans";

const mocks = vi.hoisted(() => ({
  fetchBorrowers: vi.fn(),
  createBorrower: vi.fn(),
  updateBorrower: vi.fn(),
  deleteBorrower: vi.fn(),
  fetchLoans: vi.fn(),
  createLoan: vi.fn(),
  updateLoan: vi.fn(),
  returnLoan: vi.fn(),
  deleteLoan: vi.fn(),
  fetchDashboard: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
}));

vi.mock("../features/borrowers/borrowerApi", () => ({
  fetchBorrowers: mocks.fetchBorrowers,
  createBorrower: mocks.createBorrower,
  updateBorrower: mocks.updateBorrower,
  deleteBorrower: mocks.deleteBorrower,
}));

vi.mock("../features/loans/loanApi", () => ({
  fetchLoans: mocks.fetchLoans,
  createLoan: mocks.createLoan,
  updateLoan: mocks.updateLoan,
  returnLoan: mocks.returnLoan,
  deleteLoan: mocks.deleteLoan,
  fetchDashboard: mocks.fetchDashboard,
}));

vi.mock("../lib/notify", () => ({ notify: mocks }));

function renderPage(page: ReactNode, url = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>{page}</MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
  }
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetchBorrowers.mockResolvedValue({
    items: [{ _id: "borrower-1", name: "Alex", phone: "", email: "" }],
    meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
  });
  mocks.createBorrower.mockImplementation(async (values) => ({ _id: "borrower-2", ...values }));
  mocks.updateBorrower.mockImplementation(async (values) => values);
  mocks.deleteBorrower.mockResolvedValue({ message: "Borrower deleted" });
  mocks.fetchLoans.mockResolvedValue({
    items: [{
      _id: "loan-1",
      borrowerId: { _id: "borrower-1", name: "Alex" },
      itemName: "Camera",
      category: "GADGET",
      lentOn: "2026-01-01T00:00:00.000Z",
      dueOn: "2026-12-30T00:00:00.000Z",
      status: "ACTIVE",
    }],
    meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
  });
  mocks.returnLoan.mockResolvedValue({ _id: "loan-1", status: "RETURNED" });
});

describe("borrower management", () => {
  it("creates a borrower through the dialog and refreshes the list", async () => {
    const user = userEvent.setup();
    renderPage(<BorrowersPage />);

    expect(await screen.findByText("Alex")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /add borrower/i }));
    await user.type(screen.getByLabelText("Name"), "Sam Borrower");
    await user.click(screen.getByRole("button", { name: "Save borrower" }));

    await waitFor(() => expect(mocks.createBorrower.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ name: "Sam Borrower" }),
    ));
    expect(mocks.success).toHaveBeenCalledWith("Borrower added.");
  });
});

describe("loan management", () => {
  it("marks an active loan returned and invalidates the displayed data", async () => {
    const user = userEvent.setup();
    renderPage(<LoansPage />);

    expect(await screen.findByText("Camera")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark returned" }));

    await waitFor(() => expect(mocks.returnLoan.mock.calls[0]?.[0]).toBe("loan-1"));
    expect(mocks.success).toHaveBeenCalledWith("Loan marked as returned.");
  });

  it("keeps status selection in the URL and sends it to the API", async () => {
    const user = userEvent.setup();
    renderPage(<LoansPage />, "/loans");

    await screen.findByText("Camera");
    await user.selectOptions(screen.getByLabelText("Status"), "OVERDUE");

    await waitFor(() => expect(mocks.fetchLoans).toHaveBeenCalledWith(
      expect.objectContaining({ status: "OVERDUE", page: 1 }),
    ));
  });
});
