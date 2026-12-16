"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calculator, Eye, FileBarChart, Lock, LockOpen, PencilLine, Play, Send, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { changeExamClassStatusAction, removeExamClassAction } from "./actions";
import { calculateResultsAction } from "./actions3";
import { publishResultsAction, unpublishResultsAction } from "./actions4";
import { plural } from "./exam-meta";
import type { listExamClasses } from "./queries";

export type ExamClassRow = Awaited<ReturnType<typeof listExamClasses>>[number];

type Result = { ok: true } | { ok: false; message: string };

/**
 * The buttons that move an exam class through its life: only what makes sense
 * for the current status is shown, risky steps ask first, and the server checks
 * every move again.
 */
export function ClassActions({ ec, canCalculate, canPublish }: { ec: ExamClassRow; canCalculate: boolean; canPublish: boolean }) {
  const router = useRouter();

  /** Runs an action, shows the outcome, and returns the error text so a ConfirmDialog stays open on failure. */
  async function run(action: () => Promise<Result>, success: string): Promise<string | void> {
    const r = await action();
    if (!r.ok) { toast.error(r.message); return r.message; }
    toast.success(success);
    router.refresh();
  }

  const setStatus = (status: "draft" | "marks_entry" | "completed") => () => run(() => changeExamClassStatusAction({ id: ec.id, status }), "Status updated");
  const calculate = () => run(async () => {
    const r = await calculateResultsAction({ examClassId: ec.id });
    if (r.ok) toast.message(`Results calculated for ${plural(r.data.count, "student")}`);
    return r;
  }, "Results are up to date");
  const missing = Math.max(0, ec.studentCount * ec.subjectCount - ec.enteredCount);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {ec.status === "draft" && (
        <>
          <ConfirmDialog
            trigger={<Button size="sm" disabled={ec.subjectCount === 0}><Play aria-hidden /> Open marks entry</Button>}
            title="Open marks entry?"
            description={`Teachers of ${ec.className} will be able to enter marks for ${plural(ec.subjectCount, "subject")}.`}
            confirmLabel="Open marks entry"
            onConfirm={setStatus("marks_entry")}
          />
          <ConfirmDialog
            trigger={<Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 aria-hidden /> Remove</Button>}
            title={`Remove ${ec.className} from this exam?`}
            description="This is only possible while no marks exist. The class can be added again later."
            confirmLabel="Remove class"
            destructive
            onConfirm={() => run(() => removeExamClassAction({ id: ec.id }), "Class removed")}
          />
        </>
      )}

      {ec.status === "marks_entry" && (
        <>
          <Button size="sm" nativeButton={false} render={<Link href={`/teacher/marks?examClass=${ec.id}`} />}><PencilLine aria-hidden /> Enter marks</Button>
          <ConfirmDialog
            trigger={<Button variant="outline" size="sm"><Lock aria-hidden /> Close entry</Button>}
            title="Close marks entry?"
            description={missing > 0
              ? `${plural(missing, "mark")} have not been entered yet. Students with missing marks will show as incomplete. You can reopen entry later.`
              : "Every mark is in. Teachers will no longer be able to change them. You can reopen entry later."}
            confirmLabel="Close entry"
            onConfirm={setStatus("completed")}
          />
        </>
      )}

      {ec.status === "completed" && (
        <>
          {canPublish && (
            <ConfirmDialog
              trigger={<Button size="sm" disabled={ec.resultCount === 0}><Send aria-hidden /> Publish</Button>}
              title="Publish results?"
              description={`Students and parents of ${ec.className} will be able to see these results (${plural(ec.resultCount, "student")}).`}
              confirmLabel="Publish results"
              onConfirm={() => run(() => publishResultsAction({ examClassId: ec.id }), "Results published")}
            />
          )}
          {canCalculate && <Button variant="outline" size="sm" onClick={() => void calculate()}><Calculator aria-hidden /> {ec.resultCount > 0 ? "Recalculate" : "Calculate results"}</Button>}
          <ConfirmDialog
            trigger={<Button variant="ghost" size="sm"><LockOpen aria-hidden /> Reopen entry</Button>}
            title="Reopen marks entry?"
            description="Teachers will be able to change marks again. Recalculate afterwards so results match."
            confirmLabel="Reopen"
            onConfirm={setStatus("marks_entry")}
          />
        </>
      )}

      {ec.status === "published" && (
        <ConfirmDialog
          trigger={<Button variant="outline" size="sm"><Undo2 aria-hidden /> Unpublish</Button>}
          title="Unpublish results?"
          description="Students will no longer see these results. Use this to fix a mistake, then publish again."
          confirmLabel="Unpublish"
          destructive
          onConfirm={() => run(() => unpublishResultsAction({ examClassId: ec.id }), "Results unpublished")}
        />
      )}

      {ec.resultCount > 0 && (
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={`/admin/results/${ec.id}`} />}><FileBarChart aria-hidden /> Results</Button>
      )}
      {ec.status !== "marks_entry" && ec.enteredCount > 0 && (
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={`/teacher/marks?examClass=${ec.id}`} />}><Eye aria-hidden /> View marks</Button>
      )}
    </div>
  );
}
