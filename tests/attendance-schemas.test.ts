import { describe, expect, it } from "vitest";
import { createEventSchema, markAttendanceSchema, correctAttendanceSchema } from "@/features/attendance/schemas";

describe("attendance schemas", () => {
  it("accepts valid attendance records", () => {
    const r = markAttendanceSchema.safeParse({
      sectionId: "123e4567-e89b-12d3-a456-426614174000",
      date: "2026-12-01",
      records: [{ enrollmentId: "123e4567-e89b-12d3-a456-426614174001", status: "present" }],
    });
    expect(r.success).toBe(true);
  });

  it("rejects empty records", () => {
    const r = markAttendanceSchema.safeParse({
      sectionId: "123e4567-e89b-12d3-a456-426614174000",
      date: "2026-12-01",
      records: [],
    });
    expect(r.success).toBe(false);
  });

  it("rejects invalid status", () => {
    const r = markAttendanceSchema.safeParse({
      sectionId: "123e4567-e89b-12d3-a456-426614174000",
      date: "2026-12-01",
      records: [{ enrollmentId: "123e4567-e89b-12d3-a456-426614174001", status: "invalid" }],
    });
    expect(r.success).toBe(false);
  });

  it("accepts a valid correction", () => {
    const r = correctAttendanceSchema.safeParse({
      attendanceId: "123e4567-e89b-12d3-a456-426614174000",
      newStatus: "absent",
      reason: "Student was marked present by mistake",
    });
    expect(r.success).toBe(true);
  });

  it("rejects correction with short reason", () => {
    const r = correctAttendanceSchema.safeParse({
      attendanceId: "123e4567-e89b-12d3-a456-426614174000",
      newStatus: "absent",
      reason: "oops",
    });
    expect(r.success).toBe(false);
  });

  it("accepts a valid event", () => {
    const r = createEventSchema.safeParse({
      sessionId: "123e4567-e89b-12d3-a456-426614174000",
      title: "Winter break",
      eventType: "holiday",
      startDate: "2026-12-20",
      endDate: "2026-12-31",
      isSchoolClosed: true,
    });
    expect(r.success).toBe(true);
  });

  it("rejects event where end is before start", () => {
    const r = createEventSchema.safeParse({
      sessionId: "123e4567-e89b-12d3-a456-426614174000",
      title: "Bad event",
      eventType: "event",
      startDate: "2026-12-31",
      endDate: "2026-12-01",
      isSchoolClosed: false,
    });
    expect(r.success).toBe(false);
  });
});
