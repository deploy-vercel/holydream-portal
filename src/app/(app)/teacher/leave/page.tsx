import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { db } from "@/db/client";
import { teacherIdFor } from "@/features/files/access";
import { LeaveScreen } from "@/features/leave/leave-page";
import { RequestLeaveDialog } from "@/features/leave/request-dialog";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "My leave" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("teacher", "leave.request");
  const raw = await searchParams;
  const today = todayIn(await getTimezone());
  const teacherId = await teacherIdFor(db, user.id);
  if (!teacherId) {
    return <EmptyState title="Your teacher profile is not linked yet" description="Ask the school office to link this login to your teacher record." />;
  }
  return (
    <>
      <PageHeader
        title="My leave"
        description="Request leave and follow each request. An Admin approves it, and your attendance then shows leave automatically."
        breadcrumbs={[{ label: "Attendance" }, { label: "My leave" }]}
        actions={<RequestLeaveDialog kind="teacher" today={today} />}
      />
      <LeaveScreen user={user} mode={{ kind: "mine", teacherId, studentId: null, person: "teacher" }} raw={raw} basePath="/teacher/leave" today={today} />
    </>
  );
}

export default function TeacherLeavePage({ searchParams }: PageProps<"/teacher/leave">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
