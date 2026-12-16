"use client";

import { cn } from "@/lib/utils";
import { LEAVE_TYPE_TEXT } from "./rules";
import type { LeaveType } from "./schemas";

/** Big tappable cards instead of a dropdown: three choices are faster to pick when all are visible. */
export function TypePicker({
  kind,
  types,
  value,
  onChange,
  error,
}: {
  kind: "student" | "teacher";
  types: readonly LeaveType[];
  value: LeaveType;
  onChange: (next: LeaveType) => void;
  error?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">What kind of leave?</legend>
      <div className={cn("grid gap-2", types.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
        {types.map((t) => {
          const on = value === t;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(t)}
              className={cn(
                "rounded-xl border p-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "hover:border-primary/40 hover:bg-muted/40",
              )}
            >
              <span className="block text-sm font-medium">{kind === "student" ? LEAVE_TYPE_TEXT[t].studentLabel : LEAVE_TYPE_TEXT[t].label}</span>
              <span className="block text-xs text-muted-foreground">{LEAVE_TYPE_TEXT[t].hint}</span>
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
