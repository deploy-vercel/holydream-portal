import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton } from "@/components/shared/skeletons";
import { ContactDialog } from "@/features/students/contact-dialog";
import { StudentHero } from "@/features/students/profile-hero";
import { StudentProfileTabs } from "@/features/students/profile-tabs";
import { getStudentForView } from "@/features/students/queries";
import { BLOOD_GROUPS } from "@/features/students/schemas";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Student" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Content({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("teacher", "students.view");
  const { id } = await params;
  const raw = await searchParams;
  if (!UUID.test(id)) notFound();
  // Scoped inside the query: a student outside this teacher's sections is a 404.
  const view = await getStudentForView(user, id);
  if (!view) notFound();
  const name = view.student.fullName ?? "Student";
  const canEditContact = await can(user, "students.update");
  const blood = BLOOD_GROUPS.find((b) => b === view.student.bloodGroup) ?? "";
  const today = todayIn(await getTimezone());

  return (
    <>
      <PageHeader
        title={name}
        description={view.student.studentCode}
        breadcrumbs={[{ label: "Students", href: "/teacher/students" }, { label: name }]}
        actions={
          canEditContact && (
            <ContactDialog
              initial={{
                id,
                phone: view.student.phone ?? "",
                presentAddress: view.student.presentAddress ?? "",
                permanentAddress: view.student.permanentAddress ?? "",
                bloodGroup: blood,
              }}
            />
          )
        }
      />
      <StudentHero view={view} today={today} />
      <StudentProfileTabs user={user} view={view} studentId={id} basePath={`/teacher/students/${id}`} raw={raw} today={today} />
    </>
  );
}

export default function TeacherStudentPage({ params, searchParams }: PageProps<"/teacher/students/[id]">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
