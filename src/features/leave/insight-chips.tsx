import { AlertTriangle, BookOpen, CalendarClock, TrendingUp, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LeaveInsight } from "./types";

function Chip({ icon, children, tone = "neutral" }: { icon: React.ReactNode; children: React.ReactNode; tone?: "neutral" | "warn" | "good" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium [&_svg]:size-3",
        tone === "warn" && "bg-warning/25 text-warning-foreground dark:text-warning",
        tone === "good" && "bg-success/15 text-success",
        tone === "neutral" && "bg-muted text-muted-foreground",
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/**
 * What an approver wants to know before deciding, as chips. Every figure was read
 * from the database on the server: attendance record, who else is away, and for
 * teachers how many lessons will need cover.
 */
export function InsightChips({ insight, kind }: { insight: LeaveInsight; kind: "student" | "teacher" }) {
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  return (
    <div className="flex flex-wrap gap-1.5">
      <Chip icon={<CalendarClock aria-hidden />}>{plural(insight.schoolDays, "school day")}</Chip>
      <Chip icon={<TrendingUp aria-hidden />} tone={insight.daysTakenThisYear > 10 ? "warn" : "neutral"}>
        {insight.daysTakenThisYear === 0 ? "No leave taken this year" : `${plural(insight.daysTakenThisYear, "day")} taken this year`}
      </Chip>
      {insight.othersAway > 0 && (
        <Chip icon={<Users aria-hidden />} tone="warn">
          {plural(insight.othersAway, kind === "student" ? "classmate" : "colleague")} also away
        </Chip>
      )}
      {kind === "student" && insight.attendancePercent !== null && (
        <Chip icon={<TrendingUp aria-hidden />} tone={insight.attendancePercent >= 90 ? "good" : insight.attendancePercent < 75 ? "warn" : "neutral"}>
          {insight.attendancePercent}% attendance
        </Chip>
      )}
      {insight.presentConflicts > 0 && (
        <Chip icon={<AlertTriangle aria-hidden />} tone="warn">
          {plural(insight.presentConflicts, "day")} already marked present (kept)
        </Chip>
      )}
      {kind === "teacher" && insight.lessonsAffected !== null && insight.lessonsAffected > 0 && (
        <Chip icon={<BookOpen aria-hidden />} tone="warn">
          {plural(insight.lessonsAffected, "lesson")} need cover
        </Chip>
      )}
    </div>
  );
}
