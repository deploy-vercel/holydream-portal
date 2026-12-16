"use client";

import { BookOpen, Layers } from "lucide-react";
import { FormDialog } from "@/components/shared/form-dialog";
import { createClassSubjectAction, updateClassSubjectAction } from "./actions2";
import { createSectionAction, updateSectionAction } from "./actions-classes";
import { ClassSubjectForm } from "./class-subject-form";
import { classTone } from "./class-theme";
import type { ClassSubjectCardData, SectionCardData } from "./class-types";
import type { classOptions, listSessions } from "./queries";
import { SectionForm } from "./section-form";

type Sessions = Awaited<ReturnType<typeof listSessions>>;
type Classes = Awaited<ReturnType<typeof classOptions>>;

/** First free letter A-Z, used to suggest the next section name. */
export function nextSectionName(existing: string[]): string {
  const used = new Set(existing.map((n) => n.trim().toUpperCase()));
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    if (!used.has(letter)) return letter;
  }
  return "";
}

/** Create or edit a section without leaving the class page. */
export function SectionDialog({
  open,
  onOpenChange,
  editing,
  classId,
  className,
  levelOrder,
  sessionId,
  sessions,
  classes,
  existingNames,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: SectionCardData | null;
  classId: string;
  className: string;
  levelOrder: number;
  sessionId: string;
  sessions: Sessions;
  classes: Classes;
  existingNames: string[];
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? `Edit section ${editing.name}` : `New section in ${className}`}
      description="Set the class teacher, room and seat limit."
      icon={<Layers aria-hidden />}
      tone={classTone(levelOrder).gradient}
    >
      <SectionForm
        key={editing?.id ?? "new"}
        existing={editing ? { id: editing.id, sessionId, classId, name: editing.name, capacity: editing.capacity, classTeacherId: editing.classTeacherId, room: editing.room } : null}
        sessions={sessions}
        classes={classes}
        fixed={{ sessionId, classId, suggestedName: nextSectionName(existingNames) }}
        onDone={() => onOpenChange(false)}
        action={editing ? (input) => updateSectionAction({ ...input, id: editing.id }) : createSectionAction}
      />
    </FormDialog>
  );
}

/** Add or edit a subject of the class (marks and flags). */
export function SubjectDialog({
  open,
  onOpenChange,
  editing,
  classId,
  className,
  levelOrder,
  sessionId,
  sessions,
  classes,
  takenSubjectIds,
  nextSortOrder,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: ClassSubjectCardData | null;
  classId: string;
  className: string;
  levelOrder: number;
  sessionId: string;
  sessions: Sessions;
  classes: Classes;
  takenSubjectIds: string[];
  nextSortOrder: number;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? `Edit ${editing.name}` : `Add subject to ${className}`}
      description="Choose the subject and set its marks. Teachers are picked on the subject card."
      icon={<BookOpen aria-hidden />}
      tone={classTone(levelOrder).gradient}
    >
      <ClassSubjectForm
        key={editing?.id ?? "new"}
        existing={editing ? { id: editing.id, sessionId, classId, subjectId: editing.subjectId, isOptional: editing.isOptional, fullMarks: editing.fullMarks, passMarks: editing.passMarks, countsInTotal: editing.countsInTotal, sortOrder: editing.sortOrder } : null}
        sessions={sessions}
        classes={classes}
        fixed={{ sessionId, classId, nextSortOrder, takenSubjectIds }}
        onDone={() => onOpenChange(false)}
        action={editing ? (input) => updateClassSubjectAction({ ...input, id: editing.id }) : createClassSubjectAction}
      />
    </FormDialog>
  );
}
