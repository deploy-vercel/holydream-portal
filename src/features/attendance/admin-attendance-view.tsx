"use client";

import { useRef, useState, useTransition } from "react";
import { AlertTriangle, ArrowUpRight, CheckCircle2, School } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import {
  attendanceCorrectionsQuery,
  dailyAttendanceSummaryQuery,
  sectionAttendanceQuery,
  sectionStudentsQuery,
} from "./query-actions";
import { correctAttendanceAction } from "./actions";
import type { AttendanceStatus } from "./schemas";
import type { dailyAttendanceSummary } from "./queries";
import { AttendanceRing, DateStepper, STATUS_META, type StatusKey } from "./attendance-ui";
import { CorrectionDialog, type CorrectionTarget } from "./correction-dialog";
import { SectionDetailSheet, type DetailCorrection, type DetailStudent } from "./section-detail-sheet";

type SummaryRow = Awaited<ReturnType<typeof dailyAttendanceSummary>>[number];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function Segment({ count, total, status }: { count: number; total: number; status: StatusKey | "unmarked" }) {
  if (!count || !total) return null;
  const tone = status === "unmarked" ? "bg-muted-foreground/30" : STATUS_META[status].bar;
  return <span className={cn("h-full transition-all duration-500", tone)} style={{ width: `${(count / total) * 100}%` }} />;
}

function Legend({ tone, label, value }: { tone: string; label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("size-2 rounded-full", tone)} aria-hidden />
      {label} <span className="tabular font-medium text-foreground">{value}</span>
    </span>
  );
}

