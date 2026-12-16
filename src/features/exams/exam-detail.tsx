"use client";

import { useState } from "react";
import { Layers, Plus, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ClassActions, type ExamClassRow } from "./class-actions";
import { ExamClassSetupForm } from "./exam-class-setup-form";
import { Meter, WorkflowStepper } from "./exam-visuals";
import { pct, plural } from "./exam-meta";
import type { listGradingScales } from "./queries";
import type { classOptions } from "@/features/academic/queries";

/** One card per class in the exam: where it is in the workflow, how complete the marks are, and what to do next. */
export function ExamDetail({ examinationId, examClasses, classes, scales, canCalculate, canPublish }: { examinationId: string; examClasses: ExamClassRow[]; classes: Awaited<ReturnType<typeof classOptions>>; scales: Awaited<ReturnType<typeof listGradingScales>>; canCalculate: boolean; canPublish: boolean }) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Classes <span className="ml-1 text-sm font-normal text-muted-foreground">{examClasses.length}</span></h2>
        <Button size="sm" onClick={() => setAdding(true)}><Plus aria-hidden /> Add classes</Button>
      </div>

      {examClasses.length === 0 ? (
        <EmptyState
          icon={<Layers />}
          title="No classes in this exam yet"
          description="Add the classes that sit this exam. Each class gets its subjects, full marks and pass marks copied from the class setup."
          action={<Button onClick={() => setAdding(true)}><Plus aria-hidden /> Add classes</Button>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {examClasses.map((ec) => {
            const cells = ec.studentCount * ec.subjectCount;
            return (
              <section key={ec.id} className="panel-shadow flex flex-col gap-4 rounded-2xl border bg-card p-4 animate-in fade-in slide-in-from-bottom-1">
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold">{ec.className}</h3>
                    <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden /> {plural(ec.studentCount, "student")}</span>
                      <span>{plural(ec.subjectCount, "subject")}</span>
                      <span>{ec.gradingScaleName}</span>
                    </p>
                  </div>
                  <StatusBadge status={ec.status} />
                </header>

                <WorkflowStepper status={ec.status} />

                {ec.subjectCount === 0 ? (
                  <p role="alert" className="rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning-foreground dark:text-warning">
                    No subjects are set up for this class in this session, so marks cannot be entered. Add subjects to the class, then remove and re-add it here.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Meter label="Marks entered" done={ec.enteredCount} total={cells} tone={pct(ec.enteredCount, cells) === 100 ? "success" : "info"} />
                    <Meter label="Results calculated" done={ec.resultCount} total={ec.studentCount} tone={ec.resultCount >= ec.studentCount && ec.studentCount > 0 ? "success" : "warning"} />
                  </div>
                )}

                {ec.resultCount > 0 && (
                  <p className="tabular text-xs text-muted-foreground">
                    {ec.passCount} of {ec.resultCount} passed{ec.avgPercent ? ` · average ${ec.avgPercent}%` : ""}
                  </p>
                )}

                <div className="mt-auto border-t pt-3">
                  <ClassActions ec={ec} canCalculate={canCalculate} canPublish={canPublish} />
                </div>
              </section>
            );
          })}
        </div>
      )}

      <FormDialog open={adding} onOpenChange={setAdding} title="Add classes" description="Each class copies its subjects and marks setup." icon={<Plus aria-hidden />} tone="from-emerald-500 to-teal-600" size="lg">
        {adding && <ExamClassSetupForm classes={classes} scales={scales} examinationId={examinationId} existingClassIds={examClasses.map((c) => c.classId)} onDone={() => setAdding(false)} />}
      </FormDialog>
    </div>
  );
}
