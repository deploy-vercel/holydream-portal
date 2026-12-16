"use client";

import { AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { LeavePreview } from "./query-actions";

const BASE = "flex items-start gap-2 rounded-xl px-3 py-2 text-xs";

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className={cn(BASE, "bg-destructive/10 text-destructive")}>
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** One line under the date pickers: the school-day count, or the reason the dates cannot be used. */
export function PreviewLine({
  preview,
  checking,
  reversed,
  serverError,
}: {
  preview: LeavePreview | null;
  checking: boolean;
  reversed: boolean;
  serverError?: string;
}) {
  if (reversed) return <Problem>The last day cannot be before the first day.</Problem>;
  if (serverError) return <Problem>{serverError}</Problem>;
  if (!preview) {
    return (
      <p className={cn(BASE, "bg-muted text-muted-foreground")}>
        <Loader2 className={cn("mt-0.5 size-3.5 shrink-0", checking && "animate-spin")} aria-hidden /> Checking the dates…
      </p>
    );
  }
  if (preview.clash) {
    return (
      <Problem>
        You already have a {preview.clash.status} request for {formatDate(preview.clash.fromDate)} to {formatDate(preview.clash.toDate)}.
      </Problem>
    );
  }
  if (preview.problem) return <Problem>{preview.problem}</Problem>;
  if (preview.schoolDays === 0) {
    return (
      <p role="alert" className={cn(BASE, "bg-warning/20 text-warning-foreground dark:text-warning")}>
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Those days are all holidays, so there is nothing to request.
      </p>
    );
  }
  return (
    <p className={cn(BASE, "bg-success/10 text-success")}>
      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        <strong>
          {preview.schoolDays} school {preview.schoolDays === 1 ? "day" : "days"}
        </strong>
        {preview.skipped > 0 && ` (${preview.skipped} holiday${preview.skipped === 1 ? "" : "s"} not counted)`}
      </span>
    </p>
  );
}
