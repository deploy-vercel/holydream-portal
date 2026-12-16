"use client";

import { DoorClosed, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { deleteEventAction } from "./actions2";
import { EVENT_TYPE_META, FALLBACK_EVENT_META, eventPhase, relativeStart } from "./event-meta";
import type { listEvents } from "./queries2";

export type EventRow = Awaited<ReturnType<typeof listEvents>>[number];

const PHASE_CHIP: Record<string, string> = {
  ongoing: "bg-success/15 text-success",
  upcoming: "bg-info/15 text-info",
  past: "bg-muted text-muted-foreground",
};

function dateRange(e: EventRow): string {
  return e.startDate === e.endDate ? formatDate(e.startDate) : `${formatDate(e.startDate)} – ${formatDate(e.endDate)}`;
}

/** One event on the timeline: type tile, dates, how far away it is, and edit / delete. */
export function EventCard({ event: e, today, onEdit }: { event: EventRow; today: string; onEdit: () => void }) {
  const meta = EVENT_TYPE_META[e.eventType] ?? FALLBACK_EVENT_META;
  const phase = eventPhase(e.startDate, e.endDate, today);
  return (
    <li className={cn("panel-shadow flex gap-3 rounded-2xl border bg-card p-3.5", phase === "past" && "opacity-70")}>
      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md [&_svg]:size-5", meta.tile)}>{meta.icon}</span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate font-semibold">{e.title}</h3>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", meta.chip)}>{meta.label}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", PHASE_CHIP[phase])}>{relativeStart(e.startDate, e.endDate, today)}</span>
        </div>
        <p className="tabular text-sm text-muted-foreground">{dateRange(e)}</p>
        {e.description && <p className="line-clamp-2 text-sm text-muted-foreground">{e.description}</p>}
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          <span>{e.sessionName}</span>
          {e.isSchoolClosed && (
            <span className="inline-flex items-center gap-1 font-medium text-destructive"><DoorClosed className="size-3" aria-hidden /> School closed</span>
          )}
        </p>
      </div>
      <div className="no-print flex shrink-0 flex-col">
        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${e.title}`} onClick={onEdit}><Pencil className="size-3.5" /></Button>
        <ConfirmDialog
          trigger={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${e.title}`}><Trash2 className="size-3.5 text-destructive" /></Button>}
          title={`Delete "${e.title}"?`}
          description="It is removed from the calendar and the dashboards."
          confirmLabel="Delete event"
          destructive
          onConfirm={async () => {
            const r = await deleteEventAction({ id: e.id });
            if (!r.ok) return r.message;
            toast.success("Event deleted");
          }}
        />
      </div>
    </li>
  );
}
