import Link from "next/link";
import { ArrowRight, CalendarDays, Layers, Pencil, Plus, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { StatusSegments } from "./exam-visuals";
import { PHASE_META, examPhase, examTypeMeta, nextStepHint, phaseHint, plural } from "./exam-meta";
import type { listExams } from "./queries";

export type ExamRow = Awaited<ReturnType<typeof listExams>>[number];

/** One exam as a card: type, schedule, class progress and the quick actions. */
export function ExamCard({ exam, today, onEdit, onAddClasses }: { exam: ExamRow; today: string; onEdit: (e: ExamRow) => void; onAddClasses: (e: ExamRow) => void }) {
  const type = examTypeMeta(exam.examType);
  const phase = examPhase(exam.startDate, exam.endDate, today);
  const dates = exam.startDate || exam.endDate
    ? `${formatDate(exam.startDate ?? exam.endDate)}${exam.startDate && exam.endDate && exam.startDate !== exam.endDate ? ` – ${formatDate(exam.endDate)}` : ""}`
    : "No dates set";

  return (
    <article className="group panel-shadow relative flex flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg animate-in fade-in slide-in-from-bottom-1">
      <span aria-hidden className={cn("h-1 w-full bg-gradient-to-r", type.accent)} />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", type.chip)}>{type.label}</span>
          <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", PHASE_META[phase].chip)}>{PHASE_META[phase].label}</span>
        </div>

        <div className="min-w-0 space-y-1">
          <h3 className="truncate text-base font-semibold">
            <Link href={`/admin/exams/${exam.id}`} className="after:absolute after:inset-0 hover:underline focus-visible:outline-none">
              {exam.name}
            </Link>
          </h3>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden /> {dates}</span>
            <span className="inline-flex items-center gap-1"><Layers className="size-3.5" aria-hidden /> {exam.sessionName}</span>
          </p>
          <p className="text-xs font-medium text-foreground/70">{phaseHint(exam.startDate, exam.endDate, today)}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{exam.classCount === 0 ? "Classes" : plural(exam.classCount, "class", "classes")}</span>
            {Number(exam.resultWeight) !== 100 && <span className="tabular inline-flex items-center gap-1 text-muted-foreground"><Scale className="size-3" aria-hidden /> weight {Number(exam.resultWeight)}%</span>}
          </div>
          <StatusSegments counts={exam.statusCounts} />
          <p className="text-xs text-muted-foreground">{nextStepHint(exam.statusCounts)}</p>
        </div>

        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
          <Button variant="outline" size="sm" onClick={() => onAddClasses(exam)}><Plus aria-hidden /> Add classes</Button>
          <Button variant="ghost" size="sm" onClick={() => onEdit(exam)}><Pencil aria-hidden /> Edit</Button>
          <span className="ml-auto flex items-center gap-1 text-xs font-medium text-primary">
            Open <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}
