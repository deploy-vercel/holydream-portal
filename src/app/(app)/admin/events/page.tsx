import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarClock, CalendarDays, DoorClosed, History } from "lucide-react";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { FilterForm } from "@/components/shared/filter-form";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { pickSession } from "@/features/academic/class-overview";
import { listSessions } from "@/features/academic/queries";
import { EventList } from "@/features/attendance/event-list";
import { EVENT_TYPE_META, eventPhase } from "@/features/attendance/event-meta";
import { listEvents } from "@/features/attendance/queries2";
import { EVENT_TYPES } from "@/features/attendance/schemas";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Academic events" };

type Search = Promise<{ session?: string | string[]; type?: string | string[]; when?: string | string[] }>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Content({ searchParams }: { searchParams: Search }) {
  await requirePermission("academic.sessions.manage");
  const raw = await searchParams;
  const [sessions, timezone] = await Promise.all([listSessions(), getTimezone()]);
  const session = pickSession(sessions, first(raw.session));
  const today = todayIn(timezone);
  const type = (EVENT_TYPES as readonly string[]).includes(first(raw.type)) ? first(raw.type) : "";
  const when = ["upcoming", "past"].includes(first(raw.when)) ? first(raw.when) : "";

  const all = session ? await listEvents(session.id) : [];
  const events = all
    .filter((e) => !type || e.eventType === type)
    .filter((e) => !when || (when === "upcoming" ? eventPhase(e.startDate, e.endDate, today) !== "past" : eventPhase(e.startDate, e.endDate, today) === "past"));

  const upcoming = all.filter((e) => eventPhase(e.startDate, e.endDate, today) !== "past").length;
  const closed = all.filter((e) => e.isSchoolClosed).length;
  const next = all.find((e) => eventPhase(e.startDate, e.endDate, today) !== "past");

  return (
    <>
      <PageHeader
        title="Academic events"
        description="Holidays, exams, meetings and school events for the session."
        breadcrumbs={[{ label: "Attendance" }, { label: "Events" }]}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Events this session" value={all.length} hint={session?.name ?? "No session"} icon={<CalendarDays />} />
        <StatCard label="Upcoming" value={upcoming} hint={next ? `Next: ${next.title}` : "Nothing scheduled"} icon={<CalendarClock />} tone="info" />
        <StatCard label="Completed" value={all.length - upcoming} hint="Already over" icon={<History />} tone="success" />
        <StatCard label="School closed" value={closed} hint="Days attendance is skipped" icon={<DoorClosed />} tone="danger" />
      </div>
      <FilterForm
        values={{ session: session?.id ?? "", type, when }}
        clearHref="/admin/events"
        fields={[
          { name: "session", label: "Session", type: "select", options: sessions.map((s) => ({ value: s.id, label: s.isCurrent ? `${s.name} (current)` : s.name })) },
          { name: "type", label: "Type", type: "select", allLabel: "All types", options: EVENT_TYPES.map((t) => ({ value: t, label: EVENT_TYPE_META[t].label })) },
          { name: "when", label: "When", type: "select", allLabel: "Any time", options: [{ value: "upcoming", label: "Upcoming and ongoing" }, { value: "past", label: "Past" }] },
        ]}
      />
      <EventList events={events} sessions={sessions} today={today} defaultSessionId={session?.id ?? ""} />
    </>
  );
}

export default function EventsPage({ searchParams }: PageProps<"/admin/events">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}