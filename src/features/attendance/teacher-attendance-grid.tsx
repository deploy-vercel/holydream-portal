"use client";

import { useRef, useState, useTransition } from "react";
import { CheckCheck, RotateCcw, Search, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { markTeacherAttendanceAction } from "./actions2";
import { teacherAttendanceQuery } from "./query-actions";
import { TEACHER_ATTENDANCE_STATUSES, type markTeacherAttendanceSchema } from "./schemas";
import { DateStepper, SaveBar, SummaryPanel, type StatusKey } from "./attendance-ui";
import { TIMED_STATUSES, TeacherRow } from "./teacher-row";
import type { z } from "zod";

type TeacherAttendanceStatus = z.infer<typeof markTeacherAttendanceSchema>["records"][number]["status"];

type Teacher = { id: string; fullName: string; employeeId: string; photoFileId: string | null };
type Existing = { id: string; teacherId: string; status: string; checkInTime: string | null; checkOutTime: string | null; remark: string | null };

interface Row { status: TeacherAttendanceStatus; checkIn: string; checkOut: string; remark: string }
type Rows = Record<string, Row>;

const STATUS_OPTIONS = TEACHER_ATTENDANCE_STATUSES as readonly StatusKey[];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** "09:00:00" -> "09:00" so it fits a time input. */
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : "");

function buildRows(teachers: Teacher[], existing: Existing[]): { rows: Rows; marked: Set<string> } {
  const map = new Map(existing.map((e) => [e.teacherId, e]));
  const rows: Rows = {};
  for (const t of teachers) {
    const e = map.get(t.id);
    rows[t.id] = e
      ? { status: e.status as TeacherAttendanceStatus, checkIn: hhmm(e.checkInTime), checkOut: hhmm(e.checkOutTime), remark: e.remark ?? "" }
      : { status: "present", checkIn: "", checkOut: "", remark: "" };
  }
  return { rows, marked: new Set(existing.map((e) => e.teacherId)) };
}

/** The current clock time in the school's zone, as HH:MM. */
function nowIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
}

const same = (a: Row, b: Row) => a.status === b.status && a.checkIn === b.checkIn && a.checkOut === b.checkOut && a.remark === b.remark;
const isTimed = (status: string) => TIMED_STATUSES.includes(status as StatusKey);

