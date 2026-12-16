import { CalendarCheck, ClipboardList, UserRound, Wallet } from "lucide-react";
import { TabLinks, type TabLinkItem } from "@/components/shared/tab-links";
import { db } from "@/db/client";
import { teacherIdFor } from "@/features/files/access";
import { can } from "@/lib/authorize";
import type { CurrentUser } from "@/lib/current-user";
import type { RawSearchParams } from "@/lib/list-params";
import { StudentTabBody, type TabAccess, type TabKey, type TabRoutes } from "./profile-tab-body";
import { isClassTeacherOf, type ResultScope } from "./profile-queries";
import type { getStudentForView } from "./queries";

type View = NonNullable<Awaited<ReturnType<typeof getStudentForView>>>;

/** Where each role opens report cards and (Admin only) collects fees. */
const ROUTES: Record<View["level"], TabRoutes> = {
  admin: {
    result: (r) => `/admin/results/${r.examClassId}/${r.resultId}`,
    collect: (id) => `/admin/fees/collect?student=${id}`,
  },
  teacher: { result: (r) => `/teacher/results/${r.examClassId}/${r.resultId}`, collect: null },
  student: { result: (r) => `/student/results/${r.examClassId}`, collect: null },
};

/**
 * The student profile as tabs (Overview, Attendance, Results, Fees), one
 * component for Admin, the teacher and the student's own page. The tab list and
 * every query follow what that viewer may see, and only the open tab's data is
 * loaded. The URL carries the tab, month and year, so each view is a link.
 */
export async function StudentProfileTabs({
  user,
  view,
  studentId,
  basePath,
  raw,
  today,
}: {
  user: CurrentUser;
  view: View;
  studentId: string;
  basePath: string;
  raw: RawSearchParams;
  today: string;
}) {
  const level = view.level;
  const [canAttendance, canMarks, canFees, canCollect] = await Promise.all([
    can(user, "attendance.view"),
    can(user, "marks.view"),
    level === "teacher" ? Promise.resolve(false) : can(user, "fees.view"),
    level === "admin" ? can(user, "fees.collect") : Promise.resolve(false),
  ]);

  // A teacher sees marks only for sections they are class teacher of, the same rule the report cards use.
  let classTeacher = false;
  if (level === "teacher" && view.enrollment) {
    const teacherId = await teacherIdFor(db, user.id);
    classTeacher = teacherId ? await isClassTeacherOf(teacherId, view.enrollment.sectionId) : false;
  }
  const access: TabAccess = {
    attendance: canAttendance,
    results: canMarks && (level !== "teacher" || classTeacher),
    fees: canFees,
    collect: canCollect,
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [{ key: "overview", label: "Overview", icon: <UserRound /> }];
  if (access.attendance) tabs.push({ key: "attendance", label: "Attendance", icon: <CalendarCheck /> });
  if (access.results) tabs.push({ key: "results", label: "Results", icon: <ClipboardList /> });
  if (access.fees) tabs.push({ key: "fees", label: "Fees", icon: <Wallet /> });

  const asked = Array.isArray(raw.tab) ? raw.tab[0] : raw.tab;
  const active: TabKey = tabs.find((t) => t.key === asked)?.key ?? "overview";
  const tabHref = (key: string) => (key === "overview" ? basePath : `${basePath}?tab=${key}`);
  const items: TabLinkItem[] = tabs.map((t) => ({ key: t.key, label: t.label, icon: t.icon, href: tabHref(t.key) }));

  const resultScope: ResultScope =
    level === "student"
      ? { publishedOnly: true }
      : level === "teacher"
        ? { publishedOnly: false, enrollmentId: view.enrollment?.id }
        : { publishedOnly: false };

  return (
    <>
      <TabLinks items={items} active={active} label="Student profile sections" />
      <StudentTabBody
        active={active}
        view={view}
        studentId={studentId}
        basePath={basePath}
        raw={raw}
        today={today}
        access={access}
        routes={ROUTES[level]}
        resultScope={resultScope}
        tabHref={tabHref}
      />
    </>
  );
}
