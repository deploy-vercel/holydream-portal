import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton } from "@/components/shared/skeletons";
import { db } from "@/db/client";
import { teacherIdFor } from "@/features/files/access";
import { TeacherHero } from "@/features/teachers/profile-hero";
import { TeacherProfileTabs } from "@/features/teachers/profile-tabs";
import { getTeacherForView } from "@/features/teachers/queries";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "My profile" };

async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("teacher", "teachers.view");
  const raw = await searchParams;
  // The id comes from the signed-in login, never from the URL.
  const id = await teacherIdFor(db, user.id);
  if (!id) notFound();
  const view = await getTeacherForView(user, id);
  if (!view) notFound();
  const today = todayIn(await getTimezone());
  return (
    <>
      <PageHeader
        title="My profile"
        description="To correct anything here, ask the school office."
        breadcrumbs={[{ label: "Profile" }]}
      />
      <TeacherHero view={view} today={today} />
      <TeacherProfileTabs user={user} view={view} teacherId={id} basePath="/teacher/profile" raw={raw} today={today} />
    </>
  );
}

export default function TeacherProfilePage({ searchParams }: PageProps<"/teacher/profile">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