export function TeacherAttendanceGrid({ teachers, existing, today, timeZone }: { teachers: Teacher[]; existing: Existing[]; today: string; timeZone: string }) {
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(today);
  const [initial] = useState(() => buildRows(teachers, existing));
  const [rows, setRows] = useState<Rows>(initial.rows);
  const [saved, setSaved] = useState<Rows>(initial.rows);
  const [marked, setMarked] = useState<Set<string>>(initial.marked);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusKey | "all">("all");
  const [openRemarks, setOpenRemarks] = useState<Record<string, boolean>>({});
  const requestId = useRef(0);

  const isChanged = (id: string) => !same(rows[id], saved[id]);
  const edited = teachers.some((t) => isChanged(t.id));
  const unmarked = teachers.filter((t) => !marked.has(t.id)).length;
  // A day with nothing recorded can be saved as-is (everyone present).
  const canSave = edited || unmarked > 0;
  const invalidTimes = teachers.some((t) => {
    const r = rows[t.id];
    return isTimed(r.status) && !!r.checkIn && !!r.checkOut && r.checkOut < r.checkIn;
  });

  const counts = { present: 0, absent: 0, late: 0, leave: 0, half_day: 0 };
  for (const t of teachers) counts[rows[t.id].status]++;
  const percent = teachers.length ? ((counts.present + counts.late + counts.half_day) / teachers.length) * 100 : 0;

  const q = query.trim().toLowerCase();
  const visible = teachers.filter((t) => {
    if (filter !== "all" && rows[t.id].status !== filter) return false;
    return !q || t.fullName.toLowerCase().includes(q) || t.employeeId.toLowerCase().includes(q);
  });

  function patch(id: string, change: Partial<Row>) {
    setRows((prev) => ({ ...prev, [id]: { ...prev[id], ...change } }));
  }

  function changeStatus(id: string, status: TeacherAttendanceStatus) {
    // Leave and absent carry no times, so drop any that were typed.
    patch(id, isTimed(status) ? { status } : { status, checkIn: "", checkOut: "" });
  }

  function setAll(status: TeacherAttendanceStatus) {
    setRows((prev) => Object.fromEntries(teachers.map((t) => [t.id, isTimed(status) ? { ...prev[t.id], status } : { ...prev[t.id], status, checkIn: "", checkOut: "" }])));
  }

  function undo() {
    setRows({ ...saved });
  }

  async function loadDate(next: string) {
    if (next === date) return;
    if (edited && !window.confirm("You have unsaved attendance changes. Discard them?")) return;
    setDate(next);
    if (!ISO.test(next)) return;
    const id = ++requestId.current;
    setLoading(true);
    let records;
    try {
      records = await teacherAttendanceQuery({ date: next });
    } catch {
      if (id === requestId.current) {
        setLoading(false);
        toast.error("Could not load that date.");
      }
      return;
    }
    if (id !== requestId.current) return;
    const built = buildRows(teachers, records);
    setRows(built.rows);
    setSaved(built.rows);
    setMarked(built.marked);
    setOpenRemarks({});
    setQuery("");
    setFilter("all");
    setLoading(false);
  }

  function submit() {
    if (invalidTimes) {
      toast.error("Fix the rows where check out is before check in.");
      return;
    }
    startTransition(async () => {
      const records = teachers.map((t) => {
        const r = rows[t.id];
        const timed = isTimed(r.status);
        return {
          teacherId: t.id,
          status: r.status,
          checkInTime: timed && r.checkIn ? r.checkIn : undefined,
          checkOutTime: timed && r.checkOut ? r.checkOut : undefined,
          remark: r.remark.trim() || undefined,
        };
      });
      const res = await markTeacherAttendanceAction({ date, records });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(`Attendance saved for ${records.length} teachers`);
      const clean: Rows = Object.fromEntries(
        records.map((r) => [r.teacherId, { status: r.status, checkIn: r.checkInTime ?? "", checkOut: r.checkOutTime ?? "", remark: r.remark ?? "" }]),
      );
      setRows(clean);
      setSaved(clean);
      setMarked(new Set(teachers.map((t) => t.id)));
    });
  }


  if (teachers.length === 0) {
    return <EmptyState title="No active teachers" description="Add a teacher or reactivate one to start taking staff attendance." />;
  }

  return (
    <div className="space-y-5">
      <DateStepper date={date} today={today} onChange={loadDate} disabled={loading || pending} />

      {loading ? (
        <div className="space-y-2" aria-busy>
          <Skeleton className="h-28 w-full rounded-2xl" />
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : (
        <>
          <SummaryPanel
            total={teachers.length}
            percent={percent}
            ringCaption="in school"
            counts={counts}
            statuses={STATUS_OPTIONS}
            filter={filter}
            onFilter={setFilter}
            actions={
              <>
                <Button size="sm" variant="secondary" onClick={() => setAll("present")} disabled={pending}><CheckCheck /> All present</Button>
                <Button size="sm" variant="outline" onClick={() => setAll("absent")} disabled={pending}><UserX /> All absent</Button>
                <Button size="sm" variant="ghost" onClick={undo} disabled={!edited || pending}><RotateCcw /> Undo changes</Button>
              </>
            }
          />

          {unmarked > 0 && (
            <p className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground dark:text-warning">
              {unmarked === teachers.length
                ? "Staff attendance has not been taken for this date. Everyone starts as present. Change the exceptions, then save."
                : `${unmarked} teacher${unmarked === 1 ? " has" : "s have"} no record yet and show as present until you save.`}
            </p>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input aria-label="Search teachers" className="h-10 rounded-xl pl-9" placeholder="Search by name or employee ID" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>

          <ul className="space-y-2">
            {visible.map((t) => {
              const r = rows[t.id];
              return (
                <TeacherRow
                  key={t.id}
                  name={t.fullName}
                  employeeId={t.employeeId}
                  photoFileId={t.photoFileId}
                  status={r.status}
                  options={STATUS_OPTIONS}
                  checkIn={r.checkIn}
                  checkOut={r.checkOut}
                  remark={r.remark}
                  remarkOpen={!!openRemarks[t.id] || !!r.remark}
                  changed={isChanged(t.id)}
                  disabled={pending}
                  onStatus={(next) => changeStatus(t.id, next as TeacherAttendanceStatus)}
                  onCheckIn={(v) => patch(t.id, { checkIn: v })}
                  onCheckOut={(v) => patch(t.id, { checkOut: v })}
                  onNowIn={() => patch(t.id, { checkIn: nowIn(timeZone) })}
                  onNowOut={() => patch(t.id, { checkOut: nowIn(timeZone) })}
                  onRemark={(v) => patch(t.id, { remark: v })}
                  onToggleRemark={() => setOpenRemarks((prev) => ({ ...prev, [t.id]: !(prev[t.id] || !!r.remark) }))}
                />
              );
            })}
          </ul>

          {visible.length === 0 && (
            <EmptyState
              title="No teachers match"
              description="Try a different search or clear the status filter."
              icon={<Search />}
              action={<Button variant="outline" size="sm" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</Button>}
            />
          )}

          <SaveBar
            dirty={canSave}
            pending={pending}
            onSave={submit}
            blockedReason={invalidTimes ? "Check out is before check in" : null}
            summary={`${counts.present} present, ${counts.late} late, ${counts.half_day} half day, ${counts.absent} absent, ${counts.leave} on leave`}
          />
        </>
      )}
    </div>
  );
}

