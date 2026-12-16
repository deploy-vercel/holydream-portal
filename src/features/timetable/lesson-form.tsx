"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { createEntryAction, deleteEntryAction, updateEntryAction } from "./actions-lessons";
import type { LessonDraft } from "./lesson-draft";
import { LessonFields } from "./lesson-fields";
import type { BusySlot, TimetableEntry, TimetablePeriod, TimetableSubject, TimetableTeacher } from "./types";

function Warning({ tone, children }: { tone: "danger" | "warning"; children: React.ReactNode }) {
  const cls = tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-warning/20 text-warning-foreground dark:text-warning";
  return (
    <p role={tone === "danger" ? "alert" : undefined} className={`flex items-start gap-2 rounded-xl p-3 text-sm ${cls}`}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

interface Props {
  draft: LessonDraft;
  sectionId: string;
  periods: TimetablePeriod[];
  subjects: TimetableSubject[];
  teachers: TimetableTeacher[];
  busy: BusySlot[];
  entries: TimetableEntry[];
  onDone: () => void;
}

export function LessonForm({ draft, sectionId, periods, subjects, teachers, busy, entries, onDone }: Props) {
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState(draft);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof LessonDraft>(key: K, value: LessonDraft[K]) => setForm((f) => ({ ...f, [key]: value }));

  function pickSubject(subjectId: string) {
    const teacherId = subjects.find((s) => s.subjectId === subjectId)?.teacherId ?? "";
    // The teacher assigned on the class page is the sensible default; it stays editable.
    setForm((f) => ({ ...f, subjectId, teacherId: teacherId || f.teacherId }));
  }

  const clash = busy.find((b) => b.teacherId === form.teacherId && b.dayOfWeek === form.dayOfWeek && b.periodId === form.periodId);
  const slotTaken = entries.find((e) => e.id !== form.id && e.dayOfWeek === form.dayOfWeek && e.periodId === form.periodId);
  const assigned = subjects.find((s) => s.subjectId === form.subjectId);
  const differs = !!assigned?.teacherId && !!form.teacherId && assigned.teacherId !== form.teacherId;
  const ready = !!form.subjectId && !!form.teacherId && !!form.periodId;

  function submit() {
    setErrors({});
    startTransition(async () => {
      const input = {
        sectionId,
        dayOfWeek: form.dayOfWeek,
        periodId: form.periodId,
        subjectId: form.subjectId,
        teacherId: form.teacherId,
        room: form.room.trim() || undefined,
      };
      const r = form.id ? await updateEntryAction({ ...input, id: form.id }) : await createEntryAction(input);
      if (r.ok) {
        toast.success(form.id ? "Lesson updated" : "Lesson added");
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
      <LessonFields
        form={form}
        errors={errors}
        periods={periods.filter((p) => p.kind === "lesson")}
        subjects={subjects}
        teachers={teachers}
        assigned={assigned}
        set={set}
        onSubject={pickSubject}
      />

      {clash && <Warning tone="danger">This teacher already teaches {clash.where} in this period. Choose another teacher or period.</Warning>}
      {slotTaken && <Warning tone="danger">This section already has {slotTaken.subjectName} in that slot. Edit that lesson instead.</Warning>}
      {differs && !clash && <Warning tone="warning">This is not the teacher assigned to the subject on the class page. The lesson is still saved.</Warning>}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {form.id ? (
          <ConfirmDialog
            trigger={<Button type="button" variant="destructive"><Trash2 className="size-4" aria-hidden /> Delete</Button>}
            title="Delete this lesson?"
            description="The slot becomes free. Nothing else is affected."
            confirmLabel="Delete lesson"
            destructive
            onConfirm={async () => {
              const r = await deleteEntryAction({ id: form.id! });
              if (!r.ok) return r.message;
              toast.success("Lesson deleted");
              onDone();
            }}
          />
        ) : <span />}
        <Button type="button" onClick={submit} disabled={pending || !ready || !!clash || !!slotTaken}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {form.id ? "Save changes" : "Add lesson"}
        </Button>
      </div>
    </div>
  );
}
