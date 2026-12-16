import { CalendarCheck, CalendarOff, GraduationCap, Hourglass, Presentation, TrendingUp } from "lucide-react";
import { MetricCard } from "@/features/dashboard/ui";
import { formatDate } from "@/lib/dates";
import type { BoardStats, PersonalSummary } from "./summary";

/** Headline numbers for an approver: what needs a decision, who is away, what is coming. */
export function ApproverStats({ stats, showStudents, showTeachers }: { stats: BoardStats; showStudents: boolean; showTeachers: boolean }) {
  const awayHint = [showStudents && `${stats.awayStudents} student${stats.awayStudents === 1 ? "" : "s"}`, showTeachers && `${stats.awayTeachers} teacher${stats.awayTeachers === 1 ? "" : "s"}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        index={0}
        label="Waiting for a decision"
        value={stats.pending}
        hint={stats.pending === 0 ? "You are all caught up" : "Needs your answer"}
        icon={<Hourglass />}
        tone={stats.pending > 0 ? "warning" : "success"}
      />
      <MetricCard index={1} label="Away today" value={showStudents && showTeachers ? stats.awayToday : showStudents ? stats.awayStudents : stats.awayTeachers} hint={awayHint} icon={showTeachers && !showStudents ? <Presentation /> : <GraduationCap />} tone="info" />
      <MetricCard index={2} label="Coming up" value={stats.upcoming} hint="Approved, not started yet" icon={<CalendarCheck />} />
      <MetricCard index={3} label="Approved days this year" value={stats.approvedDaysThisYear} hint="School days, all approved leave" icon={<TrendingUp />} tone="success" />
    </div>
  );
}

/** A requester's own numbers: pending, days taken this year, and what is next. */
export function PersonalStats({ summary }: { summary: PersonalSummary }) {
  const byType = Object.entries(summary.byType)
    .map(([type, n]) => `${type[0].toUpperCase()}${type.slice(1)} ${n}`)
    .join(" · ");
  return (
    <div className="mb-5 grid gap-4 sm:grid-cols-3">
      <MetricCard
        index={0}
        label="Waiting for a decision"
        value={summary.pending}
        hint={summary.pending === 0 ? "No open requests" : "You will be told when it is decided"}
        icon={<Hourglass />}
        tone={summary.pending > 0 ? "warning" : "success"}
      />
      <MetricCard index={1} label="Leave taken this year" value={summary.approvedDaysThisYear} hint={byType || "No approved leave yet"} icon={<TrendingUp />} tone="info" />
      <MetricCard
        index={2}
        label={summary.awayToday ? "On leave today" : "Next leave"}
        value={summary.nextLeave ? formatDate(summary.nextLeave.fromDate) : "None"}
        hint={summary.nextLeave ? (summary.nextLeave.toDate === summary.nextLeave.fromDate ? "One day" : `until ${formatDate(summary.nextLeave.toDate)}`) : "Nothing planned"}
        icon={<CalendarOff />}
      />
    </div>
  );
}
