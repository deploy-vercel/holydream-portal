import { check, loginCookie, page } from "./_p2-helpers";
import type { LeaveWorld } from "./_leave-fixtures";
import { password } from "./_test-fixtures";

/** Signed-in page checks: each role sees its own leave screen and only that one. Needs the app on :3000. */
export async function leavePagesTest(w: LeaveWorld) {
  const student = await loginCookie(w.student, password);
  const classTeacher = await loginCookie(w.classTeacher, password);
  const otherTeacher = await loginCookie(w.otherTeacher, password);
  check("the throwaway logins work", !!student && !!classTeacher && !!otherTeacher);
  if (!student || !classTeacher || !otherTeacher) return;

  const sPage = await page("/student/leave", student);
  check("a student opens My leave and sees their own request", sPage.status === 200 && sPage.body.includes("Request leave") && sPage.body.includes("Fever and a doctor visit"));
  check("the student page has their summary cards", sPage.body.includes("Leave taken this year"));
  check("a student can still cancel their pending request", sPage.body.includes("Cancel request"));
  check("a student cannot approve their own request (no Approve button)", !sPage.body.includes(">Approve<"));
  check("a student is kept out of the admin leave board", await blocked("/admin/leave", student, "Teachers and students in one place"));
  check("a student is kept out of the class leave board", await blocked("/teacher/class-leave", student, "Leave requests from the students of the sections you are class teacher of"));

  const cPage = await page("/teacher/class-leave", classTeacher);
  check("the class teacher opens Class leave", cPage.status === 200 && cPage.body.includes("Class leave"));
  check("the class teacher sees the student's request with Approve and Reject", cPage.body.includes(w.studentName) && cPage.body.includes("Approve") && cPage.body.includes("Reject"));
  check("the approver cards and the outlook are there", cPage.body.includes("Waiting for a decision") && cPage.body.includes("Who is away"));
  check("insights are shown before deciding", cPage.body.includes("school day") && cPage.body.includes("taken this year"));
  check("a teacher also has their own My leave page", (await page("/teacher/leave", classTeacher)).status === 200);
  check("a class teacher is kept out of the admin leave board", await blocked("/admin/leave", classTeacher, "Teachers and students in one place"));

  const oPage = await page("/teacher/class-leave", otherTeacher);
  check("another teacher opens the board but does NOT see this student's request", oPage.status === 200 && !oPage.body.includes(w.studentName));

  const dash = await page("/teacher", classTeacher);
  check("the class teacher's dashboard says a request is waiting", dash.status === 200 && dash.body.includes("Class leave"));
  check("the student menu has My leave", (await page("/student", student)).body.includes("/student/leave"));

  const sAcct = await page("/account", student);
  check("a student is told the office keeps their photo", sAcct.status === 200 && sAcct.body.includes("kept by the school office"));
  const tAcct = await page("/account", classTeacher);
  check("a teacher can change their own photo", tAcct.status === 200 && (tAcct.body.includes("Add photo") || tAcct.body.includes("Change photo")));
}

/**
 * Pages stream, so a denied user may get HTTP 200 whose body only holds a redirect (meta refresh)
 * and NONE of the protected content. "Blocked" = a real error status, or a redirect without the page's own text.
 * (Same rule as scripts/_p2-http.ts.)
 */
async function blocked(path: string, cookie: string, marker: string): Promise<boolean> {
  const r = await page(path, cookie);
  if (r.status !== 200) return true;
  return /http-equiv="refresh"[^>]*url=\//.test(r.body) && !r.body.includes(marker);
}