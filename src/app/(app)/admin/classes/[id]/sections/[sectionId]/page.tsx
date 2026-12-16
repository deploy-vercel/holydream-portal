import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { classDetail } from "@/features/academic/class-overview";
import { SectionBody } from "@/features/academic/section-body";
import { getSectionInfo } from "@/features/academic/section-queries";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Section detail" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Content({ params }: { params: Promise<{ id: string; sectionId: string }> }) {
  const user = await requirePermission("classes.manage");
  const { id, sectionId } = await params;
  if (!UUID.test(id) || !UUID.test(sectionId)) notFound();

  const info = await getSectionInfo(sectionId);
  if (!info || info.classId !== id) notFound();

  const today = todayIn(await getTimezone());
  const [detail, canOpenStudents, canOpenResults, canOpenTeacher, canEditTimetable] = await Promise.all([
    classDetail(info.classId, info.sessionId, today),
    can(user, "students.view"),
    can(user, "exams.manage"),
    can(user, "teachers.view"),
    can(user, "timetable.manage"),
  ]);

  return (
    <>
      <PageHeader
        title={`${info.className} · Section ${info.name}`}
        description="Students, timetable, results, attendance and notices for this section."
        breadcrumbs={[
          { label: "Academic" },
          { label: "Classes", href: `/admin/classes?session=${info.sessionId}` },
          { label: info.className, href: `/admin/classes/${info.classId}?session=${info.sessionId}` },
          { label: `Section ${info.name}` },
        ]}
      />
      <SectionBody
        info={info}
        today={today}
        detail={detail}
        canOpenStudents={canOpenStudents}
        canOpenResults={canOpenResults}
        canEditTimetable={canEditTimetable}
        teacherHref={canOpenTeacher && info.classTeacherId ? `/admin/teachers/${info.classTeacherId}` : null}
      />
    </>
  );
}

export default function SectionDetailPage({ params }: PageProps<"/admin/classes/[id]/sections/[sectionId]">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
