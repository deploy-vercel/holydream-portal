import { cn } from "@/lib/utils";

interface Band {
  gradeLabel: string;
  minPercent: string;
  maxPercent: string;
  gradePoint: string | null;
  isFail: boolean;
}

/**
 * The grade bands drawn as one bar from 0% to 100%: each band is as wide as its
 * range, so gaps and overlaps are easy to see. Plain HTML so it prints.
 */
export function BandStrip({ bands }: { bands: Band[] }) {
  const sorted = [...bands].sort((a, b) => Number(a.minPercent) - Number(b.minPercent));
  return (
    <div className="space-y-1">
      <div className="flex h-8 w-full overflow-hidden rounded-lg bg-muted/50 ring-1 ring-border" role="img" aria-label={sorted.map((b) => `${b.gradeLabel} ${b.minPercent} to ${b.maxPercent} percent`).join(", ")}>
        {sorted.map((b, i) => {
          const width = Math.max(0, Math.min(100, Number(b.maxPercent) - Number(b.minPercent) + 0.01));
          return (
            <span
              key={`${b.gradeLabel}-${i}`}
              title={`${b.gradeLabel}: ${b.minPercent}% to ${b.maxPercent}%${b.gradePoint ? ` · GPA ${b.gradePoint}` : ""}`}
              className={cn(
                "flex min-w-0 items-center justify-center border-r border-background/60 text-[11px] font-semibold last:border-r-0",
                b.isFail ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success",
              )}
              style={{ width: `${width}%`, printColorAdjust: "exact" }}
            >
              <span className="truncate px-0.5">{b.gradeLabel}</span>
            </span>
          );
        })}
      </div>
      <div className="tabular flex justify-between text-[10px] text-muted-foreground"><span>0%</span><span>50%</span><span>100%</span></div>
    </div>
  );
}
