"use client";

import { useMemo, useState } from "react";
import { CalendarOff, CircleCheckBig } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { DecisionDialog, type DecisionMode } from "./decision-dialog";
import { LeaveCard } from "./leave-card";
import type { LeaveInsight, LeaveItem, LeaveView } from "./types";

const EMPTY: Record<LeaveView, { title: string; hint: string }> = {
  pending: { title: "Nothing waiting for a decision", hint: "New requests show up here the moment they are sent." },
  active: { title: "Nobody is on leave right now", hint: "Approved leave that is current or coming up appears here." },
  history: { title: "No past requests yet", hint: "Finished, rejected and cancelled requests are kept here." },
  all: { title: "No leave requests yet", hint: "Requests will appear here once someone sends one." },
};

/** The cards, plus the single decision dialog they all open. Insights arrive as a plain object so the list stays serialisable. */
export function LeaveList({
  items,
  insights,
  view,
  showPerson,
  emptyAction,
}: {
  items: LeaveItem[];
  insights: Record<string, LeaveInsight>;
  view: LeaveView;
  showPerson: boolean;
  emptyAction?: React.ReactNode;
}) {
  const [target, setTarget] = useState<{ item: LeaveItem; mode: DecisionMode } | null>(null);
  const withInsight = useMemo(() => items.map((i) => (insights[i.id] ? { ...i, insight: insights[i.id] } : i)), [items, insights]);

  if (items.length === 0) {
    const copy = EMPTY[view];
    return (
      <EmptyState
        icon={view === "pending" ? <CircleCheckBig aria-hidden /> : <CalendarOff aria-hidden />}
        title={copy.title}
        description={copy.hint}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {withInsight.map((item) => (
          <LeaveCard key={item.id} item={item} showPerson={showPerson} onAct={(i, mode) => setTarget({ item: i, mode })} />
        ))}
      </ul>
      <DecisionDialog item={target?.item ?? null} mode={target?.mode ?? "approve"} onClose={() => setTarget(null)} />
    </>
  );
}
