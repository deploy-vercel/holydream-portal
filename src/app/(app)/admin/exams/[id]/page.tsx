import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarDays, Layers, Scale } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { ExamDetail } from "@/features/exams/exam-detail";
import { StatusSegments } from "@/features/exams/exam-visuals";
import { PHASE_META, countStatuses, examPhase, examTypeMeta, nextStepHint, phaseHint } from "@/features/exams/exam-meta";
import { getExam, listExamClasses, listGradingScales } from "@/features/exams/queries";
import { classOptions } from "@/features/academic/queries";
import { formatDate, todayIn } from "@/lib/dates";
import { can } from "@/lib/authorize";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";
import { UUID_PATTERN } from "@/lib/validators";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Exam detail" };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("exams.manage");
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const exam = await getExam(id);
  if (!exam) notFound();
  const [examClasses, classes, scales, timezone, canCalculate, canPublish] = await Promise.all([
    listExamClasses(id), classOptions(), listGradingScales(), getTimezone(), can(user, "results.calculate"), can(user, "results.publish"),
  ]);
  const today = todayIn(timezone);
  const type = examTypeMeta(exam.examType);
  const phase = examPhase(exam.startDate, exam.endDate, today);
  const counts = countStatuses(examClasses.map((c) => c.status));
  const dates = exam.startDate || exam.endDate
    ? `${formatDate(exam.startDate ?? exam.endDate)}${exam.startDate && exam.endDate && exam.startDate !== exam.endDate ? ` – ${formatDate(exam.endDate)}` : ""}`
    : "No dates set";

  return (
    <>
      <PageHeader
        title={exam.name}
        description={`${type.label} · ${exam.sessionName}`}
        breadcrumbs={[{ label: "Exams", href: "/admin/exams" }, { label: exam.name }]}
      />

      <section className="panel-shadow mb-6 overflow-hidden rounded-2xl border bg-card animate-in fade-in">
        <span aria-hidden className={cn("block h-1 w-full bg-gradient-to-r", type.accent)} />
        <div className="grid gap-4 p-4 md:grid-cols-[1fr_1.2fr]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", type.chip)}>{type.label}</span>
              <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", PHASE_META[phase].chip)}>{PHASE_META[phase].label}</span>
            </div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden /> {dates}</span>
              <span className="inline-flex items-center gap-1.5"><Layers className="size-4" aria-hidden /> {exam.sessionName}</span>
              {Number(exam.resultWeight) !== 100 && <span className="tabular inline-flex items-center gap-1.5"><Scale className="size-4" aria-hidden /> Weight {Number(exam.resultWeight)}%</span>}
            </p>
            <p className="text-sm font-medium">{phaseHint(exam.startDate, exam.endDate, today)}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{nextStepHint(counts)}</p>
            <StatusSegments counts={counts} />
          </div>
        </div>
      </section>

      <ExamDetail examinationId={exam.id} examClasses={examClasses} classes={classes} scales={scales} canCalculate={canCalculate} canPublish={canPublish} />
    </>
  );
}

export default function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<DashboardSkeleton />}><Content params={params} /></Suspense>;
}
