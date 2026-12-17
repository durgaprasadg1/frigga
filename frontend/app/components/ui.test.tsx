import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Badge, Button, Modal, Pagination } from "./ui";

describe("Pagination", () => {
  it("renders current page and emits next-page changes", () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />);

    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  });
});

describe("Badge", () => {
  it("maps statuses to their semantic palette classes", () => {
    render(<><Badge tone="active">Active</Badge><Badge tone="overdue">Overdue</Badge></>);

    expect(screen.getByText("Active")).toHaveClass("badge-active");
    expect(screen.getByText("Overdue")).toHaveClass("badge-overdue");
  });
});

describe("Modal", () => {
  it("opens once and does not reopen when the parent re-renders with a new onClose", () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });

    const { rerender } = render(<Modal title="One" onClose={() => {}}><p>Body</p></Modal>);
    rerender(<Modal title="One" onClose={() => {}}><p>Body</p></Modal>);

    expect(showModal).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});

describe("Button", () => {
  it("does not submit a surrounding form unless type=submit is set", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(<form onSubmit={onSubmit}><Button>Plain</Button><Button type="submit">Send</Button></form>);

    fireEvent.click(screen.getByRole("button", { name: "Plain" }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
