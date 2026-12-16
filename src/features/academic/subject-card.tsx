"use client";

import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deleteClassSubjectAction } from "./actions2";
import { classTone } from "./class-theme";
import type { ClassSubjectCardData, SectionCardData } from "./class-types";
import { TeacherRow } from "./teacher-row";

const TYPE_LABEL: Record<string, string> = { core: "Core", optional: "Optional", co_curricular: "Co-curricular" };

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", className)}>{children}</span>;
}

function Metric({ label, value, warn }: { label: string; value: React.ReactNode; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-muted/50 py-1.5">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className={cn("tabular text-sm font-semibold", warn && "text-warning-foreground dark:text-warning")}>{value}</dd>
    </div>
  );
}

export function SubjectCard({
  subject,
  sections,
  sessionId,
  levelOrder,
  teachers,
  canEdit,
  canAssign,
  onEdit,
}: {
  subject: ClassSubjectCardData;
  sections: SectionCardData[];
  sessionId: string;
  levelOrder: number;
  teachers: { id: string; name: string }[];
  canEdit: boolean;
  canAssign: boolean;
  onEdit: () => void;
}) {
  const tone = classTone(levelOrder);
  const assigned = sections.filter((s) => subject.teachers[s.id]).length;

  return (
    <article className="group/card panel-shadow flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start gap-3 p-4 pb-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold", tone.soft, tone.text)}>
          {subject.code.slice(0, 3).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{subject.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1">
            <Chip className="bg-primary/10 text-primary">{TYPE_LABEL[subject.subjectType] ?? subject.subjectType}</Chip>
            {subject.isOptional && <Chip className="bg-warning/25 text-warning-foreground dark:text-warning">Optional</Chip>}
            {!subject.countsInTotal && <Chip className="bg-muted text-muted-foreground">Not in total</Chip>}
          </div>
        </div>
        {canEdit && (
          <div className="flex items-center">
            <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${subject.name}`}>
              <Pencil className="size-3.5" />
            </Button>
            <ConfirmDialog
              trigger={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${subject.name}`}><Trash2 className="size-3.5 text-destructive" /></Button>}
              title={`Remove ${subject.name} from this class?`}
              description="Teacher assignments for this subject stay in the system. Marks already entered may block removal."
              confirmLabel="Remove subject"
              destructive
              onConfirm={async () => {
                const r = await deleteClassSubjectAction({ id: subject.id });
                if (!r.ok) return r.message;
                toast.success("Subject removed");
              }}
            />
          </div>
        )}
      </div>

      <dl className="mx-4 grid grid-cols-3 gap-2 text-center">
        <Metric label="Full marks" value={Number(subject.fullMarks)} />
        <Metric label="Pass marks" value={Number(subject.passMarks)} />
        <Metric label="Teachers" value={`${assigned}/${sections.length}`} warn={assigned < sections.length} />
      </dl>

      <div className="mt-3 flex-1 space-y-1.5 p-4 pt-0">
        {sections.length === 0 ? (
          <p className="rounded-xl bg-muted/40 px-3 py-2 text-xs text-muted-foreground">Add a section to assign teachers.</p>
        ) : (
          sections.map((s) => (
            <TeacherRow key={s.id} subject={subject} section={s} sessionId={sessionId} teachers={teachers} canAssign={canAssign} />
          ))
        )}
      </div>
    </article>
  );
}
