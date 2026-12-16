import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { AttendanceParams } from "./history";

const navBtn =
  "inline-flex size-8 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";
const seg = (on: boolean) =>
  cn(
    "inline-flex h-8 items-center rounded-md px-3 text-sm font-medium transition-all",
    on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
  );

/** Builds a link to the same profile tab with some of the period changed. */
export function periodLinker(basePath: string, params: AttendanceParams) {
  const link = (p: Partial<AttendanceParams>) => {
    const next = { ...params, ...p };
    const q = new URLSearchParams({ view: next.view, month: next.month, year: String(next.year) });
    return `${basePath}${basePath.includes("?") ? "&" : "?"}${q.toString()}`;
  };
  const monthLink = (month: string) => link({ view: "month", month, year: Number(month.slice(0, 4)) });
  return { link, monthLink };
}

/** Month / Year switch, previous and next arrows, and a jump back to today. */
export function PeriodControls({ basePath, params, today }: { basePath: string; params: AttendanceParams; today: string }) {
  const { link, monthLink } = periodLinker(basePath, params);
  const isMonth = params.view === "month";
  const title = isMonth ? monthLabel(params.month) : String(params.year);
  const prev = isMonth ? monthLink(shiftMonth(params.month, -1)) : link({ year: params.year - 1 });
  const next = isMonth ? monthLink(shiftMonth(params.month, 1)) : link({ year: params.year + 1 });
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Period">
        <Link href={link({ view: "month" })} className={seg(isMonth)} aria-current={isMonth ? "true" : undefined}>
          Month
        </Link>
        <Link href={link({ view: "year" })} className={seg(!isMonth)} aria-current={!isMonth ? "true" : undefined}>
          Year
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <Link href={prev} className={navBtn} aria-label={isMonth ? "Previous month" : "Previous year"}>
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
        <span className="min-w-32 text-center text-sm font-semibold">{title}</span>
        <Link href={next} className={navBtn} aria-label={isMonth ? "Next month" : "Next year"}>
          <ChevronRight className="size-4" aria-hidden />
        </Link>
        <Link
          href={monthLink(today.slice(0, 7))}
          className="inline-flex h-8 items-center rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-accent"
        >
          Today
        </Link>
      </div>
    </div>
  );
}
