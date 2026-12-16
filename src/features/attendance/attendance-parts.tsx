import { CalendarCheck, CalendarX2, Clock, Plane, Sunrise, UserCheck } from "lucide-react";
import { Ring, type Tone } from "@/features/dashboard/ui";
import { formatDate, shortWeekday } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { type AttendanceKind, type Tally, type buildCalendar, attendanceRateOf } from "./history";

/** Presentation pieces of the attendance history. Server components, no client JS. */

const WEEK_HEAD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const CELL: Record<string, string> = {
  present: "bg-success/15 text-success ring-success/30",
  absent: "bg-destructive/10 text-destructive ring-destructive/30",
  late: "bg-warning/25 text-warning-foreground ring-warning/40 dark:text-warning",
  leave: "bg-info/15 text-info ring-info/30",
  half_day: "bg-warning/25 text-warning-foreground ring-warning/40 dark:text-warning",
};
const LETTER: Record<string, string> = { present: "P", absent: "A", late: "L", leave: "V", half_day: "H" };

export const rateTone = (rate: number | null): Tone =>
  rate === null ? "primary" : rate >= 90 ? "success" : rate >= 75 ? "warning" : "danger";

function Tile({ label, value, tone, icon }: { label: string; value: number; tone: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4", tone)}>{icon}</span>
      <div className="min-w-0">
        <p className="tabular text-lg leading-tight font-semibold">{value}</p>
        <p className="truncate text-[11px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

/** Ring with the rate plus one tile per status. */
export function Summary({ tally, kind, caption }: { tally: Tally; kind: AttendanceKind; caption: string }) {
  const rate = attendanceRateOf(tally);
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="flex shrink-0 flex-col items-center gap-1">
        <Ring value={rate} tone={rateTone(rate)} label="Attendance rate" caption="Attendance" />
        <p className="text-xs text-muted-foreground">{caption}</p>
      </div>
      <div className="grid w-full flex-1 grid-cols-2 gap-2 lg:grid-cols-3">
        <Tile label="Present" value={tally.present} tone="bg-success/15 text-success" icon={<UserCheck />} />
        <Tile label="Absent" value={tally.absent} tone="bg-destructive/10 text-destructive" icon={<CalendarX2 />} />
        <Tile label="Late" value={tally.late} tone="bg-warning/25 text-warning-foreground dark:text-warning" icon={<Clock />} />
        <Tile label="On leave" value={tally.leave} tone="bg-info/15 text-info" icon={<Plane />} />
        {kind === "teacher" && (
          <Tile label="Half day" value={tally.halfDay} tone="bg-warning/25 text-warning-foreground dark:text-warning" icon={<Sunrise />} />
        )}
        <Tile label="Days recorded" value={tally.marked} tone="bg-primary/10 text-primary" icon={<CalendarCheck />} />
      </div>
    </div>
  );
}

export function Legend({ kind }: { kind: AttendanceKind }) {
  const items: [string, string][] = [
    ["present", "Present"],
    ["absent", "Absent"],
    ["late", "Late"],
    ["leave", "Leave"],
  ];
  if (kind === "teacher") items.push(["half_day", "Half day"]);
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Legend">
      {items.map(([key, label]) => (
        <li key={key} className="flex items-center gap-1.5">
          <span className={cn("flex size-5 items-center justify-center rounded-md text-[10px] font-semibold ring-1", CELL[key])}>{LETTER[key]}</span>
          {label}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="flex size-5 items-center justify-center rounded-md border border-dashed text-[10px]">-</span>
        Not recorded
      </li>
    </ul>
  );
}

export function MonthCalendar({ weeks }: { weeks: ReturnType<typeof buildCalendar> }) {
  return (
    <div role="grid" aria-label="Attendance calendar">
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground uppercase" role="row">
        {WEEK_HEAD.map((d) => (
          <span key={d} role="columnheader">
            {d}
          </span>
        ))}
      </div>
      <div className="space-y-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 gap-1" role="row">
            {week.map((cell, ci) =>
              cell === null ? (
                <span key={ci} role="gridcell" aria-hidden />
              ) : (
                <div
                  key={cell.date}
                  role="gridcell"
                  title={`${shortWeekday(cell.date)} ${formatDate(cell.date)}${cell.record ? ` · ${cell.record.status.replace("_", " ")}` : " · not recorded"}${cell.record?.remark ? ` · ${cell.record.remark}` : ""}`}
                  className={cn(
                    "flex aspect-square min-h-10 flex-col items-center justify-center rounded-lg text-sm ring-1 ring-transparent",
                    cell.record ? CELL[cell.record.status] : cell.isFuture ? "text-muted-foreground/40" : "border border-dashed text-muted-foreground",
                    cell.isToday && "ring-2 ring-primary",
                  )}
                >
                  <span className="tabular text-xs leading-none font-medium">{cell.day}</span>
                  {cell.record && <span className="mt-0.5 text-[10px] leading-none font-semibold">{LETTER[cell.record.status] ?? "?"}</span>}
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
