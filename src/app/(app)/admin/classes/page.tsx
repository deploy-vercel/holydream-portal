import type { Metadata } from "next";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { SessionSwitcher } from "@/features/academic/class-bits";
import { ClassGrid } from "@/features/academic/class-grid";
import { classOverview, pickSession } from "@/features/academic/class-overview";
import { ClassSummary } from "@/features/academic/class-summary";
import { listSessions } from "@/features/academic/queries";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Classes" };

async function Content({ searchParams }: { searchParams: Promise<{ session?: string | string[] }> }) {
  const user = await requirePermission("classes.manage");
  const raw = (await searchParams).session;
  const requested = Array.isArray(raw) ? raw[0] : raw;

  const [sessions, timezone, canManage] = await Promise.all([listSessions(), getTimezone(), can(user, "classes.manage")]);
  const session = pickSession(sessions, requested);
  const { rows, totals } = session
    ? await classOverview(session.id, todayIn(timezone))
    : { rows: [], totals: null };

  return (
    <>
      <PageHeader
        title="Classes"
        description="Every class with its sections, subjects, teachers and today's attendance. Open a class to manage it."
        breadcrumbs={[{ label: "Academic" }, { label: "Classes" }]}
        actions={session && <SessionSwitcher sessions={sessions} value={session.id} />}
      />
      {!session && (
        <EmptyState
          icon={<GraduationCap aria-hidden />}
          title="No academic session yet"
          description="Create an academic session first. Sections, subjects and attendance are tracked per session."
        />
      )}
      {session && totals && <ClassSummary totals={totals} />}
      {session && <ClassGrid rows={rows} sessionId={session.id} canManage={canManage} />}
    </>
  );
}

export default function ClassesPage({ searchParams }: PageProps<"/admin/classes">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
