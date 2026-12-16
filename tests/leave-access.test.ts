import { describe, expect, it } from "vitest";
import { displayStatus, mayDecide, type DecideActor } from "@/features/leave/rules";
import { createLeaveSchema, decideLeaveSchema } from "@/features/leave/schemas";

describe("who may decide", () => {
  const admin: DecideActor = { userId: "admin", teacherId: null, approveAll: true, approveStudents: false };
  const classTeacher: DecideActor = { userId: "ct-user", teacherId: "T1", approveAll: false, approveStudents: true };
  const otherTeacher: DecideActor = { userId: "ot-user", teacherId: "T2", approveAll: false, approveStudents: true };
  const student = { requestedBy: "stu-user", kind: "student" as const, classTeacherId: "T1" };
  const teacherReq = { requestedBy: "ct-user", kind: "teacher" as const, classTeacherId: null };

  it("an Admin decides anything", () => {
    expect(mayDecide(admin, student)).toBe(true);
    expect(mayDecide(admin, teacherReq)).toBe(true);
  });
  it("the class teacher decides their own section's students only", () => {
    expect(mayDecide(classTeacher, student)).toBe(true);
    expect(mayDecide(otherTeacher, student)).toBe(false);
  });
  it("a class teacher can never decide a teacher's request", () => {
    expect(mayDecide(otherTeacher, teacherReq)).toBe(false);
  });
  it("nobody decides their own request, not even an Admin", () => {
    expect(mayDecide(classTeacher, teacherReq)).toBe(false);
    expect(mayDecide(admin, { ...teacherReq, requestedBy: "admin" })).toBe(false);
  });
  it("without the permission a class teacher cannot decide", () => {
    expect(mayDecide({ ...classTeacher, approveStudents: false }, student)).toBe(false);
  });
  it("a section with no class teacher is Admin-only", () => {
    expect(mayDecide(classTeacher, { ...student, classTeacherId: null })).toBe(false);
    expect(mayDecide(admin, { ...student, classTeacherId: null })).toBe(true);
  });
});

describe("status wording and schemas", () => {
  it("tells a withdrawal from a revocation", () => {
    expect(displayStatus("approved", "x", "y")).toBe("approved");
    expect(displayStatus("cancelled", "me", "me")).toBe("cancelled");
    expect(displayStatus("cancelled", "boss", "me")).toBe("revoked");
    expect(displayStatus("cancelled", null, "me")).toBe("cancelled");
  });

  const base = { leaveType: "sick", fromDate: "2026-12-16", toDate: "2026-12-17", reason: "Fever and a doctor visit" };
  it("a request needs a reason and ordered dates", () => {
    expect(createLeaveSchema.safeParse(base).success).toBe(true);
    expect(createLeaveSchema.safeParse({ ...base, reason: "no" }).success).toBe(false);
    expect(createLeaveSchema.safeParse({ ...base, toDate: "2026-12-10" }).success).toBe(false);
  });
  it("a rejection needs a reason, an approval does not", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000";
    expect(decideLeaveSchema.safeParse({ id, decision: "approved" }).success).toBe(true);
    expect(decideLeaveSchema.safeParse({ id, decision: "rejected" }).success).toBe(false);
    expect(decideLeaveSchema.safeParse({ id, decision: "rejected", note: "Exam week" }).success).toBe(true);
  });
});
