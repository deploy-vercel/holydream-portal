import { cn } from "@/lib/utils";
import { formatDate, shortWeekday } from "@/lib/dates";
import { attendanceRate, type AttendanceDay } from "./section-types";

function barColour(rate: number): string {
  if (rate >= 90) return "bg-success";
  if (rate >= 75) return "bg-warning";
  return "bg-destructive";
}

/** One bar per school day: height is the share of students in school. Pure CSS, no chart library. */
export function AttendanceChart({ days, className }: { days: AttendanceDay[]; className?: string }) {
  if (days.length === 0) {
    return (
      <div className={cn("flex h-40 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground", className)}>
        No attendance recorded in this period.
      </div>
    );
  }
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex h-40 items-end gap-1" role="img" aria-label="Daily attendance rate">
        {days.map((d, i) => {
          const rate = attendanceRate(d) ?? 0;
          return (
            <div key={d.date} className="group/bar relative flex h-full min-w-0 flex-1 items-end">
              <div
                style={{ height: `${Math.max(rate, 4)}%`, animationDelay: `${Math.min(i, 30) * 25}ms` }}
                className={cn("bar-grow-y w-full rounded-t-md transition-opacity group-hover/bar:opacity-80", barColour(rate))}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-popover px-2 py-1 text-[11px] whitespace-nowrap text-popover-foreground shadow-md ring-1 ring-foreground/10 group-hover/bar:block">
                <span className="block font-medium">{shortWeekday(d.date)} {formatDate(d.date)}</span>
                {rate}% · P {d.present} · A {d.absent} · L {d.late} · V {d.leave}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground">
        <span>{formatDate(days[0].date)}</span>
        <span>{formatDate(days[days.length - 1].date)}</span>
      </div>
    </div>
  );
}
