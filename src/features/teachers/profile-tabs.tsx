import { CalendarCheck, CalendarOff, Layers, UserRound } from "lucide-react";
import { TabLinks, type TabLinkItem } from "@/components/shared/tab-links";
import { can } from "@/lib/authorize";
import type { CurrentUser } from "@/lib/current-user";
import type { RawSearchParams } from "@/lib/list-params";
import { TeacherTabBody, type TeacherTabKey } from "./profile-tab-body";
import type { getTeacherForView } from "./queries";

type View = NonNullable<Awaited<ReturnType<typeof getTeacherForView>>>;

/**
 * The teacher profile as tabs (Overview, Attendance, Teaching, Leave), shared
 * by Admin and the teacher's own page. getTeacherForView has already limited
 * who gets here, so every tab shows the teacher's own records only. The URL
 * carries the tab, month and year, and only the open tab's data is loaded.
 */
export async function TeacherProfileTabs({
  user,
  view,
  teacherId,
  basePath,
  raw,
  today,
}: {
  user: CurrentUser;
  view: View;
  teacherId: string;
  basePath: string;
  raw: RawSearchParams;
  today: string;
}) {
  const [canAttendance, canLeave] = await Promise.all([
    can(user, "attendance.view"),
    view.isAdmin ? Promise.resolve(true) : can(user, "leave.request"),
  ]);

  const tabs: { key: TeacherTabKey; label: string; icon: React.ReactNode }[] = [{ key: "overview", label: "Overview", icon: <UserRound /> }];
  if (canAttendance) tabs.push({ key: "attendance", label: "Attendance", icon: <CalendarCheck /> });
  tabs.push({ key: "teaching", label: "Teaching", icon: <Layers /> });
  if (canLeave) tabs.push({ key: "leave", label: "Leave", icon: <CalendarOff /> });

  const asked = Array.isArray(raw.tab) ? raw.tab[0] : raw.tab;
  const active: TeacherTabKey = tabs.find((t) => t.key === asked)?.key ?? "overview";
  const tabHref = (key: string) => (key === "overview" ? basePath : `${basePath}?tab=${key}`);
  const items: TabLinkItem[] = tabs.map((t) => ({ key: t.key, label: t.label, icon: t.icon, href: tabHref(t.key) }));

  return (
    <>
      <TabLinks items={items} active={active} label="Teacher profile sections" />
      <TeacherTabBody
        active={active}
        view={view}
        teacherId={teacherId}
        basePath={basePath}
        raw={raw}
        today={today}
        tabHref={tabHref}
        showLeave={canLeave}
        sectionHref={(classId, sectionId) => (view.isAdmin && classId ? `/admin/classes/${classId}/sections/${sectionId}` : null)}
      />
    </>
  );
}
