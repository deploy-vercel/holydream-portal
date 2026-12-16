import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { LeaveScreen } from "@/features/leave/leave-page";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Leave requests" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requirePermission("leave.approve");
  const raw = await searchParams;
  const today = todayIn(await getTimezone());
  return (
    <>
      <PageHeader
        title="Leave requests"
        description="Teachers and students in one place. Approved leave shows as leave in attendance automatically."
        breadcrumbs={[{ label: "Attendance" }, { label: "Leave" }]}
      />
      <LeaveScreen user={user} mode={{ kind: "school" }} raw={raw} basePath="/admin/leave" today={today} />
    </>
  );
}

export default function AdminLeavePage({ searchParams }: PageProps<"/admin/leave">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
