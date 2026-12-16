import { BookOpen, GraduationCap, Layers, UserCheck, Users } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { presentRate, type ClassOverviewTotals } from "./class-types";

/** Row of headline numbers shown above the class grid. */
export function ClassSummary({ totals }: { totals: ClassOverviewTotals }) {
  const rate = presentRate(totals.stats);
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard
        label="Classes"
        value={totals.activeClasses}
        hint={`${totals.totalClasses} in total`}
        icon={<GraduationCap />}
      />
      <StatCard label="Sections" value={totals.sections} hint="This session" icon={<Layers />} tone="info" />
      <StatCard label="Students" value={totals.stats.enrolled} hint={`${totals.stats.male} boys · ${totals.stats.female} girls`} icon={<Users />} tone="success" />
      <StatCard label="Subjects" value={totals.subjects} hint={`${totals.teachers} teachers involved`} icon={<BookOpen />} tone="warning" />
      <StatCard
        label="Present today"
        value={rate === null ? "-" : `${rate}%`}
        hint={rate === null ? "Attendance not marked yet" : `${totals.stats.present + totals.stats.late} of ${totals.stats.present + totals.stats.absent + totals.stats.late + totals.stats.leave} marked`}
        icon={<UserCheck />}
        tone={rate === null ? "default" : rate >= 90 ? "success" : rate >= 75 ? "warning" : "danger"}
      />
    </div>
  );
}
