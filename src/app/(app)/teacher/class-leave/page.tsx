import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { EmptyState } from "@/components/shared/empty-state";
import { db } from "@/db/client";
import { teacherIdFor } from "@/features/files/access";
import { LeaveScreen } from "@/features/leave/leave-page";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getCurrentSession } from "@/lib/school";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Class leave" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("teacher", "leave.approve_students");
  const raw = await searchParams;
  const today = todayIn(await getTimezone());
  const [teacherId, session] = await Promise.all([teacherIdFor(db, user.id), getCurrentSession()]);
  if (!teacherId || !session) {
    return <EmptyState title="Nothing to review yet" description="Your teacher profile or the current session is not set up." />;
  }
  return (
    <>
      <PageHeader
        title="Class leave"
        description="Leave requests from the students of the sections you are class teacher of. Approve or reject them here."
        breadcrumbs={[{ label: "Attendance" }, { label: "Class leave" }]}
      />
      <LeaveScreen user={user} mode={{ kind: "class", teacherId, sessionId: session.id }} raw={raw} basePath="/teacher/class-leave" today={today} />
    </>
  );
}

export default function TeacherClassLeavePage({ searchParams }: PageProps<"/teacher/class-leave">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
