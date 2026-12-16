import { AlertTriangle, CalendarX2, MapPinOff, Users } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { formatNumber } from "@/lib/format";
import type { StudentListStats } from "./list-insights";

/**
 * Headline numbers above the student list. The overdue card is Admin-only
 * (null hides it). `lowAttendance` counts students on the page being shown
 * whose attendance this month is under 75%.
 */
export function StudentListStatsCards({ stats, lowAttendance }: { stats: StudentListStats; lowAttendance: number | null }) {
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Active students" value={formatNumber(stats.active)} hint={`${formatNumber(stats.boys)} boys · ${formatNumber(stats.girls)} girls`} icon={<Users />} />
      <StatCard
        label="Not placed"
        value={formatNumber(stats.unplaced)}
        hint={stats.unplaced === 0 ? "Everyone has a section" : "No section this session"}
        icon={<MapPinOff />}
        tone={stats.unplaced > 0 ? "warning" : "success"}
      />
      {stats.overdueStudents !== null && (
        <StatCard
          label="With overdue fees"
          value={formatNumber(stats.overdueStudents)}
          hint={stats.overdueStudents === 0 ? "Nobody is late" : "Students to follow up"}
          icon={<AlertTriangle />}
          tone={stats.overdueStudents > 0 ? "danger" : "success"}
        />
      )}
      {lowAttendance !== null && (
        <StatCard
          label="Low attendance"
          value={formatNumber(lowAttendance)}
          hint={lowAttendance === 0 ? "None below 75% on this page" : "Below 75% this month, on this page"}
          icon={<CalendarX2 />}
          tone={lowAttendance > 0 ? "warning" : "success"}
        />
      )}
    </div>
  );
}
