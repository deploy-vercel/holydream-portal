"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/lib/dates";
import { PersonPhoto } from "@/components/shared/person-photo";
import { StatusPill, type StatusKey } from "./attendance-ui";

export interface DetailStudent {
  enrollmentId: string;
  fullName: string;
  photoFileId: string | null;
  rollNo: number | null;
  status: string;
  remark: string | null;
  attendanceId: string | null;
}

export interface DetailCorrection {
  id: string;
  studentName: string;
  oldStatus: string;
  newStatus: string;
  reason: string;
  correctedBy: string | null;
}

const isKnown = (s: string): s is StatusKey => ["present", "absent", "late", "leave", "half_day"].includes(s);

function StatusOrUnmarked({ status }: { status: string }) {
  if (isKnown(status)) return <StatusPill status={status} />;
  return <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">Not marked</span>;
}

/** Slide-over listing one section's students for the chosen day, with correction entry points. */
export function SectionDetailSheet({
  open,
  title,
  date,
  loading,
  students,
  corrections,
  onClose,
  onCorrect,
}: {
  open: boolean;
  title: string;
  date: string;
  loading: boolean;
  students: DetailStudent[];
  corrections: DetailCorrection[];
  onClose: () => void;
  onCorrect: (student: DetailStudent) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>Attendance on {formatDate(date)}. Pick a student to correct a recorded status.</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)
          ) : students.length === 0 ? (
            <EmptyState title="No students" description="This section has no active enrolments." />
          ) : (
            <ul className="space-y-2">
              {students.map((s) => (
                <li key={s.enrollmentId} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="tabular w-6 shrink-0 text-center text-xs font-medium text-muted-foreground">{s.rollNo ?? "–"}</span>
                    <PersonPhoto name={s.fullName} fileId={s.photoFileId} className="size-8" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{s.fullName}</p>
                      {s.remark && <p className="truncate text-xs text-muted-foreground">{s.remark}</p>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <StatusOrUnmarked status={s.status} />
                    {s.attendanceId && (
                      <Button variant="ghost" size="icon-sm" aria-label={`Correct attendance for ${s.fullName}`} onClick={() => onCorrect(s)}>
                        <Pencil />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!loading && corrections.length > 0 && (
            <div className="space-y-2 border-t pt-4">
              <h4 className="text-sm font-medium">Corrections on this date</h4>
              <ul className="space-y-2">
                {corrections.map((c) => (
                  <li key={c.id} className="space-y-1 rounded-xl bg-muted/50 p-2.5 text-xs">
                    <p className="flex flex-wrap items-center gap-1.5 font-medium">
                      {c.studentName}
                      <StatusOrUnmarked status={c.oldStatus} /> <span aria-hidden>→</span> <StatusOrUnmarked status={c.newStatus} />
                    </p>
                    <p className="text-muted-foreground">{c.reason}{c.correctedBy ? ` · by ${c.correctedBy}` : ""}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
