import { CalendarCheck, TrendingDown, TrendingUp } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PersonPhoto } from "@/components/shared/person-photo";
import { SectionCard } from "@/components/shared/section-card";
import { cn } from "@/lib/utils";
import { AttendanceChart } from "./attendance-chart";
import { ProgressBar } from "./class-bits";
import { rateTone } from "./class-theme";
import { attendanceRate, sumCounts, type AttendanceDay, type SectionStudentRow } from "./section-types";

const PILL = [
  { key: "present", label: "Present", className: "bg-success/15 text-success" },
  { key: "late", label: "Late", className: "bg-warning/25 text-warning-foreground dark:text-warning" },
  { key: "absent", label: "Absent", className: "bg-destructive/10 text-destructive" },
  { key: "leave", label: "Leave", className: "bg-info/15 text-info" },
] as const;

function StudentList({ title, icon, students, empty }: { title: string; icon: React.ReactNode; students: SectionStudentRow[]; empty: string }) {
  return (
    <SectionCard title={title}>
      <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">{icon}</div>
      {students.length === 0 ? (
        <p className="py-3 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {students.map((s) => {
            const rate = attendanceRate(s) ?? 0;
            const colour = rateTone(rate);
            return (
              <li key={s.enrollmentId} className="flex items-center gap-3 rounded-xl bg-muted/40 p-2">
                <PersonPhoto name={s.fullName} fileId={s.photoFileId} className="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.fullName}</p>
                  <ProgressBar value={rate} fillClass={colour.fill} className="mt-1" />
                </div>
                <div className="text-right text-xs leading-tight">
                  <p className={cn("tabular font-semibold", colour.text)}>{rate}%</p>
                  <p className="text-muted-foreground">{s.absent} absent</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

/** Attendance of the section: today, the last weeks as bars, and the students who need a look. */
export function SectionAttendance({
  today,
  trend,
  students,
  periodLabel,
}: {
  today: string;
  trend: AttendanceDay[];
  students: SectionStudentRow[];
  periodLabel: string;
}) {
  const todayCounts = {
    present: students.filter((s) => s.todayStatus === "present").length,
    late: students.filter((s) => s.todayStatus === "late").length,
    absent: students.filter((s) => s.todayStatus === "absent").length,
    leave: students.filter((s) => s.todayStatus === "leave").length,
  };
  const unmarked = students.filter((s) => !s.todayStatus).length;
  const period = sumCounts(trend);
  const periodRate = attendanceRate(period);

  const ranked = students.filter((s) => attendanceRate(s) !== null);
  const best = [...ranked].sort((a, b) => (attendanceRate(b) ?? 0) - (attendanceRate(a) ?? 0)).slice(0, 5);
  const lowest = [...ranked].sort((a, b) => (attendanceRate(a) ?? 0) - (attendanceRate(b) ?? 0)).slice(0, 5);

  if (students.length === 0) {
    return <EmptyState icon={<CalendarCheck aria-hidden />} title="No students to track" description="Attendance appears once students are placed in this section." />;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PILL.map((p) => (
          <div key={p.key} className={cn("rounded-2xl p-3.5 transition-transform hover:-translate-y-0.5", p.className)}>
            <p className="tabular text-2xl font-semibold">{todayCounts[p.key]}</p>
            <p className="text-xs opacity-80">{p.label} today</p>
          </div>
        ))}
        <div className="rounded-2xl bg-muted p-3.5">
          <p className="tabular text-2xl font-semibold">{unmarked}</p>
          <p className="text-xs text-muted-foreground">Not marked today ({today})</p>
        </div>
      </div>

      <SectionCard title="Daily attendance" description={`${periodLabel}${periodRate === null ? "" : ` · overall ${periodRate}%`}`}>
        <AttendanceChart days={trend} />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <StudentList title="Best attendance" icon={<><TrendingUp /> Highest rate this session</>} students={best} empty="No attendance records yet." />
        <StudentList title="Needs attention" icon={<><TrendingDown /> Lowest rate this session</>} students={lowest} empty="No attendance records yet." />
      </div>
    </div>
  );
}
