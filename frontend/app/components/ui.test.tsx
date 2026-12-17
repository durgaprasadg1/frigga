import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Badge, Pagination } from "./ui";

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
