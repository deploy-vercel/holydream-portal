import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Upload, UserPlus } from "lucide-react";
import { DataTable } from "@/components/shared/data-table";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { TableSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { attendanceRateOf } from "@/features/attendance/history";
import { adminStudentColumns, type StudentRow } from "@/features/students/list-columns";
import { studentListStats, studentRowInsights } from "@/features/students/list-insights";
import { StudentListStatsCards } from "@/features/students/list-stats-cards";
import { listFilterOptions, listStudents, resolveScope } from "@/features/students/queries";
import { STUDENT_STATUSES } from "@/features/students/schemas";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { parseListParams, type RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Students" };

const label = (v: string) => v[0].toUpperCase() + v.slice(1);

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requirePermission("students.view");
  const raw = await searchParams;
  const [options, scope] = await Promise.all([listFilterOptions(), resolveScope(user)]);
  const params = parseListParams(raw, {
    status: STUDENT_STATUSES,
    class: options.classes.map((c) => c.id),
    section: options.sections.map((s) => s.id),
    view: ["archived"],
  });
  const [timezone, { rows: base, total }, canAdmit, canAttendance, canFees] = await Promise.all([
    getTimezone(),
    listStudents(scope, params),
    can(user, "students.create"),
    can(user, "attendance.view"),
    can(user, "fees.view"),
  ]);
  const today = todayIn(timezone);
  // One grouped query per figure, for the students on this page only.
  const [insights, stats] = await Promise.all([
    studentRowInsights(
      base.map((s) => s.id),
      { monthStart: `${today.slice(0, 7)}-01`, today, withAttendance: canAttendance, withFees: canFees },
    ),
    studentListStats(scope.sessionId, today, canFees),
  ]);
  const rows: StudentRow[] = base.map((s) => ({ ...s, insight: insights.get(s.id) }));
  const lowAttendance = canAttendance
    ? rows.filter((s) => {
        const rate = s.insight?.attendance ? attendanceRateOf(s.insight.attendance) : null;
        return rate !== null && rate < 75;
      }).length
    : null;
  return (
    <>
      <PageHeader
        title="Students"
        description={`Admissions, class placement and family details. ${total} ${total === 1 ? "student" : "students"} found.`}
        breadcrumbs={[{ label: "People" }, { label: "Students" }]}
        actions={
          canAdmit && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" nativeButton={false} render={<Link href="/admin/students/import" />}>
                <Upload className="size-4" aria-hidden /> Import CSV
              </Button>
              <Button nativeButton={false} render={<Link href="/admin/students/new" />}>
                <UserPlus className="size-4" aria-hidden /> Admit student
              </Button>
            </div>
          )
        }
      />
      <StudentListStatsCards stats={stats} lowAttendance={lowAttendance} />
      <Suspense fallback={null}>
        <ListToolbar
          placeholder="Search name, student ID, admission no. or guardian phone"
          filters={[
            { key: "class", label: "Class", options: options.classes.map((c) => ({ value: c.id, label: c.name })) },
            {
              key: "section",
              label: "Section",
              options: options.sections.map((s) => ({ value: s.id, label: `${s.className} ${s.name}` })),
            },
            { key: "status", label: "Status", options: STUDENT_STATUSES.map((v) => ({ value: v, label: label(v) })) },
            { key: "view", label: "Records", options: [{ value: "archived", label: "Archived" }] },
          ]}
        />
      </Suspense>
      <DataTable
        columns={adminStudentColumns(canFees)}
        rows={rows}
        rowKey={(s) => s.id}
        emptyTitle="No students match"
        emptyDescription="Try a different search or clear the filters."
      />
      <Pagination basePath="/admin/students" searchParams={raw} page={params.page} size={params.size} total={total} />
    </>
  );
}

export default function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
