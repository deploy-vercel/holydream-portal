"use client";

import { useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { EventCard, type EventRow } from "./event-card";
import { EventForm } from "./event-form";
import { monthKey } from "./event-meta";
import type { listSessions } from "@/features/academic/queries";

function monthHeading(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/** Events grouped by month as a timeline. The filters live in the URL; this renders what the server chose. */
export function EventList({
  events,
  sessions,
  today,
  defaultSessionId,
}: {
  events: EventRow[];
  sessions: Awaited<ReturnType<typeof listSessions>>;
  today: string;
  defaultSessionId: string;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);

  const months = [...new Set(events.map((e) => monthKey(e.startDate)))];
  const openNew = () => { setEditing(null); setOpen(true); };
  const newButton = <Button onClick={openNew}><Plus className="size-4" aria-hidden /> New event</Button>;

  return (
    <div className="space-y-6">
      <div className="no-print flex justify-end">{newButton}</div>

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays aria-hidden />}
          title="No events found"
          description="Add holidays, exams and school events so everyone can plan ahead. Days marked as school closed are skipped by attendance."
          action={newButton}
        />
      ) : (
        months.map((m) => (
          <section key={m} aria-labelledby={`month-${m}`} className="space-y-3">
            <h2 id={`month-${m}`} className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <span aria-hidden className="h-4 w-1 rounded-full bg-primary" /> {monthHeading(m)}
            </h2>
            <ul className="grid gap-3 lg:grid-cols-2">
              {events.filter((e) => monthKey(e.startDate) === m).map((e) => (
                <EventCard key={e.id} event={e} today={today} onEdit={() => { setEditing(e); setOpen(true); }} />
              ))}
            </ul>
          </section>
        ))
      )}

      <FormDialog
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        title={editing ? "Edit event" : "New event"}
        description="Holidays, exams and school events on the calendar."
        icon={<CalendarDays aria-hidden />}
        tone="from-rose-500 to-pink-600"
      >
        <EventForm key={editing?.id ?? "new"} sessions={sessions} existing={editing} defaultSessionId={defaultSessionId} onDone={() => setOpen(false)} />
      </FormDialog>
    </div>
  );
}
