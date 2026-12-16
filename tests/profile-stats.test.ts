import { describe, expect, it } from "vitest";
import { feeTotals, paidShare } from "@/features/students/fee-totals";
import { daysInYear, summariseLeave } from "@/features/teachers/leave-stats";
import { ageOn, daysInMonth, monthLabel, shiftMonth, tenureLabel } from "@/lib/dates";

describe("fee totals", () => {
  const rows = [
    { netAmount: "1000.00", paidAmount: "1000.00", dueDate: "2026-01-10", status: "paid" },
    { netAmount: "500.50", paidAmount: "100.10", dueDate: "2026-11-10", status: "partial" },
    { netAmount: "300.00", paidAmount: "0", dueDate: "2027-01-10", status: "unpaid" },
    { netAmount: "999.00", paidAmount: "0", dueDate: "2026-01-01", status: "cancelled" },
  ];

  it("sums in whole cents and ignores cancelled items", () => {
    const t = feeTotals(rows, "2026-12-16");
    expect(t.billedCents).toBe(180050);
    expect(t.paidCents).toBe(110010);
    expect(t.dueCents).toBe(70040);
    expect(t.openCount).toBe(2);
  });

  it("flags only unpaid balances past their due date as overdue", () => {
    const t = feeTotals(rows, "2026-12-16");
    expect(t.overdueCount).toBe(1);
    expect(t.overdueCents).toBe(40040);
  });

  it("reports the paid share, or null when nothing was billed", () => {
    expect(paidShare(feeTotals(rows, "2026-12-16"))).toBe(61);
    expect(paidShare(feeTotals([], "2026-12-16"))).toBeNull();
  });
});

describe("teacher leave", () => {
  it("counts only the days of a leave that fall inside the year", () => {
    expect(daysInYear({ fromDate: "2026-12-30", toDate: "2027-01-02" }, 2026)).toBe(2);
    expect(daysInYear({ fromDate: "2026-12-30", toDate: "2027-01-02" }, 2027)).toBe(2);
    expect(daysInYear({ fromDate: "2025-05-01", toDate: "2025-05-03" }, 2026)).toBe(0);
  });

  it("totals approved days by type and counts pending requests", () => {
    const s = summariseLeave(
      [
        { leaveType: "casual", fromDate: "2026-03-01", toDate: "2026-03-03", status: "approved" },
        { leaveType: "sick", fromDate: "2026-04-10", toDate: "2026-04-10", status: "approved" },
        { leaveType: "casual", fromDate: "2026-05-01", toDate: "2026-05-02", status: "pending" },
        { leaveType: "casual", fromDate: "2026-06-01", toDate: "2026-06-05", status: "rejected" },
      ],
      2026,
    );
    expect(s).toEqual({ pending: 1, daysByType: { casual: 3, sick: 1 }, totalApprovedDays: 4 });
  });
});

describe("profile date helpers", () => {
  it("computes age on a date", () => {
    expect(ageOn("2015-12-17", "2026-12-16")).toBe(10);
    expect(ageOn("2015-12-16", "2026-12-16")).toBe(11);
  });

  it("describes length of service", () => {
    expect(tenureLabel("2023-10-01", "2026-12-16")).toBe("3 yr 2 mo");
    expect(tenureLabel("2026-12-01", "2026-12-16")).toBe("< 1 mo");
    expect(tenureLabel("2026-05-20", "2026-12-16")).toBe("6 mo");
    expect(tenureLabel(null, "2026-12-16")).toBe("-");
    expect(tenureLabel("2027-01-01", "2026-12-16")).toBe("-");
  });

  it("shifts and labels months across year ends", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(monthLabel("2026-12")).toBe("December 2026");
    expect(daysInMonth("2028-02")).toBe(29);
  });
});
