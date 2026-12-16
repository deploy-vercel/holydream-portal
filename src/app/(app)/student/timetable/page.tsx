import type { Metadata } from "next";
import { Suspense } from "react";
import { and, eq } from "drizzle-orm";
import { PageHeader } from "@/components/shared/page-header";
import { TableSkeleton } from "@/components/shared/skeletons";
import { db } from "@/db/client";
import { studentEnrollments } from "@/db/schema";
import { studentIdForUser } from "@/features/students/own";
import { sectionEntries } from "@/features/timetable/queries";
import { WeekView } from "@/features/timetable/week-view";
import { getCurrentSession } from "@/lib/school";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "My timetable" };

async function Content() {
  const user = await requirePermission("timetable.view");
  const session = await getCurrentSession();
  const studentId = await studentIdForUser(user.id);
  if (!studentId || !session) {
    return <PageHeader title="My timetable" description="Not available." breadcrumbs={[{ label: "Timetable" }]} />;
  }

  const [enrollment] = await db
    .select({ sectionId: studentEnrollments.sectionId })
    .from(studentEnrollments)
    .where(and(eq(studentEnrollments.studentId, studentId), eq(studentEnrollments.sessionId, session.id), eq(studentEnrollments.status, "active")))
    .limit(1);
  if (!enrollment) {
    return <PageHeader title="My timetable" description="You are not enrolled in the current session." breadcrumbs={[{ label: "Timetable" }]} />;
  }

  const entries = await sectionEntries(session.id, enrollment.sectionId);
  return (
    <>
      <PageHeader title="My timetable" description={`Weekly class routine · ${session.name}`} breadcrumbs={[{ label: "Timetable" }]} />
      <WeekView entries={entries} audience="section" />
    </>
  );
}

export default function StudentTimetablePage() {
  return <Suspense fallback={<TableSkeleton />}><Content /></Suspense>;
}