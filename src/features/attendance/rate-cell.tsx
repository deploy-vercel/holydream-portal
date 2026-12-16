import { cn } from "@/lib/utils";
import { attendanceRateOf, type Tally } from "./history";

/** Small "92%" with a bar and the absent count, for table rows. Shows "No data" when nothing was recorded. */
export function RateCell({ tally }: { tally: Tally | null }) {
  const rate = tally ? attendanceRateOf(tally) : null;
  if (!tally || rate === null) return <span className="text-xs text-muted-foreground">No data</span>;
  const fill = rate >= 90 ? "bg-success" : rate >= 75 ? "bg-warning" : "bg-destructive";
  return (
    <div className="min-w-28 space-y-1" title={`${tally.present + tally.late} in school, ${tally.absent} absent, ${tally.leave} on leave (${tally.marked} days)`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn("tabular text-sm font-semibold", rate < 75 && "text-destructive")}>{rate}%</span>
        <span className="tabular text-[11px] text-muted-foreground">{tally.absent} abs</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="presentation">
        <div className={cn("h-full rounded-full", fill)} style={{ width: `${rate}%` }} />
      </div>
    </div>
  );
}
