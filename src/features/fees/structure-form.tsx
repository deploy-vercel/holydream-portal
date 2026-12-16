"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createFeeStructureAction } from "./actions";
import type { FeeHeadRow } from "./fee-head-form";

/** Set the amount a class pays for one fee head in a session. */
export function StructureForm({
  heads,
  classes,
  sessionId,
  defaultClassId,
  onDone,
}: {
  heads: FeeHeadRow[];
  classes: { id: string; name: string }[];
  sessionId: string;
  defaultClassId: string;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ classId: defaultClassId, feeHeadId: "", amount: "", dueDay: "" });
  const usable = heads.filter((h) => h.isActive);

  function submit() {
    setErrors({});
    startTransition(async () => {
      const r = await createFeeStructureAction({
        sessionId,
        classId: form.classId,
        feeHeadId: form.feeHeadId,
        amount: form.amount.trim(),
        dueDay: form.dueDay ? Number(form.dueDay) : null,
      });
      if (r.ok) {
        toast.success("Fee amount saved");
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
    <div className="space-y-4">
      <FormField id="fs-class" label="Class" required error={errors.classId}>
        <Select value={form.classId} onValueChange={(v) => setForm((f) => ({ ...f, classId: v ?? "" }))}>
          <SelectTrigger id="fs-class" className="w-full"><SelectValue placeholder="Choose a class" /></SelectTrigger>
          <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <FormField id="fs-head" label="Fee head" required error={errors.feeHeadId} hint={usable.length === 0 ? "Create an active fee head first." : undefined}>
        <Select value={form.feeHeadId} onValueChange={(v) => setForm((f) => ({ ...f, feeHeadId: v ?? "" }))}>
          <SelectTrigger id="fs-head" className="w-full"><SelectValue placeholder="Choose a fee head" /></SelectTrigger>
          <SelectContent>{usable.map((h) => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="fs-amount" label="Amount" required error={errors.amount} hint="Up to two decimals, e.g. 1500 or 1500.50.">
          <Input id="fs-amount" inputMode="decimal" className="tabular" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
        </FormField>
        <FormField id="fs-due" label="Due day (optional)" error={errors.dueDay} hint="Day of the month, 1 to 28.">
          <Input id="fs-due" type="number" min={1} max={28} value={form.dueDay} onChange={(e) => setForm((f) => ({ ...f, dueDay: e.target.value }))} />
        </FormField>
      </div>
      <Button type="button" className="w-full" onClick={submit} disabled={pending || !form.classId || !form.feeHeadId || !form.amount.trim()}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Save amount
      </Button>
    </div>
  );
}
