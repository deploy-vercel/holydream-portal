"use client";

import { useState } from "react";
import { Layers, Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FeeHeadForm, type FeeHeadRow } from "./fee-head-form";
import { FREQUENCY_LABEL } from "./schemas";

/** The kinds of fee the school charges. Heads are retired (inactive), not deleted, so history stays intact. */
export function FeeHeadsPanel({ heads, canManage }: { heads: FeeHeadRow[]; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FeeHeadRow | null>(null);
  const nextSort = heads.reduce((max, h) => Math.max(max, h.sortOrder), 0) + 1;
  const openNew = () => { setEditing(null); setOpen(true); };

  return (
    <SectionCard title="Fee heads" description="The kinds of fee you charge, like tuition or exam fee.">
      {heads.length === 0 ? (
        <EmptyState
          icon={<Layers aria-hidden />}
          title="No fee heads yet"
          description="Create a fee head first, then set what each class pays for it."
          action={canManage ? <Button onClick={openNew}><Plus className="size-4" aria-hidden /> New fee head</Button> : undefined}
        />
      ) : (
        <div className="space-y-3">
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {heads.map((h) => (
              <li key={h.id} className={cn("flex items-center gap-3 rounded-xl bg-muted/40 p-2.5", !h.isActive && "opacity-60")}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-[11px] font-bold text-primary">{h.code.slice(0, 3)}</span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-medium">{h.name}</p>
                  <p className="text-xs text-muted-foreground">{FREQUENCY_LABEL[h.frequency as keyof typeof FREQUENCY_LABEL] ?? h.frequency}{!h.isActive && " · inactive"}</p>
                </div>
                {canManage && (
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${h.name}`} onClick={() => { setEditing(h); setOpen(true); }}><Pencil className="size-3.5" /></Button>
                )}
              </li>
            ))}
          </ul>
          {canManage && <Button variant="outline" size="sm" onClick={openNew}><Plus className="size-4" aria-hidden /> New fee head</Button>}
        </div>
      )}

      <FormDialog
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        title={editing ? `Edit ${editing.name}` : "New fee head"}
        description="A kind of fee, such as tuition, exam or transport."
        icon={<Layers aria-hidden />}
        tone="from-violet-500 to-purple-600"
      >
        <FeeHeadForm key={editing?.id ?? "new"} existing={editing} nextSortOrder={nextSort} onDone={() => setOpen(false)} />
      </FormDialog>
    </SectionCard>
  );
}
