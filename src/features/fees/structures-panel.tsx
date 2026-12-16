"use client";

import { useState } from "react";
import { Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import { deleteFeeStructureAction } from "./actions";
import type { FeeHeadRow } from "./fee-head-form";
import { StructureForm } from "./structure-form";

export interface StructureRow {
  id: string;
  classId: string;
  className: string;
  feeHeadId: string;
  feeHeadName: string;
  amount: string;
  dueDay: number | null;
}

/** What each class pays per fee head this session, with the monthly total per class. */
export function StructuresPanel({
  structures,
  heads,
  classes,
  sessionId,
  sessionName,
  canManage,
}: {
  structures: StructureRow[];
  heads: FeeHeadRow[];
  classes: { id: string; name: string }[];
  sessionId: string;
  sessionName: string;
  canManage: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [forClass, setForClass] = useState("");

  const byClass = classes
    .map((c) => ({ ...c, rows: structures.filter((s) => s.classId === c.id) }))
    .filter((c) => c.rows.length > 0);
  const openFor = (classId: string) => { setForClass(classId); setOpen(true); };

  return (
    <SectionCard title="Fee structure" description={`What each class pays · ${sessionName}`}>
      {byClass.length === 0 ? (
        <EmptyState
          icon={<Wallet aria-hidden />}
          title="No amounts set"
          description="Choose a class and a fee head and enter the amount. Billing uses these amounts."
          action={canManage ? <Button onClick={() => openFor("")}><Plus className="size-4" aria-hidden /> Set an amount</Button> : undefined}
        />
      ) : (
        <div className="space-y-4">
          <ul className="grid gap-3 lg:grid-cols-2">
            {byClass.map((c) => {
              const total = c.rows.reduce((sum, r) => sum + Number(r.amount), 0);
              return (
                <li key={c.id} className="overflow-hidden rounded-xl border">
                  <div className="flex items-center justify-between gap-2 bg-muted/50 px-3 py-2">
                    <h3 className="text-sm font-semibold">{c.name}</h3>
                    <span className="tabular text-xs text-muted-foreground">Total {formatMoney(total)}</span>
                  </div>
                  <ul className="divide-y">
                    {c.rows.map((r) => (
                      <li key={r.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                        <span className="min-w-0 flex-1 truncate">{r.feeHeadName}{r.dueDay && <span className="text-xs text-muted-foreground"> · due day {r.dueDay}</span>}</span>
                        <span className="tabular font-medium">{formatMoney(r.amount)}</span>
                        {canManage && (
                          <ConfirmDialog
                            trigger={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${r.feeHeadName} for ${c.name}`}><Trash2 className="size-3.5 text-destructive" /></Button>}
                            title={`Remove ${r.feeHeadName} for ${c.name}?`}
                            description="Fee items already generated keep their amounts. Future billing will not include this fee."
                            confirmLabel="Remove"
                            destructive
                            onConfirm={async () => {
                              const res = await deleteFeeStructureAction({ id: r.id });
                              if (!res.ok) return res.message;
                              toast.success("Amount removed");
                            }}
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
          {canManage && <Button variant="outline" size="sm" onClick={() => openFor("")}><Plus className="size-4" aria-hidden /> Set an amount</Button>}
        </div>
      )}

      <FormDialog open={open} onOpenChange={setOpen} title="Set a fee amount" description={`For ${sessionName}`} icon={<Wallet aria-hidden />} tone="from-emerald-500 to-teal-600">
        <StructureForm key={`${open}-${forClass}`} heads={heads} classes={classes} sessionId={sessionId} defaultClassId={forClass} onDone={() => setOpen(false)} />
      </FormDialog>
    </SectionCard>
  );
}
