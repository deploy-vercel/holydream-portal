import Link from "next/link";
import { Award, ClipboardList, TrendingUp, Trophy } from "lucide-react";
import { type Column, DataTable } from "@/components/shared/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Bars, Panel } from "@/features/dashboard/ui";
import { EXAM_TYPE_LABEL } from "@/features/academic/section-types";
import { fmtGpa, fmtMarks, fmtPercent, ordinal } from "@/features/results/stats";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { StudentResultRow } from "./profile-queries";

/** Marks per exam: summary cards, a trend and the full table. `hrefFor` returns null when a row has no report card to open. */
export function ProfileResults({
  rows,
  hrefFor,
  note,
}: {
  rows: StudentResultRow[];
  hrefFor: (row: StudentResultRow) => string | null;
  note?: string;
}) {
  if (rows.length === 0) {
    return (
      <Panel title="Results" description="Exam performance" icon={<ClipboardList />}>
        <p className="py-6 text-center text-sm text-muted-foreground">No results yet. They appear here once exam results are calculated{note ? ` ${note}` : ""}.</p>
      </Panel>
    );
  }
  const passed = rows.filter((r) => r.resultStatus === "pass").length;
  const avg = rows.reduce((s, r) => s + r.percentage, 0) / rows.length;
  const best = rows.reduce((a, b) => (b.percentage > a.percentage ? b : a));
  // Oldest first for the trend; the latest eight keep the chart readable.
  const trend = [...rows].reverse().slice(-8);

  const columns: Column<StudentResultRow>[] = [
    {
      key: "exam",
      header: "Exam",
      mobile: "primary",
      cell: (r) => {
        const href = hrefFor(r);
        const body = (
          <span className="leading-tight">
            <span className={cn("block font-medium", href && "text-primary group-hover/exam:underline")}>{r.examName}</span>
            <span className="block text-[11px] text-muted-foreground">
              {EXAM_TYPE_LABEL[r.examType] ?? r.examType} · {r.sessionName} · {r.className} {r.sectionName}
            </span>
          </span>
        );
        return href ? (
          <Link href={href} className="group/exam block">
            {body}
          </Link>
        ) : (
          body
        );
      },
    },
    { key: "date", header: "Date", cell: (r) => formatDate(r.startDate) },
    {
      key: "marks",
      header: "Marks",
      cell: (r) => (
        <span className="tabular">
          {fmtMarks(Number(r.totalMarks))} <span className="text-muted-foreground">/ {fmtMarks(Number(r.totalFullMarks))}</span>
        </span>
      ),
    },
    { key: "pct", header: "Percent", cell: (r) => <span className="tabular font-semibold">{fmtPercent(r.percentage, 1)}</span> },
    { key: "grade", header: "Grade", cell: (r) => <span className="font-semibold">{r.gradeLabel ?? "-"}</span> },
    { key: "gpa", header: "GPA", cell: (r) => <span className="tabular">{fmtGpa(r.gpa)}</span> },
    { key: "pos", header: "Section rank", cell: (r) => ordinal(r.position) },
    {
      key: "status",
      header: "Result",
      cell: (r) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <StatusBadge status={r.resultStatus} />
          {!r.isPublished && <StatusBadge status="draft" className="h-5" />}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Exams taken" value={rows.length} hint={`${passed} passed`} icon={<ClipboardList />} />
        <StatCard label="Average" value={fmtPercent(avg, 1)} hint="Across all exams" icon={<TrendingUp />} tone="info" />
        <StatCard label="Best result" value={fmtPercent(best.percentage, 1)} hint={best.examName} icon={<Award />} tone="success" />
        <StatCard
          label="Latest rank"
          value={ordinal(rows[0].position)}
          hint={`${rows[0].examName} · ${rows[0].gradeLabel ?? "no grade"}`}
          icon={<Trophy />}
          tone="warning"
        />
      </div>
      {trend.length > 1 && (
        <Panel title="Progress" description="Percentage in the latest exams, oldest to newest">
          <Bars
            summary="Percentage in each recent exam"
            data={trend.map((r, i) => ({ label: r.examName, value: r.percentage, highlight: i === trend.length - 1 }))}
          />
        </Panel>
      )}
      <Panel title="All results" description="Newest first. Open an exam for its full report card." icon={<ClipboardList />}>
        <DataTable columns={columns} rows={rows} rowKey={(r) => r.resultId} />
      </Panel>
    </div>
  );
}
