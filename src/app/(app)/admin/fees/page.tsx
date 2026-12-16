import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, BadgeDollarSign, CalendarDays, Percent, Wallet } from "lucide-react";
import { FilterForm } from "@/components/shared/filter-form";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { StatCard } from "@/components/shared/stat-card";
import { TabLinks } from "@/components/shared/tab-links";
import { Button } from "@/components/ui/button";
import { pickSession } from "@/features/academic/class-overview";
import { classOptions, listSessions } from "@/features/academic/queries";
import { FeeHeadsPanel } from "@/features/fees/fee-heads-panel";
import { DuesTable, PaymentsTable } from "@/features/fees/fee-tabs";
import { GenerateDuesDialog } from "@/features/fees/generate-dues-dialog";
import { dueRows, feeOverview, paymentRows } from "@/features/fees/overview-queries";
import { listFeeHeads, listFeeStructures } from "@/features/fees/queries";
import { StructuresPanel } from "@/features/fees/structures-panel";
import { can } from "@/lib/authorize";
import { todayIn } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Fee management" };

const TABS = ["setup", "dues", "payments"] as const;
type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = { setup: "Fee setup", dues: "Outstanding dues", payments: "Payments" };

type Search = Promise<{ tab?: string | string[]; session?: string | string[]; class?: string | string[]; overdue?: string | string[] }>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Content({ searchParams }: { searchParams: Search }) {
  const user = await requirePermission("fees.structure.manage");
  const raw = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(first(raw.tab)) ? (first(raw.tab) as Tab) : "setup";

  const [sessions, classes, heads, timezone, canCollect, canVoid] = await Promise.all([
    listSessions(),
    classOptions(),
    listFeeHeads(),
    getTimezone(),
    can(user, "fees.collect"),
    can(user, "payments.correct"),
  ]);
  const session = pickSession(sessions, first(raw.session));
  const today = todayIn(timezone);
  const classId = classes.some((c) => c.id === first(raw.class)) ? first(raw.class) : "";
  const overdueOnly = first(raw.overdue) === "1";

  const overview = await feeOverview(today, session?.id ?? null);
  const delta = Number(overview.collectedThisMonth) - Number(overview.collectedLastMonth);
  const href = (t: Tab) => `/admin/fees?tab=${t}${session ? `&session=${session.id}` : ""}`;

  return (
    <>
      <PageHeader
        title="Fee management"
        description="Set what each class pays, bill the month, and see who still owes."
        breadcrumbs={[{ label: "Fees" }, { label: "Fee management" }]}
        actions={
          <>
            {canCollect && session && <GenerateDuesDialog sessionId={session.id} sessionName={session.name} classes={classes} defaultMonth={today.slice(0, 7)} />}
            {canCollect && <Button nativeButton={false} render={<Link href="/admin/fees/collect" />}><BadgeDollarSign className="size-4" aria-hidden /> Collect payment</Button>}
          </>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Collected this month"
          value={formatMoney(overview.collectedThisMonth)}
          hint={delta === 0 ? "Same as last month" : `${delta > 0 ? "+" : "-"}${formatMoney(Math.abs(delta))} vs last month`}
          icon={<Wallet />}
          tone="success"
        />
        <StatCard label="Outstanding" value={formatMoney(overview.outstanding)} hint={`${overview.openItems} open fee items`} icon={<CalendarDays />} tone="warning" href={href("dues")} />
        <StatCard label="Overdue" value={formatMoney(overview.overdue)} hint={`${overview.overdueItems} items past their due date`} icon={<AlertTriangle />} tone="danger" href={`${href("dues")}&overdue=1`} />
        <StatCard label="Collection rate" value={overview.collectionRate === null ? "-" : `${overview.collectionRate}%`} hint={session ? `Of everything billed in ${session.name}` : "No session"} icon={<Percent />} />
      </div>

      <TabLinks label="Fee sections" active={tab} items={TABS.map((k) => ({ key: k, label: LABEL[k], href: href(k) }))} />

      {tab === "setup" && (
        <div className="space-y-5">
          {session && <FilterForm values={{ session: session.id }} hidden={{ tab: "setup" }} fields={[{ name: "session", label: "Session", type: "select", options: sessions.map((s) => ({ value: s.id, label: s.isCurrent ? `${s.name} (current)` : s.name })) }]} />}
          <FeeHeadsPanel heads={heads} canManage />
          {session && (
            <StructuresPanel
              structures={(await listFeeStructures(session.id)).map((s) => ({ id: s.id, classId: s.classId, className: s.className, feeHeadId: s.feeHeadId, feeHeadName: s.feeHeadName, amount: s.amount, dueDay: s.dueDay }))}
              heads={heads}
              classes={classes}
              sessionId={session.id}
              sessionName={session.name}
              canManage
            />
          )}
        </div>
      )}

      {tab === "dues" && session && (
        <>
          <FilterForm
            values={{ class: classId, overdue: overdueOnly ? "1" : "" }}
            hidden={{ tab: "dues", session: session.id }}
            clearHref={href("dues")}
            fields={[
              { name: "class", label: "Class", type: "select", allLabel: "All classes", options: classes.map((c) => ({ value: c.id, label: c.name })) },
              { name: "overdue", label: "Show", type: "select", allLabel: "All outstanding", options: [{ value: "1", label: "Overdue only" }] },
            ]}
          />
          <DuesTable rows={await dueRows(session.id, classId || undefined, overdueOnly, today)} today={today} />
        </>
      )}

      {tab === "payments" && (
        <>
          <p className="mb-3 text-sm text-muted-foreground">The latest 100 receipts, newest first.</p>
          <PaymentsTable rows={await paymentRows({ limit: 100 })} canVoid={canVoid} />
        </>
      )}
    </>
  );
}

export default function FeesPage({ searchParams }: PageProps<"/admin/fees">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}