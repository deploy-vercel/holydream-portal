import { CalendarCheck, ClipboardList, GraduationCap, Users } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { formatNumber } from "@/lib/format";
import type { TeacherListStats } from "./list-insights";

/** Headline numbers above the teacher list. */
export function TeacherListStatsCards({ stats }: { stats: TeacherListStats }) {
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Active teachers"
        value={formatNumber(stats.active)}
        hint={stats.onLeave > 0 ? `${formatNumber(stats.onLeave)} on leave` : `${formatNumber(stats.classTeachers)} are class teachers`}
        icon={<Users />}
      />
      <StatCard
        label="Present today"
        value={formatNumber(stats.presentToday)}
        hint={`of ${formatNumber(stats.active)} active`}
        icon={<CalendarCheck />}
        tone="success"
      />
      <StatCard
        label="Attendance not marked"
        value={formatNumber(stats.unmarkedToday)}
        hint={stats.unmarkedToday === 0 ? "Everyone is marked today" : "Active teachers with no mark today"}
        icon={<ClipboardList />}
        tone={stats.unmarkedToday > 0 ? "warning" : "success"}
        href={stats.unmarkedToday > 0 ? "/admin/teacher-attendance" : undefined}
      />
      <StatCard label="Class teachers" value={formatNumber(stats.classTeachers)} hint="With a section this session" icon={<GraduationCap />} tone="info" />
    </div>
  );
}
