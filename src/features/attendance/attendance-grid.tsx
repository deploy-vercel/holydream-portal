"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { CheckCheck, ClipboardList, RotateCcw, Search, Users, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { markAttendanceAction } from "./actions";
import { sectionAttendanceQuery, sectionStudentsQuery } from "./query-actions";
import { ATTENDANCE_STATUSES, type AttendanceStatus } from "./schemas";
import { DateStepper, SaveBar, SummaryPanel, type StatusKey } from "./attendance-ui";
import { SectionPicker, type PickerSection } from "./section-picker";
import { StudentRow } from "./student-row";

interface Student { enrollmentId: string; fullName: string; studentCode: string; rollNo: number | null; photoFileId: string | null }
interface Snapshot { statuses: Record<string, AttendanceStatus | undefined>; remarks: Record<string, string> }

const STATUS_OPTIONS = ATTENDANCE_STATUSES as readonly StatusKey[];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function AttendanceGrid({ sections, today }: { sections: PickerSection[]; today: string }) {
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [sectionId, setSectionId] = useState("");
  const [date, setDate] = useState(today);
  const [students, setStudents] = useState<Student[]>([]);
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  /** What the server holds right now. An undefined status means "never saved". */
  const [saved, setSaved] = useState<Snapshot>({ statuses: {}, remarks: {} });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusKey | "all">("all");
  const [openRemarks, setOpenRemarks] = useState<Record<string, boolean>>({});
  const requestId = useRef(0);

  const section = sections.find((s) => s.id === sectionId);

  const isChanged = (id: string) =>
    saved.statuses[id] !== statuses[id] || (saved.remarks[id] ?? "") !== (remarks[id] ?? "");
  const dirty = useMemo(
    () =>
      students.some(
        (s) =>
          saved.statuses[s.enrollmentId] !== statuses[s.enrollmentId] ||
          (saved.remarks[s.enrollmentId] ?? "") !== (remarks[s.enrollmentId] ?? ""),
      ),
    [students, statuses, remarks, saved],
  );

  const counts = { present: 0, absent: 0, late: 0, leave: 0 };
  for (const s of students) counts[statuses[s.enrollmentId] ?? "present"]++;
  const percent = students.length ? ((counts.present + counts.late) / students.length) * 100 : 0;

  const q = query.trim().toLowerCase();
  const visible = students.filter((s) => {
    if (filter !== "all" && (statuses[s.enrollmentId] ?? "present") !== filter) return false;
    if (!q) return true;
    return s.fullName.toLowerCase().includes(q) || s.studentCode.toLowerCase().includes(q) || String(s.rollNo ?? "") === q;
  });

  async function load(nextSection: string, nextDate: string) {
    if (!nextSection || !ISO.test(nextDate)) return;
    const id = ++requestId.current;
    setLoading(true);
    setLoaded(false);
    let studs: Student[], existing;
    try {
      [studs, existing] = await Promise.all([
        sectionStudentsQuery({ sectionId: nextSection }),
        sectionAttendanceQuery({ sectionId: nextSection, date: nextDate }),
      ]);
    } catch {
      if (id === requestId.current) {
        setLoading(false);
        toast.error("Could not load this section.");
      }
      return;
    }
    if (id !== requestId.current) return; // a newer request replaced this one

    const nextStatuses: Record<string, AttendanceStatus> = {};
    const nextRemarks: Record<string, string> = {};
    const base: Snapshot = { statuses: {}, remarks: {} };
    const existingMap = new Map(existing.map((e) => [e.enrollmentId, e]));
    for (const st of studs) {
      const ex = existingMap.get(st.enrollmentId);
      nextStatuses[st.enrollmentId] = (ex?.status as AttendanceStatus) ?? "present";
      nextRemarks[st.enrollmentId] = ex?.remark ?? "";
      base.statuses[st.enrollmentId] = ex ? (ex.status as AttendanceStatus) : undefined;
      base.remarks[st.enrollmentId] = ex?.remark ?? "";
    }
    setStudents(studs);
    setStatuses(nextStatuses);
    setRemarks(nextRemarks);
    setSaved(base);
    setOpenRemarks(Object.fromEntries(studs.filter((st) => nextRemarks[st.enrollmentId]).map((st) => [st.enrollmentId, true])));
    setQuery("");
    setFilter("all");
    setLoading(false);
    setLoaded(true);
  }

  function confirmDiscard() {
    return !dirty || window.confirm("You have unsaved attendance changes. Discard them?");
  }

  function pickSection(id: string) {
    if (id === sectionId || !confirmDiscard()) return;
    setSectionId(id);
    void load(id, date);
  }

  function pickDate(next: string) {
    if (next === date || !confirmDiscard()) return;
    setDate(next);
    void load(sectionId, next);
  }

  function setAll(status: AttendanceStatus) {
    setStatuses(Object.fromEntries(students.map((s) => [s.enrollmentId, status])));
  }

  function undo() {
    setStatuses(Object.fromEntries(students.map((s) => [s.enrollmentId, saved.statuses[s.enrollmentId] ?? "present"])));
    setRemarks({ ...saved.remarks });
  }

  function submit() {
    startTransition(async () => {
      const records = students.map((s) => ({
        enrollmentId: s.enrollmentId,
        status: statuses[s.enrollmentId] ?? "present",
        remark: remarks[s.enrollmentId]?.trim() || undefined,
      }));
      const r = await markAttendanceAction({ sectionId, date, records });
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      toast.success(`Attendance saved for ${records.length} students`);
      const clean = Object.fromEntries(records.map((x) => [x.enrollmentId, x.remark ?? ""]));
      setSaved({ statuses: Object.fromEntries(records.map((x) => [x.enrollmentId, x.status])), remarks: clean });
      setRemarks(clean);
    });
  }

  const neverSaved = loaded && students.length > 0 && students.every((s) => saved.statuses[s.enrollmentId] === undefined);



  return (
    <div className="space-y-5">
      <SectionPicker sections={sections} value={sectionId} onChange={pickSection} />

      {sections.length > 0 && <DateStepper date={date} today={today} onChange={pickDate} disabled={loading || pending} />}

      {loading && (
        <div className="space-y-2" aria-busy>
          <Skeleton className="h-28 w-full rounded-2xl" />
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}
        </div>
      )}

      {!loading && !loaded && sections.length > 0 && (
        <EmptyState title="Pick a section to begin" description="Choose a section above and its student list loads automatically." icon={<ClipboardList />} />
      )}

      {loaded && students.length === 0 && (
        <EmptyState title="No students in this section" description="There are no active enrolments to mark." icon={<Users />} />
      )}

      {loaded && students.length > 0 && (
        <>
          <SummaryPanel
            total={students.length}
            percent={percent}
            ringCaption="present"
            counts={counts}
            statuses={STATUS_OPTIONS}
            filter={filter}
            onFilter={setFilter}
            actions={
              <>
                <Button size="sm" variant="secondary" onClick={() => setAll("present")} disabled={pending}><CheckCheck /> All present</Button>
                <Button size="sm" variant="outline" onClick={() => setAll("absent")} disabled={pending}><UserX /> All absent</Button>
                <Button size="sm" variant="ghost" onClick={undo} disabled={!dirty || pending}><RotateCcw /> Undo changes</Button>
              </>
            }
          />

          {neverSaved && (
            <p className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground dark:text-warning">
              Attendance has not been taken for {section?.className} {section?.name} on this date. Everyone starts as present. Change the exceptions, then save.
            </p>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              aria-label="Search students"
              className="h-10 rounded-xl pl-9"
              placeholder="Search by name, roll or student ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <ul className="space-y-2">
            {visible.map((s) => {
              const id = s.enrollmentId;
              const remark = remarks[id] ?? "";
              return (
                <StudentRow
                  key={id}
                  name={s.fullName}
                  code={s.studentCode}
                  photoFileId={s.photoFileId}
                  rollNo={s.rollNo}
                  status={statuses[id] ?? "present"}
                  options={STATUS_OPTIONS}
                  remark={remark}
                  remarkOpen={!!openRemarks[id] || !!remark}
                  changed={isChanged(id)}
                  disabled={pending}
                  onStatus={(next) => setStatuses((prev) => ({ ...prev, [id]: next as AttendanceStatus }))}
                  onRemark={(next) => setRemarks((prev) => ({ ...prev, [id]: next }))}
                  onToggleRemark={() => setOpenRemarks((prev) => ({ ...prev, [id]: !(prev[id] || !!remark) }))}
                />
              );
            })}
          </ul>

          {visible.length === 0 && (
            <EmptyState
              title="No students match"
              description="Try a different search or clear the status filter."
              icon={<Search />}
              action={<Button variant="outline" size="sm" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</Button>}
            />
          )}

          <SaveBar
            dirty={dirty}
            pending={pending}
            onSave={submit}
            summary={`${section?.className ?? ""} ${section?.name ?? ""} · ${counts.present} present, ${counts.late} late, ${counts.absent} absent, ${counts.leave} on leave`}
          />
        </>
      )}
    </div>
  );
}

