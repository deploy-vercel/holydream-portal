import { Ban, CalendarCheck, CircleCheck, CircleX, GraduationCap, Hourglass, Presentation, Undo, type LucideIcon } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { leaveTypeLabel } from "./rules";

/** Small presentation pieces shared by the leave screens. No state: safe in server and client components. */

const STATUS: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  pending: { label: "Waiting", icon: Hourglass, tone: "bg-warning/25 text-warning-foreground dark:text-warning" },
  approved: { label: "Approved", icon: CircleCheck, tone: "bg-success/15 text-success" },
  rejected: { label: "Rejected", icon: CircleX, tone: "bg-destructive/10 text-destructive" },
  cancelled: { label: "Cancelled", icon: Ban, tone: "bg-muted text-muted-foreground" },
  revoked: { label: "Revoked", icon: Undo, tone: "bg-destructive/10 text-destructive" },
};

export function LeaveStatus({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? STATUS.cancelled;
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap", s.tone, className)}>
      <Icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  );
}

/** Student or teacher chip: tells the two kinds of request apart at a glance. */
export function KindChip({ kind }: { kind: "student" | "teacher" }) {
  const Icon = kind === "student" ? GraduationCap : Presentation;
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-medium",
        kind === "student" ? "bg-info/15 text-info" : "bg-primary/10 text-primary",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {kind === "student" ? "Student" : "Teacher"}
    </span>
  );
}

const TYPE_TONE: Record<string, string> = {
  sick: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  casual: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  unpaid: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  other: "bg-muted text-muted-foreground",
};

export function LeaveTypeChip({ type, kind }: { type: string; kind: "student" | "teacher" }) {
  return <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", TYPE_TONE[type] ?? TYPE_TONE.other)}>{leaveTypeLabel(type, kind)}</span>;
}

/** "Mon 7 Dec to Wed 9 Dec" as two compact lines: the range and how many school days it is. */
export function DateRange({ from, to, schoolDays }: { from: string; to: string; schoolDays: number | null }) {
  return (
    <span className="leading-tight">
      <span className="flex items-center gap-1.5 font-medium">
        <CalendarCheck className="size-3.5 text-muted-foreground" aria-hidden />
        {formatDate(from)}
        {to !== from && <span className="text-muted-foreground"> to {formatDate(to)}</span>}
      </span>
      {schoolDays !== null && (
        <span className="block pl-5 text-[11px] text-muted-foreground">
          {schoolDays} school {schoolDays === 1 ? "day" : "days"}
        </span>
      )}
    </span>
  );
}
