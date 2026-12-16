"use client";

import { useState } from "react";
import { Clock, Coffee, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deletePeriodAction } from "./actions";
import { PeriodForm } from "./period-form";
import type { TimetablePeriod } from "./types";

/**
 * The school's bell schedule. Periods are shared by every section, so editing
 * them here changes every timetable; the dialog says so.
 */
export function PeriodsDialog({ open, onOpenChange, periods }: { open: boolean; onOpenChange: (open: boolean) => void; periods: TimetablePeriod[] }) {
  // "new" = adding, a period = editing it, null = just listing.
  const [editing, setEditing] = useState<TimetablePeriod | "new" | null>(null);

  function close(next: boolean) {
    onOpenChange(next);
    if (!next) setEditing(null);
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={close}
      size="lg"
      title="School periods"
      description="The daily schedule shared by every class and section."
      icon={<Clock aria-hidden />}
      tone="from-violet-500 to-purple-600"
    >
      <div className="space-y-4">
        <p className="rounded-xl bg-info/10 p-3 text-xs text-info">
          Changing a period changes it on every timetable. Periods that have lessons cannot be deleted; hide them instead.
        </p>

        {periods.length === 0 && editing === null && (
          <p className="py-4 text-center text-sm text-muted-foreground">No periods yet. Add the first one to start building timetables.</p>
        )}

        <ul className="divide-y rounded-2xl border">
          {periods.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", p.kind === "break" ? "bg-warning/20 text-warning-foreground dark:text-warning" : "bg-primary/10 text-primary")}>
                {p.kind === "break" ? <Coffee className="size-4" aria-hidden /> : <Clock className="size-4" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p className="tabular text-xs text-muted-foreground">
                  {p.startTime}–{p.endTime}{!p.isActive && " · hidden"}
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>
                <Pencil className="size-3.5" />
              </Button>
              <ConfirmDialog
                trigger={<Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${p.name}`}><Trash2 className="size-3.5 text-destructive" /></Button>}
                title={`Delete ${p.name}?`}
                description="This removes the period from the school day. A period that still has lessons cannot be deleted."
                confirmLabel="Delete period"
                destructive
                onConfirm={async () => {
                  const r = await deletePeriodAction({ id: p.id });
                  if (!r.ok) return r.message;
                  toast.success("Period deleted");
                }}
              />
            </li>
          ))}
        </ul>

        {editing !== null ? (
          <PeriodForm
            key={editing === "new" ? "new" : editing.id}
            existing={editing === "new" ? null : editing}
            onDone={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <Button type="button" variant="outline" className="w-full" onClick={() => setEditing("new")}>
            <Plus className="size-4" aria-hidden /> Add period
          </Button>
        )}
      </div>
    </FormDialog>
  );
}
