import type { Metadata } from "next";
import { Suspense } from "react";
import { Archive, FileEdit, Megaphone, Radio } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { StatCard } from "@/components/shared/stat-card";
import { TabLinks } from "@/components/shared/tab-links";
import { classOptions } from "@/features/academic/queries";
import { NoticeBoard } from "@/features/notices/notice-board";
import { listNoticeViews, sectionChoices } from "@/features/notices/queries";
import { NOTICE_STATUS_TABS, isExpired, isScheduled, type NoticeStatusTab } from "@/features/notices/types";
import { requirePermission } from "@/lib/guards";
import { getCurrentSession } from "@/lib/school";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Notices" };

const TAB_LABEL: Record<NoticeStatusTab, string> = { all: "All", published: "Published", draft: "Drafts", archived: "Archived" };

async function Content({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  await requirePermission("notices.manage");
  const raw = (await searchParams).status;
  const asked = Array.isArray(raw) ? raw[0] : raw;
  const tab: NoticeStatusTab = (NOTICE_STATUS_TABS as readonly string[]).includes(asked ?? "") ? (asked as NoticeStatusTab) : "all";

  const [session, notices, classes, timezone] = await Promise.all([getCurrentSession(), listNoticeViews(), classOptions(), getTimezone()]);
  const sections = session ? await sectionChoices(session.id) : [];
  const now = new Date();

  const live = notices.filter((n) => n.status === "published" && !isExpired(n, now) && !isScheduled(n, now)).length;
  const counts: Record<NoticeStatusTab, number> = {
    all: notices.length,
    published: notices.filter((n) => n.status === "published").length,
    draft: notices.filter((n) => n.status === "draft").length,
    archived: notices.filter((n) => n.status === "archived").length,
  };
  const shown = tab === "all" ? notices : notices.filter((n) => n.status === tab);

  return (
    <>
      <PageHeader
        title="Notices"
        description="Write notices, choose exactly who sees them, and control when they appear."
        breadcrumbs={[{ label: "Communication" }, { label: "Notices" }]}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visible now" value={live} hint="Published and inside their window" icon={<Radio />} tone="success" />
        <StatCard label="Drafts" value={counts.draft} hint="Waiting to be published" icon={<FileEdit />} tone="warning" />
        <StatCard label="Archived" value={counts.archived} hint="Kept for reference" icon={<Archive />} tone="info" />
        <StatCard label="All notices" value={counts.all} hint="Including drafts and archived" icon={<Megaphone />} />
      </div>
      <TabLinks
        label="Notice status"
        active={tab}
        items={NOTICE_STATUS_TABS.map((k) => ({ key: k, label: TAB_LABEL[k], count: counts[k], href: k === "all" ? "/admin/notices" : `/admin/notices?status=${k}` }))}
      />
      <NoticeBoard notices={shown} tab={tab} classes={classes} sections={sections} timezone={timezone} nowIso={now.toISOString()} />
    </>
  );
}

export default function NoticesPage({ searchParams }: PageProps<"/admin/notices">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}