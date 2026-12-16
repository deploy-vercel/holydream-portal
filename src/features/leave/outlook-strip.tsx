import { CalendarDays } from "lucide-react";
import { Panel } from "@/features/dashboard/ui";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { OutlookDay } from "./summary";

/**
 * The next two weeks at a glance: for each day, how many are away (solid) and how
 * many more are still waiting for a decision (outlined). Holidays are greyed out.
 * Plain server-rendered markup, no client JavaScript.
 */
export function OutlookStrip({ days, showTeachers, showStudents }: { days: OutlookDay[]; showTeachers: boolean; showStudents: boolean }) {
  const peak = Math.max(1, ...days.map((d) => d.students + d.teachers + d.pendingStudents + d.pendingTeachers));
  return (
    <Panel title="Who is away" description="Next two weeks" icon={<CalendarDays />}>
      <ol className="grid grid-cols-7 gap-1.5" aria-label="Leave outlook for the next 14 days">
        {days.map((d) => {
          const away = (showStudents ? d.students : 0) + (showTeachers ? d.teachers : 0);
          const waiting = (showStudents ? d.pendingStudents : 0) + (showTeachers ? d.pendingTeachers : 0);
          const total = away + waiting;
          return (
            <li
              key={d.date}
              title={`${formatDate(d.date)}${d.closed ? " · holiday" : ""}: ${away} away${waiting ? `, ${waiting} waiting` : ""}`}
              className={cn("flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center", d.isToday && "border-primary/50 bg-primary/5", d.closed && "bg-muted/50 opacity-60")}
            >
              <span className="text-[10px] tracking-wide text-muted-foreground uppercase">{d.weekday}</span>
              <span className={cn("tabular text-sm font-semibold", d.isToday && "text-primary")}>{d.date.slice(8)}</span>
              <span className="flex h-12 w-full max-w-5 flex-col justify-end overflow-hidden rounded-md bg-muted" aria-hidden>
                {waiting > 0 && <span className="w-full border-t border-dashed border-warning bg-warning/30" style={{ height: `${(waiting / peak) * 100}%` }} />}
                {away > 0 && <span className="w-full bg-info" style={{ height: `${(away / peak) * 100}%` }} />}
              </span>
              <span className="tabular text-[11px] font-medium">{d.closed ? "–" : total}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-info" aria-hidden /> Approved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-dashed border-warning bg-warning/30" aria-hidden /> Waiting
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-muted" aria-hidden /> Holiday
        </span>
      </p>
    </Panel>
  );
}
