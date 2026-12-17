import { describe, expect, it } from "vitest";
import { formatDate, isOverdue, toDateInputValue } from "./dates";

describe("date helpers", () => {
  it("round-trips a stored UTC date without shifting the day", () => {
    expect(toDateInputValue("2026-03-19T00:00:00.000Z")).toBe("2026-03-19");
    expect(formatDate("2026-03-19T00:00:00.000Z")).toContain("19");
  });

  it("returns an empty string when there is no date", () => {
    expect(toDateInputValue(undefined)).toBe("");
  });

  it("treats a loan as overdue only after its due day has fully passed", () => {
    const now = new Date("2026-03-19T15:00:00Z");
    expect(isOverdue({ status: "ACTIVE", dueOn: "2026-03-18T00:00:00.000Z" }, now)).toBe(true);
    expect(isOverdue({ status: "ACTIVE", dueOn: "2026-03-19T00:00:00.000Z" }, now)).toBe(false);
    expect(isOverdue({ status: "RETURNED", dueOn: "2026-03-01T00:00:00.000Z" }, now)).toBe(false);
  });
});
