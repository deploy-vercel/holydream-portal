"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { deleteAssignmentAction, setAssignmentAction } from "./actions2";
import type { ClassSubjectCardData, SectionCardData } from "./class-types";

const NONE = "none";

/** One section row inside a subject card: pick or change the teacher for that subject. */
export function TeacherRow({
  subject,
  section,
  sessionId,
  teachers,
  canAssign,
}: {
  subject: ClassSubjectCardData;
  section: SectionCardData;
  sessionId: string;
  teachers: { id: string; name: string }[];
  canAssign: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const current = subject.teachers[section.id];

  function change(value: string | null) {
    const next = !value || value === NONE ? null : value;
    if ((current?.teacherId ?? null) === next) return;
    startTransition(async () => {
      let r;
      if (next) r = await setAssignmentAction({ sessionId, sectionId: section.id, subjectId: subject.subjectId, teacherId: next });
      else if (current) r = await deleteAssignmentAction({ id: current.assignmentId });
      else return;
      if (r.ok) toast.success(next ? "Teacher assigned" : "Teacher removed");
      else toast.error(r.message);
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 px-2.5 py-1.5">
      <span className="w-14 shrink-0 text-xs font-semibold">Sec {section.name}</span>
      {canAssign ? (
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
          {pending && <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-hidden />}
          <Select value={current?.teacherId ?? NONE} onValueChange={change} disabled={pending}>
            <SelectTrigger size="sm" className="w-full max-w-56 min-w-0" aria-label={`Teacher for section ${section.name}`}>
              <SelectValue placeholder="Assign teacher" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Not assigned</SelectItem>
              {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <span className={cn("truncate text-sm", !current && "text-muted-foreground")}>{current?.teacherName ?? "Not assigned"}</span>
      )}
    </div>
  );
}
