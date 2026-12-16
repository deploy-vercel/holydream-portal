import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { TableSkeleton } from "@/components/shared/skeletons";
import { getTeacherByUserId } from "@/features/dashboard/teacher-queries";
import { teacherEntries } from "@/features/timetable/queries";
import { WeekView } from "@/features/timetable/week-view";
import { getCurrentSession } from "@/lib/school";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "My timetable" };

async function Content() {
  const user = await requirePermission("timetable.view");
  const [session, teacher] = await Promise.all([getCurrentSession(), getTeacherByUserId(user.id)]);
  if (!teacher || !session) {
    return <PageHeader title="My timetable" description="Not available." breadcrumbs={[{ label: "Timetable" }]} />;
  }
  const entries = await teacherEntries(session.id, teacher.id);
  return (
    <>
      <PageHeader title="My timetable" description={`Weekly teaching schedule · ${session.name}`} breadcrumbs={[{ label: "Timetable" }]} />
      <WeekView entries={entries} audience="teacher" />
    </>
  );
}

export default function TeacherTimetablePage() {
  return <Suspense fallback={<TableSkeleton />}><Content /></Suspense>;
}