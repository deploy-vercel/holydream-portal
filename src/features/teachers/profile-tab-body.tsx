import { CalendarCheck, CalendarOff, Layers } from "lucide-react";
import { AttendanceHistory } from "@/features/attendance/attendance-history";
import { rateTone } from "@/features/attendance/attendance-parts";
import { attendanceRateOf, parseAttendanceParams, rangeFor, tallyOf } from "@/features/attendance/history";
import { teacherAttendanceRecords } from "@/features/attendance/history-queries";
import { MetricCard, Ring } from "@/features/dashboard/ui";
import { monthLabel } from "@/lib/dates";
import type { RawSearchParams } from "@/lib/list-params";
import { summariseLeave } from "./leave-stats";
import { ProfileLeave } from "./profile-leave";
import { teacherLeaveHistory, teachingSections } from "./profile-queries";
import { ProfileTeaching } from "./profile-teaching";
import { TeacherProfileView } from "./profile-view";
import type { getTeacherForView } from "./queries";

type View = NonNullable<Awaited<ReturnType<typeof getTeacherForView>>>;

export type TeacherTabKey = "overview" | "attendance" | "teaching" | "leave";

/** Loads only what the open tab shows. Which tabs exist was decided by the caller. */
export async function TeacherTabBody({
  active,
  view,
  teacherId,
  basePath,
  raw,
  today,
  tabHref,
  sectionHref,
  showLeave,
}: {
  active: TeacherTabKey;
  view: View;
  teacherId: string;
  basePath: string;
  raw: RawSearchParams;
  today: string;
  tabHref: (key: string) => string;
  sectionHref: (classId: string, sectionId: string) => string | null;
  showLeave: boolean;
}) {
  const year = Number(today.slice(0, 4));
  const own = !view.isAdmin;

  if (active === "attendance") {
    const params = parseAttendanceParams(raw, today);
    const { from, to } = rangeFor(params);
    const records = await teacherAttendanceRecords(teacherId, from, to);
    return (
      <AttendanceHistory
        kind="teacher"
        basePath={`${basePath}?tab=attendance`}
        params={params}
        records={records}
        today={today}
        noun={own ? "you" : (view.teacher.fullName ?? "this teacher")}
      />
    );
  }

  if (active === "teaching") {
    const { session, rows } = await teachingSections(teacherId);
    const byId = new Map(rows.map((r) => [r.sectionId, r.classId]));
    return (
      <ProfileTeaching
        sessionName={session?.name ?? null}
        rows={rows}
        sectionHref={(sectionId) => sectionHref(byId.get(sectionId) ?? "", sectionId)}
      />
    );
  }

  if (active === "leave") {
    return <ProfileLeave rows={await teacherLeaveHistory(teacherId)} year={year} />;
  }

  const month = today.slice(0, 7);
  const [records, teaching, leave] = await Promise.all([
    teacherAttendanceRecords(teacherId, `${month}-01`, today),
    teachingSections(teacherId),
    showLeave ? teacherLeaveHistory(teacherId) : Promise.resolve(null),
  ]);
  const tally = tallyOf(records);
  const rate = attendanceRateOf(tally);
  const students = teaching.rows.reduce((n, r) => n + r.students, 0);
  const pending = leave ? summariseLeave(leave, year).pending : 0;

  return (
    <>
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <MetricCard
          label={`Attendance · ${monthLabel(month)}`}
          value={rate === null ? "-" : `${rate}%`}
          hint={rate === null ? "Nothing recorded this month" : `${tally.present + tally.late} present · ${tally.absent} absent · ${tally.leave} on leave`}
          icon={<CalendarCheck />}
          tone={rateTone(rate)}
          href={tabHref("attendance")}
          footer={<Ring value={rate} size={56} stroke={6} tone={rateTone(rate)} label="Attendance rate" />}
        />
        <MetricCard
          label="Teaching"
          value={`${teaching.rows.length} ${teaching.rows.length === 1 ? "section" : "sections"}`}
          hint={`${students} students this session`}
          icon={<Layers />}
          href={tabHref("teaching")}
          index={1}
        />
        {leave && (
          <MetricCard
            label="Leave"
            value={pending}
            hint={pending === 0 ? "No pending requests" : "Waiting for a decision"}
            icon={<CalendarOff />}
            tone={pending > 0 ? "warning" : "success"}
            href={tabHref("leave")}
            index={2}
          />
        )}
      </div>
      <TeacherProfileView view={view} />
    </>
  );
}
