"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addDays } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { LEAVE_MAX_AHEAD_DAYS, LEAVE_MAX_BACKDATE_DAYS } from "./rules";

/** Quick ranges: one tap fills both dates, which is what most requests are. */
function presets(today: string) {
  return [
    { label: "Today", from: today, to: today },
    { label: "Tomorrow", from: addDays(today, 1), to: addDays(today, 1) },
    { label: "Next 3 days", from: today, to: addDays(today, 2) },
    { label: "This week", from: today, to: addDays(today, 6) },
  ];
}

export function DateFields({
  today,
  fromDate,
  toDate,
  onFrom,
  onRange,
  onTo,
}: {
  today: string;
  fromDate: string;
  toDate: string;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onRange: (from: string, to: string) => void;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {presets(today).map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onRange(p.from, p.to)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary/5",
              fromDate === p.from && toDate === p.to && "border-primary bg-primary/10 text-primary",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="leave-from">From</Label>
          <Input id="leave-from" type="date" value={fromDate} min={addDays(today, -LEAVE_MAX_BACKDATE_DAYS)} max={addDays(today, LEAVE_MAX_AHEAD_DAYS)} onChange={(e) => onFrom(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="leave-to">To (last day)</Label>
          <Input id="leave-to" type="date" value={toDate} min={fromDate || undefined} max={addDays(today, LEAVE_MAX_AHEAD_DAYS)} onChange={(e) => onTo(e.target.value)} />
        </div>
      </div>
    </>
  );
}
