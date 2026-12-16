import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UserPlus } from "lucide-react";
import { DataTable } from "@/components/shared/data-table";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { TableSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { adminTeacherColumns, type TeacherRow } from "@/features/teachers/list-columns";
import { teacherListStats, teacherRowInsights } from "@/features/teachers/list-insights";
import { TeacherListStatsCards } from "@/features/teachers/list-stats-cards";
import { listTeachers } from "@/features/teachers/queries";
import { EMPLOYMENT_LABEL, EMPLOYMENT_STATUSES } from "@/features/teachers/schemas";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import { parseListParams, type RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Teachers" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("admin", "teachers.view");
  const raw = await searchParams;
  const params = parseListParams(raw, { status: EMPLOYMENT_STATUSES, view: ["archived"] });
  const [timezone, { rows: base, total }, canCreate] = await Promise.all([
    getTimezone(),
    listTeachers(params),
    can(user, "teachers.create"),
  ]);
  const today = todayIn(timezone);
  // One grouped query per figure, for the teachers on this page only.
  const [insights, stats] = await Promise.all([
    teacherRowInsights(
      base.map((t) => t.id),
      { monthStart: `${today.slice(0, 7)}-01`, today },
    ),
    teacherListStats(today),
  ]);
  const rows: TeacherRow[] = base.map((t) => ({ ...t, insight: insights.get(t.id) }));

  return (
    <>
      <PageHeader
        title="Teachers"
        description={`Staff, teaching load and attendance at a glance. ${total} ${total === 1 ? "teacher" : "teachers"} found.`}
        breadcrumbs={[{ label: "People" }, { label: "Teachers" }]}
        actions={
          canCreate && (
            <Button nativeButton={false} render={<Link href="/admin/teachers/new" />}>
              <UserPlus className="size-4" aria-hidden /> Add teacher
            </Button>
          )
        }
      />
      <TeacherListStatsCards stats={stats} />
      <Suspense fallback={null}>
        <ListToolbar
          placeholder="Search name, employee ID, designation or phone"
          filters={[
            { key: "status", label: "Status", options: EMPLOYMENT_STATUSES.map((v) => ({ value: v, label: EMPLOYMENT_LABEL[v] })) },
            { key: "view", label: "Records", options: [{ value: "archived", label: "Archived" }] },
          ]}
        />
      </Suspense>
      <DataTable
        columns={adminTeacherColumns(today)}
        rows={rows}
        rowKey={(t) => t.id}
        emptyTitle="No teachers match"
        emptyDescription="Try a different search or clear the filters."
      />
      <Pagination basePath="/admin/teachers" searchParams={raw} page={params.page} size={params.size} total={total} />
    </>
  );
}

export default function TeachersPage({ searchParams }: PageProps<"/admin/teachers">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
