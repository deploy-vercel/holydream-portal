import { describe, expect, it } from "vitest";
import {
  attendanceAction,
  checkLeaveWindow,
  expandClosedDates,
  rangesOverlap,
  schoolDaysBetween,
  type SchoolCalendar,
} from "@/features/leave/rules";

// 2026-12-07 is a Monday. Friday (5) is the weekly holiday, like the school default.
const FRI_OFF: SchoolCalendar = { weeklyHolidays: [5], closedDates: new Set() };

describe("school days", () => {
  it("skips the weekly holiday", () => {
    // Mon 7 - Sun 13 Dec: Friday the 11th is out, so six school days.
    const days = schoolDaysBetween("2026-12-07", "2026-12-13", FRI_OFF);
    expect(days).toHaveLength(6);
    expect(days).not.toContain("2026-12-11");
  });

  it("skips closure dates from the academic calendar", () => {
    const cal: SchoolCalendar = { weeklyHolidays: [5], closedDates: new Set(["2026-12-08", "2026-12-09"]) };
    expect(schoolDaysBetween("2026-12-07", "2026-12-10", cal)).toEqual(["2026-12-07", "2026-12-10"]);
  });

  it("returns nothing for a reversed range, and counts a single day", () => {
    expect(schoolDaysBetween("2026-12-10", "2026-12-07", FRI_OFF)).toEqual([]);
    expect(schoolDaysBetween("2026-12-07", "2026-12-07", FRI_OFF)).toEqual(["2026-12-07"]);
  });

  it("a range that is only holidays has no school days", () => {
    expect(schoolDaysBetween("2026-12-11", "2026-12-11", FRI_OFF)).toEqual([]);
  });

  it("clips closure events to the requested window", () => {
    const set = expandClosedDates([{ startDate: "2026-12-01", endDate: "2026-12-31" }], "2026-12-08", "2026-12-09");
    expect([...set].sort()).toEqual(["2026-12-08", "2026-12-09"]);
  });
});

describe("request window", () => {
  const today = "2026-12-16";
  it("accepts a normal request, today and a short back-dated sick day", () => {
    expect(checkLeaveWindow("2026-12-16", "2026-12-18", today)).toBeNull();
    expect(checkLeaveWindow("2026-12-14", "2026-12-15", today)).toBeNull();
  });
  it("rejects dates that are too old, too far ahead or too long", () => {
    expect(checkLeaveWindow("2026-10-01", "2026-10-02", today)).toMatch(/in the past/);
    expect(checkLeaveWindow("2027-09-01", "2027-09-02", today)).toMatch(/ahead/);
    expect(checkLeaveWindow("2026-12-16", "2027-04-01", today)).toMatch(/at most 90 days/);
  });
  it("rejects a reversed range", () => {
    expect(checkLeaveWindow("2026-12-20", "2026-12-18", today)).toMatch(/cannot be before/);
  });
  it("detects overlapping ranges, including touching ends", () => {
    expect(rangesOverlap("2026-12-01", "2026-12-05", "2026-12-05", "2026-12-09")).toBe(true);
    expect(rangesOverlap("2026-12-01", "2026-12-04", "2026-12-05", "2026-12-09")).toBe(false);
  });
});

describe("what approved leave does to attendance", () => {
  it("creates a missing day, converts absent, and never overwrites someone who came in", () => {
    expect(attendanceAction(null)).toBe("insert");
    expect(attendanceAction("absent")).toBe("convert");
    expect(attendanceAction("present")).toBe("skip");
    expect(attendanceAction("late")).toBe("skip");
    expect(attendanceAction("half_day")).toBe("skip");
    expect(attendanceAction("leave")).toBe("skip");
  });
});
