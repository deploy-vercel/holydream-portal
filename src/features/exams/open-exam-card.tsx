import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Meter } from "./exam-visuals";
import { examTypeMeta, pct, phaseHint } from "./exam-meta";
import type { listMarksEntryExamClasses } from "./queries";

type Row = Awaited<ReturnType<typeof listMarksEntryExamClasses>>[number];

/** An exam class open for marks entry, with how much of it is already filled in. */
export function OpenExamCard({ ec, today }: { ec: Row; today: string }) {
  const type = examTypeMeta(ec.examType);
  const cells = ec.studentCount * ec.subjectCount;
  const percent = pct(ec.enteredCount, cells);
  return (
    <Link
      href={`/teacher/marks?examClass=${ec.id}`}
      className="group panel-shadow flex flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span aria-hidden className={cn("h-1 w-full bg-gradient-to-r", type.accent)} />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{ec.examName}</h3>
            <p className="text-sm text-muted-foreground">{ec.className}</p>
          </div>
          <span className={cn("inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] font-medium", type.chip)}>{type.label}</span>
        </div>
        {(ec.startDate || ec.endDate) && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden /> {formatDate(ec.startDate ?? ec.endDate)} · {phaseHint(ec.startDate, ec.endDate, today)}
          </p>
        )}
        <Meter label="Marks entered" done={ec.enteredCount} total={cells} tone={percent === 100 ? "success" : "info"} />
        <p className="mt-auto flex items-center gap-1 text-xs font-medium text-primary">
          {percent === 100 ? "Review marks" : percent === 0 || percent === null ? "Start entering marks" : "Continue entering marks"}
          <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </p>
      </div>
    </Link>
  );
}
