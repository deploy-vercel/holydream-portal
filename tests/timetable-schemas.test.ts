import { describe, expect, it } from "vitest";
import { createEntrySchema, createPeriodSchema, visibleDays } from "@/features/timetable/schemas";
import { gridPeriods, subjectAccent } from "@/features/timetable/types";

const ID = "123e4567-e89b-12d3-a456-426614174000";
const period = { name: "Period 1", kind: "lesson", startTime: "09:00", endTime: "09:40", isActive: true };

describe("timetable schemas", () => {
  it("accepts a valid period", () => {
    expect(createPeriodSchema.safeParse(period).success).toBe(true);
  });

  it("rejects a period that ends before or when it starts", () => {
    expect(createPeriodSchema.safeParse({ ...period, endTime: "09:00" }).success).toBe(false);
    expect(createPeriodSchema.safeParse({ ...period, endTime: "08:30" }).success).toBe(false);
  });

  it("rejects malformed or impossible times", () => {
    expect(createPeriodSchema.safeParse({ ...period, startTime: "9:00" }).success).toBe(false);
    expect(createPeriodSchema.safeParse({ ...period, endTime: "25:00" }).success).toBe(false);
  });

  it("does not take a session from the browser for a lesson", () => {
    const entry = { sectionId: ID, dayOfWeek: 1, periodId: ID, subjectId: ID, teacherId: ID };
    const parsed = createEntrySchema.safeParse({ ...entry, sessionId: ID });
    expect(parsed.success).toBe(true);
    expect(parsed.success && "sessionId" in parsed.data).toBe(false);
  });

  it("rejects a lesson on day 0 or 8", () => {
    const entry = { sectionId: ID, periodId: ID, subjectId: ID, teacherId: ID };
    expect(createEntrySchema.safeParse({ ...entry, dayOfWeek: 0 }).success).toBe(false);
    expect(createEntrySchema.safeParse({ ...entry, dayOfWeek: 8 }).success).toBe(false);
  });
});

describe("timetable days and periods", () => {
  it("hides the weekly holiday, but keeps one that already has a lesson", () => {
    expect(visibleDays([5]).map((d) => d.value)).toEqual([1, 2, 3, 4, 6, 7]);
    expect(visibleDays([5], [5]).map((d) => d.value)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("shows active periods and any inactive period that still carries a lesson", () => {
    const ps = [
      { id: "a", name: "A", kind: "lesson", startTime: "09:00", endTime: "09:40", isActive: true },
      { id: "b", name: "B", kind: "lesson", startTime: "09:40", endTime: "10:20", isActive: false },
      { id: "c", name: "C", kind: "lesson", startTime: "10:20", endTime: "11:00", isActive: false },
    ];
    expect(gridPeriods(ps, [{ periodId: "b" }]).map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("gives the same subject the same accent every time", () => {
    expect(subjectAccent("math")).toBe(subjectAccent("math"));
    expect(subjectAccent("math")).toContain("border-");
  });
});
