import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { MarksGrid } from "@/features/exams/marks-grid";
import { OpenExamCard } from "@/features/exams/open-exam-card";
import { listMarksEntryExamClasses, marksGridData } from "@/features/exams/queries";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";
import { UUID_PATTERN } from "@/lib/validators";

export const metadata: Metadata = { title: "Enter marks" };

type Search = Promise<{ examClass?: string | string[] }>;

async function Content({ searchParams }: { searchParams: Search }) {
  const user = await requirePermission("marks.enter");
  const raw = (await searchParams).examClass;
  const examClass = Array.isArray(raw) ? raw[0] : raw;

  if (examClass) {
    if (!UUID_PATTERN.test(examClass)) notFound();
    const data = await marksGridData(examClass, user);
    if (!data) notFound();
    return (
      <>
        <PageHeader
          title="Enter marks"
          description={`${data.examName} · ${data.className}`}
          breadcrumbs={[{ label: "Marks", href: "/teacher/marks" }, { label: data.className }]}
          actions={<Button variant="outline" size="sm" nativeButton={false} render={<Link href="/teacher/marks" />}><ArrowLeft aria-hidden /> All exams</Button>}
        />
        <MarksGrid data={data} />
      </>
    );
  }

  const [open, timezone] = await Promise.all([listMarksEntryExamClasses(user), getTimezone()]);
  const today = todayIn(timezone);
  return (
    <>
      <PageHeader title="Enter marks" description="Choose an exam to enter marks for." breadcrumbs={[{ label: "Marks" }]} />
      {open.length === 0 ? (
        <EmptyState
          icon={<ClipboardList />}
          title="No exams are open for marks entry"
          description="When an admin opens marks entry for a class you teach, it will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {open.map((ec) => <OpenExamCard key={ec.id} ec={ec} today={today} />)}
        </div>
      )}
    </>
  );
}

export default function MarksPage({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={<FormSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}
