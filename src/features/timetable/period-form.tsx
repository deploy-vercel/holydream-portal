"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createPeriodAction, updatePeriodAction } from "./actions";
import { PERIOD_KINDS } from "./schemas";
import type { TimetablePeriod } from "./types";

const KIND_LABEL: Record<string, string> = { lesson: "Lesson", break: "Break" };

/** Add or edit one period of the school day. */
export function PeriodForm({ existing, onDone, onCancel }: { existing: TimetablePeriod | null; onDone: () => void; onCancel: () => void }) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    kind: (existing?.kind ?? "lesson") as (typeof PERIOD_KINDS)[number],
    startTime: existing?.startTime ?? "",
    endTime: existing?.endTime ?? "",
    isActive: existing?.isActive ?? true,
  });

  function submit() {
    setErrors({});
    startTransition(async () => {
      const r = existing ? await updatePeriodAction({ ...form, id: existing.id }) : await createPeriodAction(form);
      if (r.ok) {
        toast.success(existing ? "Period updated" : "Period added");
        onDone();
        return;
      }
      const next: Record<string, string> = {};
      for (const [field, messages] of Object.entries(r.fieldErrors ?? {})) if (messages[0]) next[field] = messages[0];
      setErrors(next);
      toast.error(r.message);
    });
  }

  return (
    <div className="space-y-3 rounded-2xl border bg-muted/30 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="period-name" label="Name" required error={errors.name}>
          <Input id="period-name" value={form.name} maxLength={50} placeholder="Period 1" onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </FormField>
        <FormField id="period-kind" label="Type" required error={errors.kind}>
          <Select value={form.kind} onValueChange={(v) => setForm((f) => ({ ...f, kind: (v ?? "lesson") as typeof f.kind }))}>
            <SelectTrigger id="period-kind" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{PERIOD_KINDS.map((k) => <SelectItem key={k} value={k}>{KIND_LABEL[k]}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
        <FormField id="period-start" label="Starts" required error={errors.startTime}>
          <Input id="period-start" type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} />
        </FormField>
        <FormField id="period-end" label="Ends" required error={errors.endTime}>
          <Input id="period-end" type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} />
        </FormField>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="period-active" checked={form.isActive} onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
        <label htmlFor="period-active" className="text-sm">Show on timetables</label>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button type="button" onClick={submit} disabled={pending || !form.name.trim() || !form.startTime || !form.endTime}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {existing ? "Save period" : "Add period"}
        </Button>
      </div>
    </div>
  );
}
