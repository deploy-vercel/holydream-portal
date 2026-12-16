import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { SessionSwitcher } from "@/features/academic/class-bits";
import { ClassDetailView } from "@/features/academic/class-detail";
import { ClassHero } from "@/features/academic/class-hero";
import { classDetail, pickSession } from "@/features/academic/class-overview";
import { classOptions, getClass, listSessions } from "@/features/academic/queries";
import { teacherOptions } from "@/features/academic/queries2";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Class detail" };

type Params = Promise<{ id: string }>;
type Search = Promise<{ session?: string | string[] }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Content({ params, searchParams }: { params: Params; searchParams: Search }) {
  const user = await requirePermission("classes.manage");
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const raw = (await searchParams).session;
  const requested = Array.isArray(raw) ? raw[0] : raw;

  const [cls, sessions, classes, timezone] = await Promise.all([getClass(id), listSessions(), classOptions(), getTimezone()]);
  if (!cls) notFound();
  const session = pickSession(sessions, requested);
  if (!session) notFound();

  const [promotesTo, detail, teachers, canSections, canSubjects, canAssign] = await Promise.all([
    cls.promotesToClassId ? getClass(cls.promotesToClassId) : Promise.resolve(null),
    classDetail(cls.id, session.id, todayIn(timezone)),
    teacherOptions(),
    can(user, "sections.manage"),
    can(user, "subjects.manage"),
    can(user, "assignments.manage"),
  ]);

  return (
    <>
      <PageHeader
        title={cls.name}
        description="Sections, subjects and subject teachers for this class."
        breadcrumbs={[
          { label: "Academic" },
          { label: "Classes", href: `/admin/classes?session=${session.id}` },
          { label: cls.name },
        ]}
        actions={<SessionSwitcher sessions={sessions} value={session.id} />}
      />
      <ClassHero
        cls={{ name: cls.name, code: cls.code, levelOrder: cls.levelOrder, isActive: cls.isActive, promotesToName: promotesTo?.name ?? null, promotesToId: promotesTo?.id ?? null }}
        sessionName={session.name}
        sessionId={session.id}
        detail={detail}
      />
      <ClassDetailView
        classId={cls.id}
        className={cls.name}
        levelOrder={cls.levelOrder}
        sessionId={session.id}
        detail={detail}
        sessions={sessions}
        classes={classes}
        teachers={teachers}
        canManageSections={canSections}
        canManageSubjects={canSubjects}
        canAssign={canAssign}
      />
    </>
  );
}

export default function ClassDetailPage({ params, searchParams }: PageProps<"/admin/classes/[id]">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
