import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton } from "@/components/shared/skeletons";
import { studentIdForUser } from "@/features/students/own";
import { StudentHero } from "@/features/students/profile-hero";
import { StudentProfileTabs } from "@/features/students/profile-tabs";
import { getStudentForView } from "@/features/students/queries";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "My profile" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("student", "students.view");
  const raw = await searchParams;
  // The id comes from the signed-in login, never from the URL.
  const id = await studentIdForUser(user.id);
  if (!id) notFound();
  const view = await getStudentForView(user, id);
  if (!view) notFound();
  const today = todayIn(await getTimezone());
  return (
    <>
      <PageHeader
        title="My profile"
        description="To correct anything here, ask the school office."
        breadcrumbs={[{ label: "Profile" }]}
      />
      <StudentHero view={view} today={today} />
      <StudentProfileTabs user={user} view={view} studentId={id} basePath="/student/profile" raw={raw} today={today} />
    </>
  );
}

export default function StudentProfilePage({ searchParams }: PageProps<"/student/profile">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
