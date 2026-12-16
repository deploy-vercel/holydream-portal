import { describe, expect, it } from "vitest";
import { attendancePercent, averageAttendance, collectedByMethod, completedTotal } from "@/features/reports/report-math";

const pay = (status: string, methodName: string, amount: string) => ({ status, methodName, amount });

describe("report maths", () => {
  it("counts present and late as in school, and gives null when nothing is recorded", () => {
    expect(attendancePercent({ present: 18, late: 2, total: 25 })).toBe(80);
    expect(attendancePercent({ present: 0, late: 0, total: 0 })).toBeNull();
  });

  it("averages over students who have records, weighted by days", () => {
    expect(averageAttendance([{ present: 10, late: 0, total: 10 }, { present: 5, late: 0, total: 10 }, { present: 0, late: 0, total: 0 }])).toBe(75);
    expect(averageAttendance([{ present: 0, late: 0, total: 0 }])).toBeNull();
  });

  it("leaves voided payments out of every total", () => {
    const rows = [pay("completed", "Cash", "100.10"), pay("completed", "Cash", "0.20"), pay("voided", "Cash", "999.00"), pay("completed", "bKash", "50")];
    expect(completedTotal(rows)).toBe("150.30");
    expect(collectedByMethod(rows)).toEqual([
      { method: "Cash", total: "100.30", count: 2 },
      { method: "bKash", total: "50.00", count: 1 },
    ]);
  });

  it("returns empty and zero for no payments", () => {
    expect(completedTotal([])).toBe("0.00");
    expect(collectedByMethod([])).toEqual([]);
  });
});