export function AdminAttendanceView({ summary, today, sessionId }: { summary: SummaryRow[]; today: string; sessionId: string | null }) {
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState(summary);
  const [loadingDay, setLoadingDay] = useState(false);
  const [pending, startTransition] = useTransition();
  const [detail, setDetail] = useState<SummaryRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailStudents, setDetailStudents] = useState<DetailStudent[]>([]);
  const [corrections, setCorrections] = useState<DetailCorrection[]>([]);
  const [target, setTarget] = useState<CorrectionTarget | null>(null);
  const dayRequest = useRef(0);
  const detailRequest = useRef(0);

  const totals = rows.reduce(
    (acc, r) => ({ total: acc.total + r.total, present: acc.present + r.present, absent: acc.absent + r.absent, leave: acc.leave + r.leave, unmarked: acc.unmarked + r.unmarked }),
    { total: 0, present: 0, absent: 0, leave: 0, unmarked: 0 },
  );
  const marked = totals.total - totals.unmarked;
  const pendingSections = rows.filter((r) => r.unmarked > 0).length;
  // Share of marked students who are in school, so a half-taken day isn't judged as low.
  const percent = marked ? (totals.present / marked) * 100 : 0;

  async function loadDay(next: string) {
    if (next === date) return;
    setDate(next);
    setDetail(null);
    if (!sessionId || !ISO.test(next)) return;
    const id = ++dayRequest.current;
    setLoadingDay(true);
    try {
      const data = await dailyAttendanceSummaryQuery({ sessionId, date: next });
      if (id === dayRequest.current) setRows(data);
    } catch {
      if (id === dayRequest.current) toast.error("Could not load that date.");
    } finally {
      if (id === dayRequest.current) setLoadingDay(false);
    }
  }

  async function openSection(row: SummaryRow, forDate = date) {
    const id = ++detailRequest.current;
    setDetail(row);
    setDetailLoading(true);
    try {
      const [studs, existing, corrs] = await Promise.all([
        sectionStudentsQuery({ sectionId: row.sectionId }),
        sectionAttendanceQuery({ sectionId: row.sectionId, date: forDate }),
        attendanceCorrectionsQuery({ date: forDate }),
      ]);
      if (id !== detailRequest.current) return;
      const byEnrollment = new Map(existing.map((e) => [e.enrollmentId, e]));
      setDetailStudents(
        studs.map((s) => {
          const ex = byEnrollment.get(s.enrollmentId);
          return { enrollmentId: s.enrollmentId, fullName: s.fullName, photoFileId: s.photoFileId, rollNo: s.rollNo, status: ex?.status ?? "unmarked", remark: ex?.remark ?? null, attendanceId: ex?.id ?? null };
        }),
      );
      setCorrections(corrs);
    } catch {
      if (id === detailRequest.current) {
        toast.error("Could not load section details.");
        setDetail(null);
      }
    } finally {
      if (id === detailRequest.current) setDetailLoading(false);
    }
  }

  function applyCorrection(attendanceId: string, status: StatusKey, reason: string) {
    startTransition(async () => {
      const r = await correctAttendanceAction({ attendanceId, newStatus: status as AttendanceStatus, reason });
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      toast.success("Attendance corrected");
      setTarget(null);
      if (sessionId) {
        try { setRows(await dailyAttendanceSummaryQuery({ sessionId, date })); } catch { /* the sheet refresh below still runs */ }
      }
      if (detail) await openSection(detail);
    });
  }

  return (
    <div className="space-y-5">
      <DateStepper date={date} today={today} onChange={loadDay} disabled={loadingDay} allowFuture />

      {loadingDay ? (
        <div className="space-y-3" aria-busy>
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
          </div>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No sections found" description="No sections with active students in the current session." icon={<School />} />
      ) : (
        <>
          <div className="panel-shadow flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
            <AttendanceRing percent={percent} caption="present" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Students", value: totals.total, tone: "text-foreground" },
                  { label: "Present", value: totals.present, tone: "text-success" },
                  { label: "Absent", value: totals.absent, tone: "text-destructive" },
                  { label: "On leave", value: totals.leave, tone: "text-info" },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className={cn("tabular text-2xl font-semibold", item.tone)}>{item.value}</p>
                  </div>
                ))}
              </div>
              {pendingSections > 0 ? (
                <p className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1 text-xs font-medium text-warning-foreground ring-1 ring-warning/30 dark:text-warning">
                  <AlertTriangle className="size-3.5" aria-hidden />
                  {pendingSections} section{pendingSections === 1 ? "" : "s"} still to mark ({totals.unmarked} student{totals.unmarked === 1 ? "" : "s"})
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-medium text-success ring-1 ring-success/25">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Every section has been marked
                </p>
              )}
            </div>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((r) => {
              const markedCount = r.total - r.unmarked;
              const pct = markedCount ? Math.round((r.present / markedCount) * 100) : 0;
              return (
                <li key={r.sectionId}>
                  <button
                    type="button"
                    onClick={() => openSection(r)}
                    className="group/card panel-shadow flex h-full w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-left outline-none transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{r.className} · {r.sectionName}</p>
                        <p className="text-xs text-muted-foreground">{r.total} students</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.unmarked === 0 ? (
                          <span className="tabular text-lg font-semibold">{pct}%</span>
                        ) : (
                          <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs font-medium text-warning-foreground ring-1 ring-warning/30 dark:text-warning">
                            {markedCount === 0 ? "Not marked" : `${r.unmarked} to mark`}
                          </span>
                        )}
                        <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 group-hover/card:text-primary" aria-hidden />
                      </div>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`${r.present} present, ${r.absent} absent, ${r.leave} on leave, ${r.unmarked} not marked`}>
                      <Segment count={r.present} total={r.total} status="present" />
                      <Segment count={r.leave} total={r.total} status="leave" />
                      <Segment count={r.absent} total={r.total} status="absent" />
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <Legend tone="bg-success" label="Present" value={r.present} />
                      <Legend tone="bg-destructive" label="Absent" value={r.absent} />
                      <Legend tone="bg-info" label="Leave" value={r.leave} />
                      <Legend tone="bg-muted-foreground/40" label="Unmarked" value={r.unmarked} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <SectionDetailSheet
        open={!!detail}
        title={detail ? `${detail.className} · ${detail.sectionName}` : ""}
        date={date}
        loading={detailLoading}
        students={detailStudents}
        corrections={corrections}
        onClose={() => setDetail(null)}
        onCorrect={(s) => s.attendanceId && setTarget({ attendanceId: s.attendanceId, name: s.fullName, current: s.status as StatusKey })}
      />
      <CorrectionDialog target={target} pending={pending} onCancel={() => setTarget(null)} onConfirm={applyCorrection} />
    </div>
  );
}

