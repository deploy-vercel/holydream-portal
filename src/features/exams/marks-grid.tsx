"use client";

import { useMemo, useState } from "react";
import { Eye, Lock } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import { examTypeMeta } from "./exam-meta";
import { SubjectEntry, type EntryRow } from "./subject-entry";
import type { marksGridData } from "./queries";

type GridData = NonNullable<Awaited<ReturnType<typeof marksGridData>>>;

/** Marks entry for one exam class: a tab per subject, an optional section filter, and the entry sheet. */
export function MarksGrid({ data }: { data: GridData }) {
  const [subjectIdx, setSubjectIdx] = useState(0);
  const [section, setSection] = useState("");

  const subject = data.subjects[subjectIdx];
  const sections = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of data.students) seen.set(s.sectionId, s.sectionName);
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [data.students]);

  // Per-subject progress for the tabs, counted over the students this user can see.
  const progress = useMemo(() => data.subjects.map((_, i) => {
    const visible = data.students.filter((s) => s.viewable[i]);
    return { done: visible.filter((s) => s.marks[i] && s.marks[i]!.markStatus !== "pending").length, total: visible.length };
  }), [data]);

  // Memoised so the rows keep their identity between renders; SubjectEntry relies on that.
  const rows: EntryRow[] = useMemo(
    () => data.students
      .filter((s) => s.viewable[subjectIdx] && (!section || s.sectionId === section))
      .map((s) => {
        const m = s.marks[subjectIdx];
        return {
          enrollmentId: s.enrollmentId, rollNo: s.rollNo, fullName: s.fullName, sectionName: s.sectionName,
          saved: "", status: m?.markStatus ?? "pending", marks: m?.marksObtained ?? null,
          editable: s.editable[subjectIdx], locked: m?.isLocked ?? false,
        };
      }),
    [data.students, subjectIdx, section],
  );

  if (!subject) return <EmptyState title="No subjects to show" description="This exam class has no subjects, or you are not assigned to teach any of them." />;

  const anyEditable = rows.some((r) => r.editable);
  const type = examTypeMeta(data.examType);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", type.chip)}>{type.label}</span>
        <span className="font-semibold">{data.examName}</span>
        <span className="text-muted-foreground">· {data.className}</span>
        {!data.isOpen && <span className="inline-flex items-center gap-1 rounded-full bg-warning/20 px-2 py-0.5 text-xs font-medium text-warning-foreground dark:text-warning"><Lock className="size-3" aria-hidden /> Entry is closed: view only</span>}
        {data.isOpen && !anyEditable && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Eye className="size-3" aria-hidden /> View only: you do not teach this subject</span>}
      </div>

      <div className="no-print -mx-1 overflow-x-auto px-1 pb-1">
        <div role="tablist" aria-label="Subjects" className="inline-flex w-max gap-1 rounded-xl bg-muted p-1">
          {data.subjects.map((s, i) => {
            const p = progress[i];
            const complete = p.total > 0 && p.done === p.total;
            const on = i === subjectIdx;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setSubjectIdx(i)}
                className={cn("inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-all", on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {s.subjectName}
                <span className={cn("tabular rounded-full px-1.5 text-[11px]", complete ? "bg-success/15 text-success" : "bg-muted-foreground/15")}>{p.done}/{p.total}</span>
              </button>
            );
          })}
        </div>
      </div>

      {sections.length > 1 && (
        <div className="no-print flex items-center gap-2 text-sm">
          <label htmlFor="section-filter" className="text-muted-foreground">Section</label>
          <select id="section-filter" value={section} onChange={(e) => setSection(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30">
            <option value="">All sections</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState title="No students to show" description="There are no active students in this section." />
      ) : (
        <SubjectEntry
          key={`${subject.id}:${section}`}
          examClassId={data.examClass.id}
          examSubjectId={subject.id}
          fullMarks={Number(subject.fullMarks)}
          bands={data.bands}
          rows={rows}
          isOpen={data.isOpen}
          showSection={sections.length > 1 && !section}
        />
      )}
    </div>
  );
}
