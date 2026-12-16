import Link from "next/link";
import { ArrowUpRight, Medal, Trophy } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./class-bits";
import { EXAM_TYPE_LABEL, fmtPct, type ExamSummary } from "./section-types";

const MEDAL = ["text-amber-500", "text-slate-400", "text-orange-600"];

function passTone(rate: number): string {
  if (rate >= 90) return "bg-success";
  if (rate >= 60) return "bg-warning";
  return "bg-destructive";
}

function ExamCard({ e, sectionId, linkResults, delay }: { e: ExamSummary; sectionId: string; linkResults: boolean; delay: number }) {
  const passRate = e.total > 0 ? Math.round((e.passed / e.total) * 100) : 0;
  return (
    <li style={{ animationDelay: `${delay}ms` }} className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500">
      <article className="group/card panel-shadow flex h-full flex-col gap-4 rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{e.examName}</h3>
            <p className="text-xs text-muted-foreground">
              {EXAM_TYPE_LABEL[e.examType] ?? e.examType}
              {e.startDate ? ` · ${formatDate(e.startDate)}` : ""}
            </p>
          </div>
          <StatusBadge status={e.status} />
        </header>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-success/10 py-2"><p className="tabular text-lg font-semibold text-success">{e.passed}</p><p className="text-[11px] text-muted-foreground">Passed</p></div>
          <div className="rounded-xl bg-destructive/10 py-2"><p className="tabular text-lg font-semibold text-destructive">{e.failed}</p><p className="text-[11px] text-muted-foreground">Failed</p></div>
          <div className="rounded-xl bg-primary/10 py-2"><p className="tabular text-lg font-semibold text-primary">{fmtPct(e.avg)}</p><p className="text-[11px] text-muted-foreground">Average</p></div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs"><span className="text-muted-foreground">Pass rate</span><span className="tabular font-semibold">{passRate}%</span></div>
          <ProgressBar value={passRate} fillClass={passTone(passRate)} />
        </div>

        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Trophy className="size-3.5" aria-hidden /> Top performers</p>
          <ol className="space-y-1">
            {e.toppers.map((t, i) => (
              <li key={t.enrollmentId} className="flex items-center gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm">
                <Medal className={cn("size-4 shrink-0", MEDAL[i])} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <span className="tabular text-xs font-semibold">{fmtPct(t.percentage)}</span>
                {t.gradeLabel && <span className="rounded-md bg-primary/10 px-1.5 text-[11px] font-medium text-primary">{t.gradeLabel}</span>}
              </li>
            ))}
          </ol>
        </div>

        {linkResults && (
          <Link
            href={`/admin/results/${e.examClassId}?section=${sectionId}`}
            className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open full result sheet <ArrowUpRight className="size-3.5 transition-transform group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5" aria-hidden />
          </Link>
        )}
      </article>
    </li>
  );
}

/** Exam-by-exam summary of the section with pass rate, average and top three. */
export function SectionResults({ exams, sectionId, linkResults }: { exams: ExamSummary[]; sectionId: string; linkResults: boolean }) {
  if (exams.length === 0) {
    return <EmptyState icon={<Trophy aria-hidden />} title="No results yet" description="Results appear here once marks are entered and calculated for this section." />;
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {exams.map((e, i) => <ExamCard key={e.examClassId} e={e} sectionId={sectionId} linkResults={linkResults} delay={Math.min(i, 8) * 50} />)}
    </ul>
  );
}
