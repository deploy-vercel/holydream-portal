import { eq, inArray } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "../src/db/client";
import { academicSessions, accounts, classes, families, leaveRequests, roles, sections, studentEnrollments, students, teachers, users } from "../src/db/schema";
import { addDays, todayIn } from "../src/lib/dates";
import { password, tag } from "./_test-fixtures";

export interface LeaveWorld {
  student: string;
  classTeacher: string;
  otherTeacher: string;
  studentName: string;
  leaveId: string;
  cleanup: () => Promise<void>;
}

/**
 * A throwaway class in the CURRENT session with: a class teacher, one student with a pending
 * leave request, and a second teacher who teaches nobody here. Everything is removed afterwards.
 */
export async function createLeaveWorld(): Promise<LeaveWorld> {
  const [session] = await db.select().from(academicSessions).where(eq(academicSessions.isCurrent, true));
  if (!session) throw new Error("No current academic session.");
  const roleRows = await db.select().from(roles);
  const role = (key: string) => roleRows.find((r) => r.key === key)!.id;
  const hash = await hashPassword(password);

  const makeUser = async (name: string, username: string, roleKey: string) => {
    const [u] = await db.insert(users).values({ name, username, roleId: role(roleKey), mustChangePassword: false }).returning();
    await db.insert(accounts).values({ userId: u.id, accountId: u.id, providerId: "credential", password: hash });
    return u;
  };
  const makeTeacher = async (name: string, username: string, n: number) => {
    const u = await makeUser(name, username, "teacher");
    const [t] = await db.insert(teachers).values({ userId: u.id, employeeId: `LT-${tag}-${n}`, fullName: name, gender: "female" }).returning();
    return { u, t };
  };

  const ct = await makeTeacher(`Leave Test Class Teacher`, `lt_ct_${tag}`, 1);
  const ot = await makeTeacher(`Leave Test Other Teacher`, `lt_ot_${tag}`, 2);
  const [cls] = await db.insert(classes).values({ name: `LT Class ${tag}`, code: `L${tag}`.slice(0, 8), levelOrder: 900000 + Math.floor(Math.random() * 90000) }).returning();
  const [sec] = await db.insert(sections).values({ sessionId: session.id, classId: cls.id, name: "A", classTeacherId: ct.t.id }).returning();
  const [fam] = await db.insert(families).values({ fatherName: "Test", guardianPhone: "01700000000", emergencyContactPhone: "01700000000" }).returning();
  const su = await makeUser("Leave Test Student", `lt_st_${tag}`, "student");
  const [stu] = await db
    .insert(students)
    .values({ userId: su.id, studentCode: `LT-${tag}`, admissionNo: `LT-${tag}`, fullName: "Leave Test Student", gender: "male", dateOfBirth: "2015-01-01", admissionDate: "2026-01-01", familyId: fam.id })
    .returning();
  const [enr] = await db.insert(studentEnrollments).values({ studentId: stu.id, sessionId: session.id, classId: cls.id, sectionId: sec.id, rollNo: 1, enrolledOn: "2026-01-01" }).returning();

  const today = todayIn();
  const [leave] = await db
    .insert(leaveRequests)
    .values({ studentId: stu.id, enrollmentId: enr.id, requestedBy: su.id, leaveType: "sick", fromDate: addDays(today, 1), toDate: addDays(today, 2), schoolDays: 2, reason: "Fever and a doctor visit" })
    .returning();

  return {
    student: su.username,
    classTeacher: ct.u.username,
    otherTeacher: ot.u.username,
    studentName: "Leave Test Student",
    leaveId: leave.id,
    cleanup: async () => {
      await db.delete(leaveRequests).where(eq(leaveRequests.studentId, stu.id));
      await db.delete(studentEnrollments).where(eq(studentEnrollments.studentId, stu.id));
      await db.delete(students).where(eq(students.id, stu.id));
      await db.delete(sections).where(eq(sections.id, sec.id));
      await db.delete(classes).where(eq(classes.id, cls.id));
      await db.delete(families).where(eq(families.id, fam.id));
      await db.delete(teachers).where(inArray(teachers.id, [ct.t.id, ot.t.id]));
      await db.delete(users).where(inArray(users.id, [su.id, ct.u.id, ot.u.id]));
    },
  };
}
