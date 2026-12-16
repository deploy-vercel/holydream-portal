"use client";

import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { StudentCard } from "./section-student-card";
import { attendanceRate, type SectionResultRow, type SectionStudentRow } from "./section-types";

type Sort = "roll" | "name" | "attendance" | "result";

const SORTS: { key: Sort; label: string }[] = [
  { key: "roll", label: "Roll" },
  { key: "name", label: "Name" },
  { key: "attendance", label: "Attendance" },
  { key: "result", label: "Result" },
];

/** Searchable, sortable list of the section's students with attendance and latest result. */
export function SectionStudents({
  students,
  latest,
  canOpen,
}: {
  students: SectionStudentRow[];
  latest: Record<string, SectionResultRow>;
  canOpen: boolean;
}) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("roll");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = students.filter((s) => !needle || `${s.fullName} ${s.studentCode} ${s.rollNo ?? ""}`.toLowerCase().includes(needle));
    const rate = (s: SectionStudentRow) => attendanceRate(s) ?? -1;
    const result = (s: SectionStudentRow) => latest[s.enrollmentId]?.percentage ?? -1;
    return [...filtered].sort((a, b) => {
      if (sort === "name") return a.fullName.localeCompare(b.fullName);
      if (sort === "attendance") return rate(b) - rate(a);
      if (sort === "result") return result(b) - result(a);
      return (a.rollNo ?? 9999) - (b.rollNo ?? 9999);
    });
  }, [students, latest, q, sort]);

  if (students.length === 0) {
    return <EmptyState icon={<Users aria-hidden />} title="No students yet" description="Students placed in this section will appear here." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID or roll" aria-label="Search students" className="h-9 w-full pl-8 sm:w-72" />
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-muted p-1 text-xs" role="tablist" aria-label="Sort students">
          <span className="px-2 text-muted-foreground">Sort</span>
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={sort === s.key}
              onClick={() => setSort(s.key)}
              className={cn("rounded-lg px-2.5 py-1 font-medium transition-all", sort === s.key ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No student matches your search.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((s, i) => (
            <StudentCard key={s.enrollmentId} s={s} result={latest[s.enrollmentId]} canOpen={canOpen} delay={Math.min(i, 12) * 35} />
          ))}
        </ul>
      )}
    </div>
  );
}
