"use client";

import { useState } from "react";
import { Plus, Scale, Star } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { plural } from "./exam-meta";
import { BandStrip } from "./band-strip";
import { ScaleForm } from "./scale-form";
import type { listGradingScalesWithBands } from "./queries";

type Scale = Awaited<ReturnType<typeof listGradingScalesWithBands>>[number];

/** Every grading scale as a card with its bands drawn out, so what a grade means is visible at a glance. */
export function GradingScaleManager({ scales, canManage }: { scales: Scale[]; canManage: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">A scale turns a percentage into a grade and a GPA. Pick one for each class in an exam.</p>
        {canManage && <Button size="sm" onClick={() => setOpen(true)}><Plus aria-hidden /> New scale</Button>}
      </div>

      {scales.length === 0 ? (
        <EmptyState
          icon={<Scale />}
          title="No grading scales yet"
          description="You need at least one scale before you can add a class to an exam."
          action={canManage ? <Button onClick={() => setOpen(true)}><Plus aria-hidden /> Create a scale</Button> : undefined}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {scales.map((s) => (
            <section key={s.id} className="panel-shadow space-y-3 rounded-2xl border bg-card p-4 animate-in fade-in slide-in-from-bottom-1">
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold">{s.name}</h3>
                  {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {s.isDefault && <span className="inline-flex h-5 items-center gap-1 rounded-full bg-primary/10 px-2 text-[11px] font-medium text-primary"><Star className="size-3" aria-hidden /> Default</span>}
                  <span className="tabular inline-flex h-5 items-center rounded-full bg-muted px-2 text-[11px] text-muted-foreground">{s.usedBy === 0 ? "Not used yet" : `Used by ${plural(s.usedBy, "class", "classes")}`}</span>
                </div>
              </header>
              <BandStrip bands={s.bands} />
              <div className="overflow-x-auto">
                <table className="tabular w-full text-xs">
                  <thead className="text-left text-muted-foreground"><tr><th className="py-1 pr-3 font-medium">Grade</th><th className="py-1 pr-3 font-medium">Range</th><th className="py-1 pr-3 font-medium">GPA</th><th className="py-1 font-medium">Result</th></tr></thead>
                  <tbody>
                    {s.bands.map((b) => (
                      <tr key={b.id} className="border-t">
                        <td className="py-1 pr-3 font-semibold">{b.gradeLabel}</td>
                        <td className="py-1 pr-3">{Number(b.minPercent)}% – {Number(b.maxPercent)}%</td>
                        <td className="py-1 pr-3">{b.gradePoint ? Number(b.gradePoint).toFixed(2) : "-"}</td>
                        <td className={b.isFail ? "py-1 text-destructive" : "py-1 text-success"}>{b.isFail ? "Fail" : "Pass"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      <FormDialog open={open} onOpenChange={setOpen} title="New grading scale" description="Bands must cover 0% to 100% with no gaps." icon={<Scale aria-hidden />} tone="from-emerald-500 to-teal-600" size="lg">
        {open && <ScaleForm hasDefault={scales.some((s) => s.isDefault)} onDone={() => setOpen(false)} />}
      </FormDialog>
    </div>
  );
}
