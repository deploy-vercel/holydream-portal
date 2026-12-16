import Link from "next/link";
import { BookOpen, Layers, Users } from "lucide-react";
import { type Column, DataTable } from "@/components/shared/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { Panel } from "@/features/dashboard/ui";
import type { TeachingSection } from "./profile-queries";

/** What the teacher teaches this session: sections, subjects and head-count. */
export function ProfileTeaching({
  sessionName,
  rows,
  sectionHref,
}: {
  sessionName: string | null;
  rows: TeachingSection[];
  /** Returns the page for a section, or null when the viewer cannot open it. */
  sectionHref: (sectionId: string) => string | null;
}) {
  const students = rows.reduce((n, r) => n + r.students, 0);
  const subjectNames = new Set(rows.flatMap((r) => r.subjects));
  const classTeacherOf = rows.filter((r) => r.isClassTeacher).length;

  const columns: Column<TeachingSection>[] = [
    {
      key: "section",
      header: "Section",
      mobile: "primary",
      cell: (r) => {
        const href = sectionHref(r.sectionId);
        const label = `${r.className} ${r.sectionName}`;
        return href ? (
          <Link href={href} className="font-medium text-primary hover:underline">
            {label}
          </Link>
        ) : (
          <span className="font-medium">{label}</span>
        );
      },
    },
    {
      key: "role",
      header: "Role",
      cell: (r) =>
        r.isClassTeacher ? (
          <span className="inline-flex items-center rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Class teacher</span>
        ) : (
          <span className="text-muted-foreground">Subject teacher</span>
        ),
    },
    { key: "subjects", header: "Subjects", cell: (r) => (r.subjects.length > 0 ? r.subjects.join(", ") : "-") },
    { key: "students", header: "Students", cell: (r) => <span className="tabular">{r.students}</span> },
    { key: "room", header: "Room", cell: (r) => r.room ?? "-" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Sections" value={rows.length} hint={classTeacherOf > 0 ? `Class teacher of ${classTeacherOf}` : "Subject teacher only"} icon={<Layers />} />
        <StatCard label="Students" value={students} hint="Across all sections" icon={<Users />} tone="info" />
        <StatCard label="Subjects" value={subjectNames.size} hint={[...subjectNames].slice(0, 3).join(", ") || "None assigned"} icon={<BookOpen />} tone="success" />
      </div>
      <Panel title="Teaching load" description={sessionName ? `Session ${sessionName}` : "There is no current session"} icon={<Layers />}>
        <DataTable columns={columns} rows={rows} rowKey={(r) => r.sectionId} emptyTitle="Not assigned yet" emptyDescription="This teacher has no sections or subjects in the current session." />
      </Panel>
    </div>
  );
}
