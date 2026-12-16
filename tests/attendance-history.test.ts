import { describe, expect, it } from "vitest";
import {
  attendanceRateOf,
  buildCalendar,
  monthlyTallies,
  parseAttendanceParams,
  rangeFor,
  tallyFromCounts,
  tallyOf,
  type AttendanceRecord,
} from "@/features/attendance/history";

const rec = (date: string, status: string): AttendanceRecord => ({ date, status, remark: null, checkIn: null, checkOut: null });

describe("attendance tallies", () => {
  it("counts each status and the days recorded", () => {
    const t = tallyOf([{ status: "present" }, { status: "present" }, { status: "late" }, { status: "absent" }, { status: "leave" }, { status: "half_day" }]);
    expect(t).toEqual({ present: 2, absent: 1, late: 1, leave: 1, halfDay: 1, marked: 6 });
  });

  it("builds the same tally from grouped counts", () => {
    const t = tallyFromCounts([
      { status: "present", n: 18 },
      { status: "absent", n: 2 },
    ]);
    expect(t).toMatchObject({ present: 18, absent: 2, marked: 20 });
  });

  it("rates in-school days, counts late in full and half days as half", () => {
    expect(attendanceRateOf(tallyOf([]))).toBeNull();
    expect(attendanceRateOf(tallyOf([{ status: "present" }, { status: "late" }, { status: "absent" }, { status: "absent" }]))).toBe(50);
    expect(attendanceRateOf(tallyOf([{ status: "half_day" }, { status: "present" }]))).toBe(75);
  });

  it("buckets a year into twelve months", () => {
    const months = monthlyTallies([rec("2026-03-02", "present"), rec("2026-03-03", "absent"), rec("2026-12-01", "present")], 2026);
    expect(months).toHaveLength(12);
    expect(months[2].tally.marked).toBe(2);
    expect(months[11].tally.present).toBe(1);
    expect(months[0].tally.marked).toBe(0);
  });
});

describe("month calendar", () => {
  it("starts on Monday and pads to whole weeks", () => {
    // 1 Dec 2026 is a Tuesday.
    const weeks = buildCalendar("2026-12", [rec("2026-12-02", "absent")], "2026-12-16");
    expect(weeks[0][0]).toBeNull();
    expect(weeks[0][1]?.day).toBe(1);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    const days = weeks.flat().filter((d) => d !== null);
    expect(days).toHaveLength(31);
    expect(days.find((d) => d.date === "2026-12-02")?.record?.status).toBe("absent");
    expect(days.find((d) => d.date === "2026-12-16")?.isToday).toBe(true);
    expect(days.find((d) => d.date === "2026-12-17")?.isFuture).toBe(true);
  });
});

describe("attendance URL parameters", () => {
  it("defaults to the current month", () => {
    expect(parseAttendanceParams({}, "2026-12-16")).toEqual({ view: "month", month: "2026-12", year: 2026 });
  });

  it("accepts a valid month and year view", () => {
    expect(parseAttendanceParams({ view: "year", year: "2025" }, "2026-12-16")).toMatchObject({ view: "year", year: 2025 });
    expect(parseAttendanceParams({ month: "2026-03" }, "2026-12-16")).toMatchObject({ month: "2026-03", year: 2026 });
  });

  it("falls back on anything hand-edited or invalid", () => {
    expect(parseAttendanceParams({ month: "2026-13", year: "abc", view: "weird" }, "2026-12-16")).toEqual({ view: "month", month: "2026-12", year: 2026 });
    expect(parseAttendanceParams({ month: "1900-01" }, "2026-12-16").month).toBe("2026-12");
  });

  it("gives the inclusive range of each view", () => {
    expect(rangeFor({ view: "month", month: "2026-02", year: 2026 })).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(rangeFor({ view: "year", month: "2026-02", year: 2026 })).toEqual({ from: "2026-01-01", to: "2026-12-31" });
  });
});
