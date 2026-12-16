"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createFeeHeadAction, updateFeeHeadAction } from "./actions";
import { FEE_FREQUENCIES, FREQUENCY_LABEL } from "./schemas";

export interface FeeHeadRow {
  id: string;
  name: string;
  code: string;
  frequency: string;
  isActive: boolean;
  sortOrder: number;
}

const asFrequency = (v: string | null | undefined): (typeof FEE_FREQUENCIES)[number] =>
  (FEE_FREQUENCIES as readonly string[]).includes(v ?? "") ? (v as (typeof FEE_FREQUENCIES)[number]) : "monthly";

/** Create or edit a fee head (a kind of fee, such as Tuition or Exam fee). */
export function FeeHeadForm({ existing, nextSortOrder, onDone }: { existing: FeeHeadRow | null; nextSortOrder: number; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    code: existing?.code ?? "",
    frequency: asFrequency(existing?.frequency),
    isActive: existing?.isActive ?? true,
  });

  function submit() {
    setErrors({});
    startTransition(async () => {
      const input = { ...form, sortOrder: existing?.sortOrder ?? nextSortOrder };
      const r = existing ? await updateFeeHeadAction({ ...input, id: existing.id }) : await createFeeHeadAction(input);
      if (r.ok) {
        toast.success(existing ? "Fee head updated" : "Fee head created");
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
      <FormField id="head-name" label="Name" required error={errors.name}>
        <Input id="head-name" value={form.name} maxLength={100} placeholder="Tuition fee" onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="head-code" label="Code" required error={errors.code} hint="Short and unique, e.g. TUITION.">
          <Input id="head-code" value={form.code} maxLength={20} className="font-mono uppercase" onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
        </FormField>
        <FormField id="head-frequency" label="How often" required error={errors.frequency}>
          <Select value={form.frequency} onValueChange={(v) => setForm((f) => ({ ...f, frequency: asFrequency(v) }))}>
            <SelectTrigger id="head-frequency" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{FEE_FREQUENCIES.map((k) => <SelectItem key={k} value={k}>{FREQUENCY_LABEL[k]}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="head-active" checked={form.isActive} onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
        <label htmlFor="head-active" className="text-sm">Active (can be used in fee structures)</label>
      </div>
      <Button type="button" className="w-full" onClick={submit} disabled={pending || !form.name.trim() || !form.code.trim()}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {existing ? "Save changes" : "Create fee head"}
      </Button>
    </div>
  );
}
