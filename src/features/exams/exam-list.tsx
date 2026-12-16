"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { ExamCard, type ExamRow } from "./exam-card";
import { ExamClassSetupForm } from "./exam-class-setup-form";
import { ExamCreateForm } from "./exam-create-form";
import { ExamFilters, type ExamFilterState } from "./exam-filters";
import { examPhase } from "./exam-meta";
import type { listGradingScales } from "./queries";
import type { listSessions, classOptions } from "@/features/academic/queries";

type Sessions = Awaited<ReturnType<typeof listSessions>>;

export function ExamList({ exams, sessions, classes, scales, today }: { exams: ExamRow[]; sessions: Sessions; classes: Awaited<ReturnType<typeof classOptions>>; scales: Awaited<ReturnType<typeof listGradingScales>>; today: string }) {
  const currentId = sessions.find((s) => s.isCurrent)?.id ?? "";
  const initial: ExamFilterState = { query: "", session: currentId, type: "", phase: "" };
  const [filters, setFilters] = useState(initial);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ExamRow | null>(null);
  const [addingTo, setAddingTo] = useState<ExamRow | null>(null);

  const visible = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return exams.filter((e) =>
      (!q || e.name.toLowerCase().includes(q)) &&
      (!filters.session || e.sessionId === filters.session) &&
      (!filters.type || e.examType === filters.type) &&
      (!filters.phase || examPhase(e.startDate, e.endDate, today) === filters.phase),
    );
  }, [exams, filters, today]);

  const isFiltered = JSON.stringify(filters) !== JSON.stringify(initial);
  const reset = () => setFilters(initial);

  return (
    <div className="space-y-4">
      <ExamFilters value={filters} onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))} sessions={sessions} isFiltered={isFiltered} onReset={reset} onCreate={() => setCreateOpen(true)} />

      {exams.length === 0 ? (
        <EmptyState
          icon={<ClipboardList />}
          title="No exams yet"
          description="Create your first exam, then add the classes that sit it. Teachers can enter marks once you open marks entry."
          action={<Button onClick={() => setCreateOpen(true)}><Plus aria-hidden /> Create an exam</Button>}
        />
      ) : visible.length === 0 ? (
        <EmptyState title="No exams match" description="Try a different search or reset the filters." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((e) => <ExamCard key={e.id} exam={e} today={today} onEdit={setEditing} onAddClasses={setAddingTo} />)}
        </div>
      )}

      <FormDialog open={createOpen} onOpenChange={setCreateOpen} title="New exam" description="Create the exam, then add the classes that sit it." icon={<ClipboardList aria-hidden />} tone="from-violet-500 to-purple-600">
        {createOpen && <ExamCreateForm sessions={sessions} defaultSessionId={filters.session || undefined} onDone={() => setCreateOpen(false)} />}
      </FormDialog>

      <FormDialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} title="Edit exam" description={editing?.name} icon={<Pencil aria-hidden />} tone="from-sky-500 to-blue-600">
        {editing && <ExamCreateForm key={editing.id} sessions={sessions} exam={{ id: editing.id, sessionId: editing.sessionId, name: editing.name, examType: editing.examType, startDate: editing.startDate, endDate: editing.endDate, resultWeight: editing.resultWeight }} onDone={() => setEditing(null)} />}
      </FormDialog>

      <FormDialog open={addingTo !== null} onOpenChange={(o) => !o && setAddingTo(null)} title="Add classes" description={addingTo?.name} icon={<Plus aria-hidden />} tone="from-emerald-500 to-teal-600" size="lg">
        {addingTo && <ExamClassSetupForm key={addingTo.id} classes={classes} scales={scales} examinationId={addingTo.id} existingClassIds={addingTo.classIds} onDone={() => setAddingTo(null)} />}
      </FormDialog>
    </div>
  );
}
