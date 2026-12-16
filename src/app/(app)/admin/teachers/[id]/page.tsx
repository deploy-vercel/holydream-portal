import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { db } from "@/db/client";
import { PhotoUpload } from "@/features/students/photo-upload";
import { uploadTeacherPhotoAction } from "@/features/teachers/actions";
import { TeacherArchiveButton } from "@/features/teachers/archive-button";
import { TeacherHero } from "@/features/teachers/profile-hero";
import { TeacherProfileTabs } from "@/features/teachers/profile-tabs";
import { getTeacherForView } from "@/features/teachers/queries";
import { listSalaries } from "@/features/teachers/salary";
import { SalaryCard } from "@/features/teachers/salary-card";
import { TeacherStatusDialog } from "@/features/teachers/status-dialog";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requireRole } from "@/lib/guards";
import type { RawSearchParams } from "@/lib/list-params";
import { getSetting, getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Teacher" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Content({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<RawSearchParams> }) {
  const user = await requireRole("admin", "teachers.view");
  const { id } = await params;
  const raw = await searchParams;
  if (!UUID.test(id)) notFound();
  const view = await getTeacherForView(user, id);
  if (!view) notFound();

  const [canEdit, canArchive, canSalary, salaryOn] = await Promise.all([
    can(user, "teachers.update"),
    can(user, "teachers.delete"),
    can(user, "teachers.salary.view"),
    getSetting("features.salary_enabled"),
  ]);
  // The salary history belongs to the Overview tab only.
  const onOverview = (Array.isArray(raw.tab) ? raw.tab[0] : raw.tab) === undefined || raw.tab === "overview";
  const showSalary = canSalary && salaryOn && onOverview;
  const salaries = showSalary ? await listSalaries(db, id) : [];
  const name = view.teacher.fullName ?? "Teacher";
  const today = todayIn(await getTimezone());

  return (
    <>
      <PageHeader
        title={name}
        description={view.teacher.employeeId}
        breadcrumbs={[{ label: "People" }, { label: "Teachers", href: "/admin/teachers" }, { label: name }]}
        actions={
          <>
            {canEdit && !view.archived && (
              <>
                <Button variant="outline" nativeButton={false} render={<Link href={`/admin/teachers/${id}/edit`} />}>
                  <Pencil className="size-4" aria-hidden /> Edit
                </Button>
                <TeacherStatusDialog id={id} current={view.teacher.employmentStatus ?? "active"} today={today} />
              </>
            )}
            {canArchive && <TeacherArchiveButton id={id} name={name} archived={view.archived} />}
          </>
        }
      />
      <TeacherHero
        view={view}
        today={today}
        photoControl={
          canEdit && !view.archived ? (
            <PhotoUpload id={id} action={uploadTeacherPhotoAction} hasPhoto={!!view.teacher.photoFileId} />
          ) : undefined
        }
      />
      <TeacherProfileTabs user={user} view={view} teacherId={id} basePath={`/admin/teachers/${id}`} raw={raw} today={today} />
      {showSalary && <SalaryCard teacherId={id} rows={salaries} today={today} />}
    </>
  );
}

export default function TeacherDetailPage({ params, searchParams }: PageProps<"/admin/teachers/[id]">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
