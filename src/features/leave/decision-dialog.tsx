"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Undo, XCircle } from "lucide-react";
import { toast } from "sonner";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/dates";
import { cancelLeaveAction, decideLeaveAction, revokeLeaveAction } from "./actions-decide";
import { InsightChips } from "./insight-chips";
import { DateRange } from "./leave-ui";
import type { LeaveItem } from "./types";

export type DecisionMode = "approve" | "reject" | "revoke" | "cancel";

const COPY: Record<DecisionMode, { title: string; tone: string; button: string; destructive: boolean; noteLabel: string; noteRequired: boolean; blurb: (i: LeaveItem) => string }> = {
  approve: {
    title: "Approve leave",
    tone: "from-emerald-500 to-green-600",
    button: "Approve",
    destructive: false,
    noteLabel: "Note (optional)",
    noteRequired: false,
    blurb: (i) =>
      i.kind === "student"
        ? "Attendance is marked as leave for these school days. Days already marked present stay as they are."
        : "Their staff attendance is marked as leave for these school days. Days already marked present stay as they are.",
  },
  reject: {
    title: "Reject leave",
    tone: "from-rose-500 to-red-600",
    button: "Reject",
    destructive: true,
    noteLabel: "Why is it rejected?",
    noteRequired: true,
    blurb: () => "They will see your reason.",
  },
  revoke: {
    title: "Revoke approved leave",
    tone: "from-amber-500 to-orange-600",
    button: "Revoke leave",
    destructive: true,
    noteLabel: "Why is it revoked?",
    noteRequired: true,
    blurb: () => "The leave attendance it created is taken back: days that were absent return to absent, days it added are removed.",
  },
  cancel: {
    title: "Cancel this request",
    tone: "from-slate-500 to-slate-600",
    button: "Cancel request",
    destructive: true,
    noteLabel: "",
    noteRequired: false,
    blurb: () => "The request is withdrawn. You can send a new one any time.",
  },
};

/** One dialog for every decision, so approving, rejecting, revoking and cancelling look and behave the same. */
export function DecisionDialog({ item, mode, onClose }: { item: LeaveItem | null; mode: DecisionMode; onClose: () => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const copy = COPY[mode];
  const needsNote = mode !== "cancel";
  const noteOk = !copy.noteRequired || note.trim().length >= 3;

  function close() {
    setNote("");
    setError(null);
    onClose();
  }

  function run() {
    if (!item) return;
    setError(null);
    startTransition(async () => {
      const text = note.trim() || undefined;
      const r =
        mode === "cancel"
          ? await cancelLeaveAction({ id: item.id })
          : mode === "revoke"
            ? await revokeLeaveAction({ id: item.id, note: text ?? "" })
            : await decideLeaveAction({ id: item.id, decision: mode === "approve" ? "approved" : "rejected", note: text });
      if (!r.ok) {
        setError(r.message);
        return;
      }
      const data = r.data as { created?: number; converted?: number };
      const synced = (data.created ?? 0) + (data.converted ?? 0);
      toast.success(
        mode === "approve"
          ? synced > 0
            ? `Approved. ${synced} attendance ${synced === 1 ? "day" : "days"} marked as leave.`
            : "Approved. Attendance will show leave as each day arrives."
          : mode === "reject"
            ? "Request rejected"
            : mode === "revoke"
              ? "Leave revoked and attendance restored"
              : "Request cancelled",
      );
      close();
    });
  }

  const Icon = mode === "approve" ? CheckCircle2 : mode === "revoke" ? Undo : XCircle;
  return (
    <FormDialog
      open={!!item}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title={copy.title}
      description={item ? `${item.name} · ${formatDate(item.fromDate)}${item.toDate !== item.fromDate ? ` to ${formatDate(item.toDate)}` : ""}` : undefined}
      icon={<Icon aria-hidden />}
      tone={copy.tone}
    >
      {item && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border bg-muted/30 p-3 text-sm">
            <DateRange from={item.fromDate} to={item.toDate} schoolDays={item.schoolDays} />
            {item.reason && <p className="text-muted-foreground">&ldquo;{item.reason}&rdquo;</p>}
            {item.insight && mode === "approve" && <InsightChips insight={item.insight} kind={item.kind} />}
          </div>
          <p className="text-sm text-muted-foreground">{copy.blurb(item)}</p>
          {needsNote && (
            <div className="space-y-1.5">
              <Label htmlFor="decision-note">{copy.noteLabel}</Label>
              <Textarea id="decision-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={close} disabled={pending}>
              Back
            </Button>
            <Button variant={copy.destructive ? "destructive" : "default"} onClick={run} disabled={pending || !noteOk}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              {copy.button}
            </Button>
          </div>
        </div>
      )}
    </FormDialog>
  );
}
