"use client";

import {
  CalendarOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Hourglass,
  Loader2,
  Save,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, formatDate, isoWeekday, weekdayName } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * Shared building blocks for the attendance screens (student marking, staff
 * marking and the admin overview) so all three look and behave the same.
 */

export type StatusKey = "present" | "absent" | "late" | "leave" | "half_day";

interface StatusMeta {
  label: string;
  icon: LucideIcon;
  /** Solid fill for the selected segment. */
  solid: string;
  /** Soft tint for pills and chips. */
  soft: string;
  /** Plain fill for bars and markers. */
  bar: string;
}

export const STATUS_META: Record<StatusKey, StatusMeta> = {
  present: {
    label: "Present",
    icon: Check,
    solid: "bg-success text-success-foreground shadow-sm",
    soft: "bg-success/15 text-success ring-success/25",
    bar: "bg-success",
  },
  absent: {
    label: "Absent",
    icon: X,
    solid: "bg-destructive text-white shadow-sm",
    soft: "bg-destructive/10 text-destructive ring-destructive/20",
    bar: "bg-destructive",
  },
  late: {
    label: "Late",
    icon: Clock,
    solid: "bg-warning text-warning-foreground shadow-sm",
    soft: "bg-warning/20 text-warning-foreground ring-warning/30 dark:text-warning",
    bar: "bg-warning",
  },
  leave: {
    label: "Leave",
    icon: CalendarOff,
    solid: "bg-info text-info-foreground shadow-sm",
    soft: "bg-info/15 text-info ring-info/25",
    bar: "bg-info",
  },
  half_day: {
    label: "Half day",
    icon: Hourglass,
    solid: "bg-primary text-primary-foreground shadow-sm",
    soft: "bg-primary/10 text-primary ring-primary/20",
    bar: "bg-primary",
  },
};

export function StatusPill({ status, className }: { status: StatusKey; className?: string }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1", meta.soft, className)}>
      <Icon className="size-3" aria-hidden />
      {meta.label}
    </span>
  );
}

/** One-tap status picker. Only the selected option shows its label on small screens. */
export function StatusSegmented({
  value,
  options,
  onChange,
  disabled,
  label,
}: {
  value: StatusKey | null;
  options: readonly StatusKey[];
  onChange: (next: StatusKey) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex items-center gap-0.5 rounded-xl bg-muted/70 p-0.5 ring-1 ring-border/60">
      {options.map((option) => {
        const meta = STATUS_META[option];
        const Icon = meta.icon;
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={meta.label}
            title={meta.label}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={cn(
              "inline-flex h-8 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
              active ? meta.solid : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            <span className={active ? "inline" : "hidden xl:inline"}>{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const text = ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  return (
    <span
      aria-hidden
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ring-1 ring-primary/15", className)}
    >
      {text || "?"}
    </span>
  );
}

/** Circular progress with the percentage in the middle. */
export function AttendanceRing({ percent, caption }: { percent: number; caption: string }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, percent));
  const tone = pct >= 90 ? "text-success" : pct >= 75 ? "text-warning" : "text-destructive";
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" role="img" aria-label={`${Math.round(pct)} percent ${caption}`}>
        <circle cx="40" cy="40" r={radius} fill="none" strokeWidth="8" className="stroke-muted" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
          className={cn("stroke-current transition-all duration-700", tone)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular text-xl font-semibold leading-none">{Math.round(pct)}%</span>
        <span className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{caption}</span>
      </div>
    </div>
  );
}

/** Ring, live counts that double as filters, and room for bulk actions. */
export function SummaryPanel({
  total,
  percent,
  ringCaption,
  counts,
  statuses,
  filter,
  onFilter,
  actions,
}: {
  total: number;
  percent: number;
  ringCaption: string;
  counts: Partial<Record<StatusKey, number>>;
  statuses: readonly StatusKey[];
  filter: StatusKey | "all";
  onFilter: (next: StatusKey | "all") => void;
  actions?: React.ReactNode;
}) {
  return (
    <div className="panel-shadow flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
      <AttendanceRing percent={percent} caption={ringCaption} />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          <button
            type="button"
            aria-pressed={filter === "all"}
            onClick={() => onFilter("all")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition-all",
              filter === "all" ? "bg-foreground text-background ring-foreground" : "bg-muted/60 text-muted-foreground ring-border hover:text-foreground",
            )}
          >
            All <span className="tabular">{total}</span>
          </button>
          {statuses.map((status) => {
            const meta = STATUS_META[status];
            const Icon = meta.icon;
            const active = filter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => onFilter(active ? "all" : status)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition-all",
                  active ? cn(meta.solid, "ring-transparent") : cn(meta.soft, "hover:brightness-95"),
                )}
              >
                <Icon className="size-3" aria-hidden />
                {meta.label} <span className="tabular">{counts[status] ?? 0}</span>
              </button>
            );
          })}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Previous / next day, a date picker and a jump back to today. */
export function DateStepper({
  date,
  today,
  onChange,
  disabled,
  allowFuture = false,
}: {
  date: string;
  today: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  allowFuture?: boolean;
}) {
  const isToday = date === today;
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex items-center gap-1 rounded-xl border bg-card p-1">
        <Button type="button" variant="ghost" size="icon" aria-label="Previous day" disabled={disabled || !valid} onClick={() => onChange(addDays(date, -1))}>
          <ChevronLeft />
        </Button>
        <Input
          type="date"
          aria-label="Attendance date"
          value={date}
          max={allowFuture ? undefined : today}
          disabled={disabled}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="h-8 w-40 border-0 bg-transparent text-center shadow-none dark:bg-transparent"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next day"
          disabled={disabled || !valid || (!allowFuture && date >= today)}
          onClick={() => onChange(addDays(date, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      {valid && (
        <div className="text-sm">
          <p className="font-medium">{weekdayName(isoWeekday(date))}</p>
          <p className="text-xs text-muted-foreground">{formatDate(date)}</p>
        </div>
      )}
      {isToday ? (
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/20">Today</span>
      ) : (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onChange(today)}>
          Jump to today
        </Button>
      )}
    </div>
  );
}

/** Sticky bar that keeps the save action in reach while scrolling a long list. */
export function SaveBar({
  dirty,
  pending,
  onSave,
  summary,
  blockedReason,
}: {
  dirty: boolean;
  pending: boolean;
  onSave: () => void;
  summary: React.ReactNode;
  blockedReason?: string | null;
}) {
  return (
    <div className="sticky bottom-4 z-20">
      <div className="panel-shadow flex items-center justify-between gap-3 rounded-2xl border bg-card/90 p-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", dirty ? "animate-pulse bg-warning" : "bg-success")} />
          <div className="min-w-0 text-sm">
            <p className="font-medium">{blockedReason ? blockedReason : dirty ? "Unsaved changes" : "All changes saved"}</p>
            <p className="truncate text-xs text-muted-foreground">{summary}</p>
          </div>
        </div>
        <Button size="lg" onClick={onSave} disabled={!dirty || pending || !!blockedReason}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : "Save attendance"}
        </Button>
      </div>
    </div>
  );
}

