"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ATTENDANCE_STATUSES } from "./schemas";
import { STATUS_META, StatusPill, StatusSegmented, type StatusKey } from "./attendance-ui";

const OPTIONS = ATTENDANCE_STATUSES as readonly StatusKey[];
const MIN_REASON = 5;

export interface CorrectionTarget { attendanceId: string; name: string; current: StatusKey }

/** Asks for the new status and a reason; replaces the old browser prompt. */
export function CorrectionDialog({
  target,
  pending,
  onCancel,
  onConfirm,
}: {
  target: CorrectionTarget | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (attendanceId: string, status: StatusKey, reason: string) => void;
}) {
  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open && !pending) onCancel(); }}>
      <DialogContent>
        {/* Keyed on the record so the form starts fresh each time it opens. */}
        {target && <CorrectionForm key={target.attendanceId} target={target} pending={pending} onCancel={onCancel} onConfirm={onConfirm} />}
      </DialogContent>
    </Dialog>
  );
}

function CorrectionForm({
  target,
  pending,
  onCancel,
  onConfirm,
}: {
  target: CorrectionTarget;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (attendanceId: string, status: StatusKey, reason: string) => void;
}) {
  const [status, setStatus] = useState<StatusKey>(target.current);
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const valid = status !== target.current && trimmed.length >= MIN_REASON;
  return (
    <>
      <DialogHeader>
        <DialogTitle>Correct attendance</DialogTitle>
        <DialogDescription>
          {target.name} is currently marked <StatusPill status={target.current} />. Corrections are recorded in the audit trail.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>New status</Label>
          <div className="overflow-x-auto"><StatusSegmented label="New status" value={status} options={OPTIONS} onChange={setStatus} disabled={pending} /></div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="correction-reason">Reason</Label>
          <Textarea
            id="correction-reason"
            value={reason}
            maxLength={500}
            disabled={pending}
            placeholder="Why is this being changed? (at least 5 characters)"
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button disabled={!valid || pending} onClick={() => onConfirm(target.attendanceId, status, trimmed)}>
          {pending && <Loader2 className="animate-spin" />}
          Mark as {STATUS_META[status].label.toLowerCase()}
        </Button>
      </DialogFooter>
    </>
  );
}
