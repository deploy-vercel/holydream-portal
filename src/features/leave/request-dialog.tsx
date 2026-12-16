"use client";

import { useState, useTransition } from "react";
import { CalendarPlus, Loader2, Plane, Send } from "lucide-react";
import { toast } from "sonner";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { createLeaveAction } from "./actions";
import { DateFields } from "./date-fields";
import { PreviewLine } from "./preview-line";
import { LEAVE_TYPES, STUDENT_LEAVE_TYPES, type LeaveType } from "./schemas";
import { TypePicker } from "./type-picker";
import { ISO_DATE, useLeavePreview } from "./use-leave-preview";

export function RequestLeaveDialog({ kind, today, label = "Request leave" }: { kind: "student" | "teacher"; today: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [leaveType, setLeaveType] = useState<LeaveType>("casual");
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const { preview, checking, clear } = useLeavePreview(open, fromDate, toDate);

  function reset() {
    setLeaveType("casual");
    setFromDate(today);
    setToDate(today);
    setReason("");
    setFieldErrors({});
    clear();
  }

  const err = (key: string) => fieldErrors[key]?.[0];
  const reversed = ISO_DATE.test(fromDate) && ISO_DATE.test(toDate) && toDate < fromDate;
  const blocked = reversed || !!preview?.problem || !!preview?.clash || preview?.schoolDays === 0;
  const canSend = reason.trim().length >= 5 && !blocked && !pending && ISO_DATE.test(fromDate) && ISO_DATE.test(toDate);

  function submit() {
    setFieldErrors({});
    startTransition(async () => {
      const r = await createLeaveAction({ leaveType, fromDate, toDate, reason });
      if (!r.ok) {
        setFieldErrors(r.fieldErrors ?? {});
        toast.error(r.message);
        return;
      }
      toast.success(`Leave request sent for ${r.data.schoolDays} school ${r.data.schoolDays === 1 ? "day" : "days"}`);
      setOpen(false);
      reset();
    });
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <CalendarPlus aria-hidden /> {label}
      </Button>
      <FormDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
        title="Request leave"
        description={kind === "student" ? "Your class teacher will review it." : "An Admin will review it."}
        icon={<Plane aria-hidden />}
        tone="from-sky-500 to-blue-600"
        size="lg"
      >
        <div className="space-y-5">
          <TypePicker kind={kind} types={kind === "student" ? STUDENT_LEAVE_TYPES : LEAVE_TYPES} value={leaveType} onChange={setLeaveType} error={err("leaveType")} />

          <div className="space-y-2">
            <DateFields
              today={today}
              fromDate={fromDate}
              toDate={toDate}
              onFrom={(value) => {
                setFromDate(value);
                if (toDate < value) setToDate(value);
              }}
              onTo={setToDate}
              onRange={(from, to) => {
                setFromDate(from);
                setToDate(to);
              }}
            />
            <PreviewLine preview={preview} checking={checking} reversed={reversed} serverError={err("fromDate") ?? err("toDate")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="leave-reason">Reason</Label>
            <Textarea
              id="leave-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder={kind === "student" ? "e.g. Fever, doctor advised two days of rest" : "e.g. Family wedding out of town"}
              aria-invalid={!!err("reason")}
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span role={err("reason") ? "alert" : undefined} className={cn(err("reason") && "text-destructive")}>
                {err("reason") ?? "A few words are enough."}
              </span>
              <span className="tabular">{reason.length}/500</span>
            </div>
          </div>

          <Button onClick={submit} disabled={!canSend} className="w-full">
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            Send request
          </Button>
        </div>
      </FormDialog>
    </>
  );
}
