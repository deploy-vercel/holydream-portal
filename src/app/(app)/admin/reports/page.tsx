import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarCheck, ClipboardList, Users, Wallet } from "lucide-react";
import { FilterForm } from "@/components/shared/filter-form";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { StatCard } from "@/components/shared/stat-card";
import { TabLinks } from "@/components/shared/tab-links";
import { pickSession } from "@/features/academic/class-overview";
import { classOptions, listSessions, sectionOptions } from "@/features/academic/queries";
import { PrintButton } from "@/features/results/print-button";
import { attendanceReport, classListReport, feeCollectionReport } from "@/features/reports/queries";
import { averageAttendance, collectedByMethod, completedTotal } from "@/features/reports/report-math";
import { AttendanceTable, ClassListTable, FeeCollectionTable } from "@/features/reports/reports-tables";
import { addDays, formatDate, todayIn } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";
import { isValidIsoDate } from "@/lib/validators";

export const metadata: Metadata = { title: "Reports" };

const TABS = ["class", "attendance", "fees"] as const;
type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = { class: "Class list", attendance: "Attendance", fees: "Fee collection" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
type Search = Promise<Record<string, string | string[] | undefined>>;

async function Content({ searchParams }: { searchParams: Search }) {
  await requirePermission("reports.view");
  const raw = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(first(raw.tab)) ? (first(raw.tab) as Tab) : "class";

  const [sessions, classes, timezone] = await Promise.all([listSessions(), classOptions(), getTimezone()]);
  const session = pickSession(sessions, first(raw.session));
  const today = todayIn(timezone);
  const sections = session ? await sectionOptions(session.id) : [];
  const base = `/admin/reports`;
  const sessionOptions = sessions.map((s) => ({ value: s.id, label: s.isCurrent ? `${s.name} (current)` : s.name }));

  let body: React.ReactNode = null;
  let tiles: React.ReactNode = null;
  let filters: React.ReactNode = null;
  let heading = "";

  if (tab === "class" && session) {
    const classId = classes.some((c) => c.id === first(raw.class)) ? first(raw.class) : "";
    const rows = await classListReport(session.id, classId || undefined);
    heading = `Class list · ${session.name}`;
    tiles = <StatCard label="Students" value={rows.length} hint={classId ? classes.find((c) => c.id === classId)?.name : "All classes"} icon={<Users />} />;
    filters = (
      <FilterForm
        values={{ session: session.id, class: classId }}
        hidden={{ tab }}
        clearHref={`${base}?tab=class`}
        fields={[
          { name: "session", label: "Session", type: "select", options: sessionOptions },
          { name: "class", label: "Class", type: "select", allLabel: "All classes", options: classes.map((c) => ({ value: c.id, label: c.name })) },
        ]}
      />
    );
    body = <ClassListTable rows={rows} />;
  }

  if (tab === "attendance" && session) {
    const sectionId = sections.some((s) => s.id === first(raw.section)) ? first(raw.section) : (sections[0]?.id ?? "");
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(first(raw.month)) ? first(raw.month) : today.slice(0, 7);
    const rows = sectionId ? await attendanceReport(sectionId, month) : [];
    const avg = averageAttendance(rows);
    heading = `Attendance · ${sections.find((s) => s.id === sectionId)?.label ?? ""} · ${month}`;
    tiles = (
      <>
        <StatCard label="Students" value={rows.length} hint={sections.find((s) => s.id === sectionId)?.label} icon={<Users />} />
        <StatCard label="Average attendance" value={avg === null ? "-" : `${avg}%`} hint={avg === null ? "No attendance recorded this month" : "Present or late, over recorded days"} icon={<CalendarCheck />} tone={avg === null ? "default" : avg >= 90 ? "success" : avg >= 75 ? "warning" : "danger"} />
        <StatCard label="Below 75%" value={rows.filter((r) => r.total > 0 && ((r.present + r.late) / r.total) * 100 < 75).length} hint="Students to follow up" icon={<ClipboardList />} tone="danger" />
      </>
    );
    filters = (
      <FilterForm
        values={{ session: session.id, section: sectionId, month }}
        hidden={{ tab }}
        fields={[
          { name: "session", label: "Session", type: "select", options: sessionOptions },
          { name: "section", label: "Section", type: "select", options: sections.map((s) => ({ value: s.id, label: s.label })) },
          { name: "month", label: "Month", type: "month" },
        ]}
      />
    );
    body = <AttendanceTable rows={rows} />;
  }

  if (tab === "fees") {
    const fromRaw = first(raw.from);
    const toRaw = first(raw.to);
    const to = isValidIsoDate(toRaw) ? toRaw : today;
    const from = isValidIsoDate(fromRaw) ? fromRaw : addDays(to, -30);
    const [lo, hi] = from <= to ? [from, to] : [to, from];
    const rows = await feeCollectionReport(lo, hi);
    const methods = collectedByMethod(rows);
    heading = `Fee collection · ${formatDate(lo)} to ${formatDate(hi)}`;
    tiles = (
      <>
        <StatCard label="Collected" value={formatMoney(completedTotal(rows))} hint={`${rows.filter((r) => r.status === "completed").length} receipts`} icon={<Wallet />} tone="success" />
        {methods.slice(0, 2).map((m) => <StatCard key={m.method} label={m.method} value={formatMoney(m.total)} hint={`${m.count} payments`} icon={<Wallet />} />)}
        {rows.some((r) => r.status === "voided") && <StatCard label="Voided" value={rows.filter((r) => r.status === "voided").length} hint="Not counted in totals" icon={<ClipboardList />} tone="danger" />}
      </>
    );
    filters = (
      <FilterForm
        values={{ from: lo, to: hi }}
        hidden={{ tab }}
        clearHref={`${base}?tab=fees`}
        fields={[{ name: "from", label: "From", type: "date" }, { name: "to", label: "To", type: "date" }]}
      />
    );
    body = <FeeCollectionTable rows={rows} />;
  }

  return (
    <>
      <PageHeader title="Reports" description="Class lists, attendance and fee collection. Change the filters, then print or save as PDF." breadcrumbs={[{ label: "Reports & Docs" }, { label: "Reports" }]} actions={<PrintButton />} />
      <TabLinks label="Reports" active={tab} items={TABS.map((k) => ({ key: k, label: LABEL[k], href: `${base}?tab=${k}` }))} />
      {filters}
      {tiles && <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{tiles}</div>}
      <div className="print-area">
        {heading && <h2 className="print-only mb-3 text-lg font-semibold">{heading}</h2>}
        {body}
      </div>
    </>
  );
}

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}