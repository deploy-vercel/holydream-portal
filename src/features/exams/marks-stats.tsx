import { cn } from "@/lib/utils";
import type { ColumnStats } from "./marks-entry";

function Tile({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "success" | "danger" | "warning" }) {
  return (
    <div className="rounded-xl border bg-card px-3 py-2">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("tabular text-lg leading-tight font-semibold", tone === "success" && "text-success", tone === "danger" && "text-destructive", tone === "warning" && "text-warning-foreground dark:text-warning")}>{value}</p>
    </div>
  );
}

/** Live summary of the subject being entered: it updates as marks are typed, before saving. */
export function MarksStats({ stats, fullMarks }: { stats: ColumnStats; fullMarks: number }) {
  const percent = stats.total > 0 ? Math.round((stats.entered / stats.total) * 100) : 0;
  const done = stats.total > 0 && stats.pending === 0;
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium">{done ? "Every student has an entry" : `${stats.pending} still to enter`}</span>
          <span className="tabular text-muted-foreground">{stats.entered} of {stats.total} ({percent}%)</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Entry progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <div className={cn("h-full rounded-full transition-all", done ? "bg-success" : "bg-primary")} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        <Tile label="Average" value={stats.average === null ? "-" : `${stats.average}`} />
        <Tile label="Highest" value={stats.highest ?? "-"} tone="success" />
        <Tile label="Lowest" value={stats.lowest ?? "-"} />
        <Tile label="Passing" value={stats.pass} tone="success" />
        <Tile label="Failing" value={stats.fail} tone={stats.fail > 0 ? "danger" : undefined} />
        <Tile label="Absent" value={stats.absent} tone={stats.absent > 0 ? "warning" : undefined} />
        <Tile label="Out of" value={fullMarks} />
      </div>
    </div>
  );
}
