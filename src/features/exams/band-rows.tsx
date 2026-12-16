"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { BandInput, BandIssue } from "./grading-bands";

const cell = "h-8 tabular";
const grid = "grid grid-cols-2 items-center gap-1.5 sm:grid-cols-[1fr_1fr_1fr_1fr_4.5rem_2rem]";

/** The editable rows of a grading scale. Each row shows its own problem under it once `showErrors` is on. */
export function BandRows({ bands, issues, showErrors, onChange, onRemove }: { bands: BandInput[]; issues: BandIssue[]; showErrors: boolean; onChange: (index: number, patch: Partial<BandInput>) => void; onRemove: (index: number) => void }) {
  const issueOf = (i: number) => issues.find((x) => x.index === i)?.message;
  return (
    <div className="space-y-1.5">
      <div className={cn(grid, "hidden px-0.5 text-[11px] font-medium text-muted-foreground sm:grid")}>
        <span>Grade</span><span>From %</span><span>To %</span><span>GPA</span><span>Fail</span><span />
      </div>
      {bands.map((b, i) => (
        <div key={i} className="space-y-0.5">
          <div className={cn(grid, "rounded-lg", issueOf(i) && "bg-destructive/5 ring-1 ring-destructive/30")}>
            <Input aria-label={`Band ${i + 1} grade`} className={cell} placeholder="A+" value={b.gradeLabel} onChange={(e) => onChange(i, { gradeLabel: e.target.value })} />
            <Input aria-label={`Band ${i + 1} from percent`} className={cell} inputMode="decimal" placeholder="80" value={b.minPercent} onChange={(e) => onChange(i, { minPercent: e.target.value })} />
            <Input aria-label={`Band ${i + 1} to percent`} className={cell} inputMode="decimal" placeholder="100" value={b.maxPercent} onChange={(e) => onChange(i, { maxPercent: e.target.value })} />
            <Input aria-label={`Band ${i + 1} grade point`} className={cell} inputMode="decimal" placeholder="5.00" value={b.gradePoint} onChange={(e) => onChange(i, { gradePoint: e.target.value })} />
            <label className="flex items-center gap-1.5 text-xs">
              <Switch size="sm" checked={b.isFail} onCheckedChange={(v) => onChange(i, { isFail: v })} aria-label={`Band ${i + 1} is a fail grade`} /> Fail
            </label>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove band ${i + 1}`} disabled={bands.length === 1} onClick={() => onRemove(i)}><Trash2 aria-hidden /></Button>
          </div>
          {showErrors && issueOf(i) && <p role="alert" className="text-xs text-destructive">{issueOf(i)}</p>}
        </div>
      ))}
    </div>
  );
}

/** Whole-scale feedback: gaps and overlaps in warning colour, or a green all-clear. */
export function BandSummary({ issues }: { issues: BandIssue[] }) {
  const general = issues.filter((x) => x.index === null);
  if (general.length > 0) {
    return (
      <ul role="alert" className="space-y-0.5 rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning-foreground dark:text-warning">
        {general.map((x, i) => <li key={i}>{x.message}</li>)}
      </ul>
    );
  }
  return issues.length === 0 ? <p className="text-xs text-success">Bands cover 0% to 100% with no gaps or overlaps.</p> : null;
}
