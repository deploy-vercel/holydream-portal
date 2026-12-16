import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PersonPhoto } from "@/components/shared/person-photo";
import { AttendanceBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./class-bits";
import { rateTone } from "./class-theme";
import { attendanceRate, fmtPct, type SectionResultRow, type SectionStudentRow } from "./section-types";

/** One student tile: photo, roll, attendance bar, today's status and latest result. */
export function StudentCard({
  s,
  result,
  canOpen,
  delay,
}: {
  s: SectionStudentRow;
  result?: SectionResultRow;
  canOpen: boolean;
  delay: number;
}) {
  const rate = attendanceRate(s);
  const colour = rateTone(rate);
  const body = (
    <div className="group/stu panel-shadow flex h-full flex-col gap-3 rounded-2xl border bg-card p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
      <div className="flex items-center gap-3">
        <PersonPhoto name={s.fullName} fileId={s.photoFileId} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-medium transition-colors group-hover/stu:text-primary">{s.fullName}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">{s.studentCode}</p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary" title="Roll number">
          {s.rollNo ?? "-"}
        </span>
        {canOpen && <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover/stu:translate-x-0.5" aria-hidden />}
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Attendance</span>
          <span className={cn("tabular font-semibold", colour.text)}>{rate === null ? "No records" : `${rate}%`}</span>
        </div>
        <ProgressBar value={rate ?? 0} fillClass={colour.fill} />
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-muted-foreground">
          <span>P {s.present + s.late}</span>
          <span>A {s.absent}</span>
          <span>V {s.leave}</span>
          <span className="ml-auto">{s.todayStatus ? <AttendanceBadge status={s.todayStatus} /> : "Today: not marked"}</span>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-2.5 py-1.5 text-xs">
        <span className="truncate text-muted-foreground">{result ? result.examName : "No result yet"}</span>
        {result && (
          <span className="flex shrink-0 items-center gap-1.5 font-semibold">
            {fmtPct(result.percentage)}
            {result.gradeLabel && <span className="rounded-md bg-primary/10 px-1.5 text-primary">{result.gradeLabel}</span>}
          </span>
        )}
      </div>
    </div>
  );
  return (
    <li style={{ animationDelay: `${delay}ms` }} className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500">
      {canOpen ? (
        <Link href={`/admin/students/${s.studentId}`} className="block h-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {body}
        </Link>
      ) : (
        body
      )}
    </li>
  );
}
