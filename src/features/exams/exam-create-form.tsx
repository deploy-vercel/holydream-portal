"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createExamAction, updateExamAction } from "./actions";
import { ExamTypePicker } from "./exam-type-picker";
import type { EXAM_TYPES } from "./schemas";
import type { listSessions } from "@/features/academic/queries";

type Sessions = Awaited<ReturnType<typeof listSessions>>;

export interface ExamFormValues {
  id: string;
  sessionId: string;
  name: string;
  examType: string;
  startDate: string | null;
  endDate: string | null;
  resultWeight: string;
}

/** Creates an exam, or edits one when `exam` is given. A new exam opens its own page so classes can be added next. */
export function ExamCreateForm({ sessions, exam, defaultSessionId, onDone }: { sessions: Sessions; exam?: ExamFormValues; defaultSessionId?: string; onDone: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    sessionId: exam?.sessionId ?? defaultSessionId ?? sessions.find((s) => s.isCurrent)?.id ?? "",
    name: exam?.name ?? "",
    examType: exam?.examType ?? "term",
    startDate: exam?.startDate ?? "",
    endDate: exam?.endDate ?? "",
    resultWeight: exam?.resultWeight ? String(Number(exam.resultWeight)) : "100",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!form.sessionId) e.sessionId = "Choose a session";
    if (!form.name.trim()) e.name = "Enter an exam name";
    if (form.startDate && form.endDate && form.endDate < form.startDate) e.endDate = "The end date cannot be before the start date";
    const w = Number(form.resultWeight);
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(form.resultWeight.trim()) || w <= 0 || w > 100) e.resultWeight = "Enter a number above 0 and up to 100";
    return e;
  }

  function submit() {
    const local = validate();
    setErrors(local);
    if (Object.keys(local).length > 0) return;
    startTransition(async () => {
      const payload = {
        sessionId: form.sessionId,
        name: form.name,
        examType: form.examType as (typeof EXAM_TYPES)[number],
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        resultWeight: form.resultWeight.trim(),
      };
      const r = exam ? await updateExamAction({ id: exam.id, ...payload }) : await createExamAction(payload);
      if (!r.ok) {
        setErrors(Object.fromEntries(Object.entries(r.fieldErrors ?? {}).map(([k, v]) => [k, v[0]])));
        toast.error(r.message);
        return;
      }
      toast.success(exam ? "Exam updated" : "Exam created. Now add the classes that sit it.");
      onDone();
      if (!exam) router.push(`/admin/exams/${r.data.id}`);
    });
  }

  return (
    <div className="space-y-4">
      <FormField id="exam-session" label="Session" required error={errors.sessionId}>
        <Select value={form.sessionId} onValueChange={(v) => set({ sessionId: v ?? "" })} disabled={!!exam}>
          <SelectTrigger id="exam-session" className="w-full"><SelectValue placeholder="Choose a session" /></SelectTrigger>
          <SelectContent>{sessions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}{s.isCurrent ? " (current)" : ""}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <FormField id="exam-name" label="Exam name" required error={errors.name} hint="For example: First term exam 2026">
        <Input id="exam-name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={200} autoFocus />
      </FormField>
      <ExamTypePicker value={form.examType} onChange={(examType) => set({ examType })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="exam-start" label="Start date" error={errors.startDate}>
          <Input id="exam-start" type="date" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
        </FormField>
        <FormField id="exam-end" label="End date" error={errors.endDate}>
          <Input id="exam-end" type="date" value={form.endDate} min={form.startDate || undefined} onChange={(e) => set({ endDate: e.target.value })} />
        </FormField>
      </div>
      <FormField id="exam-weight" label="Result weight (%)" error={errors.resultWeight} hint="How much this exam counts towards a combined result. Leave at 100 if unsure.">
        <Input id="exam-weight" inputMode="decimal" className="tabular w-32" value={form.resultWeight} onChange={(e) => set({ resultWeight: e.target.value })} />
      </FormField>
      <Button onClick={submit} disabled={pending} className="h-9 w-full">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {exam ? "Save changes" : "Create exam"}
      </Button>
    </div>
  );
}
