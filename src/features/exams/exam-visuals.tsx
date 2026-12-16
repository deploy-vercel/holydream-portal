import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { EXAM_CLASS_STATUSES } from "./schemas";
import { STATUS_SEGMENT, WORKFLOW, plural, totalOf, workflowIndex, type StatusCounts } from "./exam-meta";

/** One bar split by class status, with a legend. Plain HTML so it also prints. */
export function StatusSegments({ counts, legend = true }: { counts: StatusCounts; legend?: boolean }) {
  const total = totalOf(counts);
  if (total === 0) {
    return <p className="text-xs text-muted-foreground">No classes added yet</p>;
  }
  return (
    <div className="space-y-1.5">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={EXAM_CLASS_STATUSES.map((s) => `${counts[s]} ${STATUS_SEGMENT[s].label}`).join(", ")}>
        {EXAM_CLASS_STATUSES.map((s) =>
          counts[s] > 0 ? <span key={s} className={cn("h-full transition-all", STATUS_SEGMENT[s].bar)} style={{ width: `${(counts[s] / total) * 100}%`, printColorAdjust: "exact" }} /> : null,
        )}
      </div>
      {legend && (
        <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
          {EXAM_CLASS_STATUSES.filter((s) => counts[s] > 0).map((s) => (
            <li key={s} className="flex items-center gap-1">
              <span aria-hidden className={cn("size-1.5 rounded-full", STATUS_SEGMENT[s].bar)} />
              <span className="tabular">{counts[s]}</span> {STATUS_SEGMENT[s].label.toLowerCase()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A labelled meter such as "Marks entered 45 of 120". */
export function Meter({ label, done, total, tone = "primary" }: { label: string; done: number; total: number; tone?: "primary" | "success" | "warning" | "info" }) {
  const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const fill = { primary: "bg-primary", success: "bg-success", warning: "bg-warning", info: "bg-info" }[tone];
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular font-medium">{total > 0 ? `${done} of ${total}` : "-"}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <div className={cn("h-full rounded-full transition-all", fill)} style={{ width: `${percent}%`, printColorAdjust: "exact" }} />
      </div>
    </div>
  );
}

/** The four steps an exam class moves through, with the current one highlighted. */
export function WorkflowStepper({ status, compact = false }: { status: string; compact?: boolean }) {
  const current = workflowIndex(status);
  return (
    <ol className="flex items-center" aria-label="Exam progress">
      {WORKFLOW.map((step, i) => {
        const done = i < current || status === "published";
        const active = i === current && status !== "published";
        return (
          <li key={step.key} className={cn("flex items-center", i < WORKFLOW.length - 1 && "flex-1")} aria-current={active ? "step" : undefined}>
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-1 transition-colors",
                  done && "bg-success text-white ring-success",
                  active && "bg-primary text-primary-foreground ring-primary",
                  !done && !active && "bg-muted text-muted-foreground ring-border",
                )}
              >
                {done ? <Check className="size-3" aria-hidden /> : i + 1}
              </span>
              {!compact && <span className={cn("text-xs whitespace-nowrap", active ? "font-semibold" : "text-muted-foreground")}>{step.label}</span>}
            </div>
            {i < WORKFLOW.length - 1 && <span aria-hidden className={cn("mx-2 h-px flex-1", done ? "bg-success" : "bg-border")} />}
          </li>
        );
      })}
    </ol>
  );
}

export function ClassCountLabel({ n }: { n: number }) {
  return <span className="tabular">{plural(n, "class", "classes")}</span>;
}
