import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { EmptyState } from "@/components/shared/empty-state";
import { LeaveScreen } from "@/features/leave/leave-page";
import { RequestLeaveDialog } from "@/features/leave/request-dialog";
import { studentIdForUser } from "@/features/students/own";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "My leave" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("student", "leave.request");
  const raw = await searchParams;
  const today = todayIn(await getTimezone());
  // The student comes from the signed-in login, never from the URL.
  const studentId = await studentIdForUser(user.id);
  if (!studentId) {
    return <EmptyState title="Your student profile is not linked yet" description="Ask the school office to link this login to your student record." />;
  }
  return (
    <>
      <PageHeader
        title="My leave"
        description="Need a day off? Send a request. Your class teacher decides, and approved days show as leave in your attendance."
        breadcrumbs={[{ label: "Leave" }]}
        actions={<RequestLeaveDialog kind="student" today={today} />}
      />
      <LeaveScreen user={user} mode={{ kind: "mine", teacherId: null, studentId, person: "student" }} raw={raw} basePath="/student/leave" today={today} />
    </>
  );
}

export default function StudentLeavePage({ searchParams }: PageProps<"/student/leave">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
