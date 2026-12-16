"use client";

import { CheckCircle2, MessageSquareText, Undo, XCircle, X } from "lucide-react";
import { PersonPhoto } from "@/components/shared/person-photo";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { InsightChips } from "./insight-chips";
import { DateRange, KindChip, LeaveStatus, LeaveTypeChip } from "./leave-ui";
import type { LeaveItem } from "./types";
import type { DecisionMode } from "./decision-dialog";

const EDGE: Record<string, string> = {
  pending: "before:bg-warning",
  approved: "before:bg-success",
  rejected: "before:bg-destructive",
  revoked: "before:bg-destructive",
  cancelled: "before:bg-muted-foreground/40",
};

/** One request: who, when, why, what happened, and only the buttons this person is allowed to press. */
export function LeaveCard({ item, showPerson, onAct }: { item: LeaveItem; showPerson: boolean; onAct: (item: LeaveItem, mode: DecisionMode) => void }) {
  const place = item.kind === "student" ? [item.className && `${item.className}${item.sectionName ? ` · ${item.sectionName}` : ""}`, item.rollNo && `Roll ${item.rollNo}`].filter(Boolean).join(" · ") : null;
  return (
    <li
      className={cn(
        "panel-shadow relative overflow-hidden rounded-2xl border bg-card p-4 pl-5 animate-in fade-in slide-in-from-bottom-1 duration-500",
        "before:absolute before:inset-y-0 before:left-0 before:w-1",
        EDGE[item.status] ?? EDGE.cancelled,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {showPerson && <PersonPhoto name={item.name} fileId={item.photoFileId} />}
          <div className="min-w-0 leading-tight">
            {showPerson && (
              <p className="flex flex-wrap items-center gap-2">
                <span className="truncate font-semibold">{item.name}</span>
                <KindChip kind={item.kind} />
                {item.mine && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">You</span>}
              </p>
            )}
            {showPerson && (place || item.code) && <p className="truncate text-xs text-muted-foreground">{[place, item.code].filter(Boolean).join(" · ")}</p>}
            {!showPerson && (
              <p className="flex items-center gap-2">
                <LeaveTypeChip type={item.leaveType} kind={item.kind} />
                <span className="text-xs text-muted-foreground">Sent {formatDate(item.createdAt.slice(0, 10))}</span>
              </p>
            )}
          </div>
        </div>
        <LeaveStatus status={item.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <DateRange from={item.fromDate} to={item.toDate} schoolDays={item.schoolDays} />
        {showPerson && <LeaveTypeChip type={item.leaveType} kind={item.kind} />}
      </div>

      {item.reason && <p className="mt-2 text-sm text-muted-foreground">&ldquo;{item.reason}&rdquo;</p>}

      {item.insight && item.canDecide && (
        <div className="mt-3">
          <InsightChips insight={item.insight} kind={item.kind} />
        </div>
      )}

      {item.decidedByName && item.status !== "pending" && (
        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <MessageSquareText className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            {item.status === "cancelled" && !item.canRevoke ? "Cancelled" : item.status === "rejected" ? "Rejected" : item.status === "revoked" ? "Revoked" : "Approved"} by{" "}
            <strong className="font-medium text-foreground">{item.decidedByName}</strong>
            {item.decidedAt && ` on ${formatDate(item.decidedAt.slice(0, 10))}`}
            {item.decisionNote && <> &mdash; {item.decisionNote}</>}
          </span>
        </p>
      )}

      {(item.canDecide || item.canRevoke || item.canCancel) && (
        <div className="mt-3 flex flex-wrap justify-end gap-2 border-t pt-3">
          {item.canDecide && (
            <>
              <Button size="sm" variant="outline" onClick={() => onAct(item, "reject")}>
                <XCircle aria-hidden /> Reject
              </Button>
              <Button size="sm" onClick={() => onAct(item, "approve")}>
                <CheckCircle2 aria-hidden /> Approve
              </Button>
            </>
          )}
          {item.canRevoke && (
            <Button size="sm" variant="outline" onClick={() => onAct(item, "revoke")}>
              <Undo aria-hidden /> Revoke
            </Button>
          )}
          {item.canCancel && !item.canDecide && (
            <Button size="sm" variant="ghost" onClick={() => onAct(item, "cancel")}>
              <X aria-hidden /> Cancel request
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
