import { describe, expect, it } from "vitest";
import type { SchoolCalendar } from "@/features/leave/rules";
import { buildOutlook, summariseBoard, summarisePersonal, type BoardRow } from "@/features/leave/summary";

const FRI_OFF: SchoolCalendar = { weeklyHolidays: [5], closedDates: new Set() };
const today = "2026-12-16";

const row = (over: Partial<BoardRow & { leaveType: string }>): BoardRow & { leaveType: string } => ({
  kind: "student",
  status: "approved",
  fromDate: "2026-12-16",
  toDate: "2026-12-17",
  schoolDays: 2,
  leaveType: "sick",
  ...over,
});

describe("board summaries", () => {
  it("counts pending, who is away today, upcoming and approved days this year", () => {
    const stats = summariseBoard(
      [
        row({}),
        row({ kind: "teacher" }),
        row({ status: "pending" }),
        row({ fromDate: "2026-12-20", toDate: "2026-12-21" }),
        row({ fromDate: "2025-01-01", toDate: "2025-01-02" }),
      ],
      today,
    );
    expect(stats.pending).toBe(1);
    expect(stats.awayToday).toBe(2);
    expect(stats.awayStudents).toBe(1);
    expect(stats.awayTeachers).toBe(1);
    expect(stats.upcoming).toBe(1);
    // Four approved requests start this year (2 days each); the 2025 one does not count.
    expect(stats.approvedDaysThisYear).toBe(6);
  });

  it("falls back to the calendar span when school days were not stored", () => {
    const stats = summariseBoard([row({ schoolDays: null, fromDate: "2026-12-16", toDate: "2026-12-18" })], today);
    expect(stats.approvedDaysThisYear).toBe(3);
  });

  it("builds the outlook with approved and pending kept apart and holidays flagged", () => {
    const out = buildOutlook([row({}), row({ status: "pending", kind: "teacher" })], today, 3, FRI_OFF);
    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({ isToday: true, students: 1, pendingTeachers: 1, closed: false });
    expect(out[2].students).toBe(0);
    // 2026-12-18 is a Friday.
    expect(buildOutlook([], "2026-12-18", 1, FRI_OFF)[0].closed).toBe(true);
  });

  it("summarises one person's own leave", () => {
    const sum = summarisePersonal(
      [row({ leaveType: "sick" }), row({ leaveType: "casual", fromDate: "2026-12-30", toDate: "2026-12-31" }), row({ status: "pending" })],
      today,
    );
    expect(sum.pending).toBe(1);
    expect(sum.awayToday).toBe(true);
    expect(sum.byType).toEqual({ sick: 2, casual: 2 });
    expect(sum.nextLeave).toEqual({ fromDate: "2026-12-16", toDate: "2026-12-17" });
  });
});
