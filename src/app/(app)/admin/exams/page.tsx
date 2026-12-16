import type { Metadata } from "next";
import { Suspense } from "react";
import { ClipboardList, Hourglass, Scale, Send, Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { StatCard } from "@/components/shared/stat-card";
import { TabLinks } from "@/components/shared/tab-links";
import { ExamList } from "@/features/exams/exam-list";
import { GradingScaleManager } from "@/features/exams/grading-scale-manager";
import { listExams, listGradingScalesWithBands } from "@/features/exams/queries";
import { examPhase, plural } from "@/features/exams/exam-meta";
import { listSessions, classOptions } from "@/features/academic/queries";
import { todayIn } from "@/lib/dates";
import { can } from "@/lib/authorize";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Examinations" };

type Search = Promise<{ tab?: string | string[] }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const user = await requirePermission("exams.manage");
  const raw = await searchParams;
  const tab = (Array.isArray(raw.tab) ? raw.tab[0] : raw.tab) === "scales" ? "scales" : "exams";
  const [exams, sessions, classes, scales, timezone, canManageScales] = await Promise.all([
    listExams(), listSessions(), classOptions(), listGradingScalesWithBands(), getTimezone(), can(user, "grading.manage"),
  ]);
  const today = todayIn(timezone);

  const ongoing = exams.filter((e) => examPhase(e.startDate, e.endDate, today) === "ongoing").length;
  const upcoming = exams.filter((e) => examPhase(e.startDate, e.endDate, today) === "upcoming").length;
  const collecting = exams.reduce((n, e) => n + e.statusCounts.marks_entry, 0);
  const toPublish = exams.reduce((n, e) => n + e.statusCounts.completed, 0);

  return (
    <>
      <PageHeader title="Examinations" description="Create exams, add classes, collect marks and publish results, all in one place." breadcrumbs={[{ label: "Exams" }]} />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Exams" value={exams.length} hint={`${ongoing} ongoing · ${upcoming} upcoming`} icon={<ClipboardList />} />
        <StatCard label="Collecting marks" value={collecting} hint={collecting === 0 ? "No class is open for entry" : `${plural(collecting, "class", "classes")} open for entry`} icon={<Layers />} tone="info" />
        <StatCard label="Ready to publish" value={toPublish} hint={toPublish === 0 ? "Nothing waiting" : `${plural(toPublish, "class", "classes")} with closed marks`} icon={toPublish > 0 ? <Send /> : <Hourglass />} tone={toPublish > 0 ? "warning" : "success"} />
        <StatCard label="Grading scales" value={scales.length} hint={scales.find((s) => s.isDefault)?.name ?? "No default scale"} icon={<Scale />} tone="success" href="/admin/exams?tab=scales" />
      </div>

      <TabLinks
        label="Exam sections"
        active={tab}
        items={[
          { key: "exams", label: "Exams", href: "/admin/exams", icon: <ClipboardList />, count: exams.length },
          { key: "scales", label: "Grading scales", href: "/admin/exams?tab=scales", icon: <Scale />, count: scales.length },
        ]}
      />

      {tab === "exams"
        ? <ExamList exams={exams} sessions={sessions} classes={classes} scales={scales} today={today} />
        : <GradingScaleManager scales={scales} canManage={canManageScales} />}
    </>
  );
}

export default function ExamsPage({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={<DashboardSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}
