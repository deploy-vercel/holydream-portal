"use client";

import { LogIn, LogOut, MessageSquarePlus, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PersonPhoto } from "@/components/shared/person-photo";
import { StatusSegmented, type StatusKey } from "./attendance-ui";

/** Statuses where the person actually came in, so times make sense. */
export const TIMED_STATUSES: readonly StatusKey[] = ["present", "late", "half_day"];

function minutes(time: string): number | null {
  const m = /^(\d{2}):(\d{2})/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** "7h 30m" between two HH:MM values, or null when either is missing or out of order. */
export function workedLabel(checkIn: string, checkOut: string): string | null {
  const a = minutes(checkIn);
  const b = minutes(checkOut);
  if (a === null || b === null || b < a) return null;
  const diff = b - a;
  return `${Math.floor(diff / 60)}h ${String(diff % 60).padStart(2, "0")}m`;
}

function TimeField({
  label,
  icon,
  value,
  onChange,
  onNow,
  disabled,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (next: string) => void;
  onNow: () => void;
  disabled: boolean;
}) {
  return (
    <div className="flex items-center gap-1 rounded-xl border bg-background pl-2 [&_svg]:size-3.5">
      <span className="text-muted-foreground" aria-hidden>{icon}</span>
      <Input
        type="time"
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-28 border-0 bg-transparent px-1 shadow-none dark:bg-transparent"
      />
      <Button type="button" variant="ghost" size="xs" disabled={disabled} onClick={onNow} aria-label={`${label}: set to now`}>
        Now
      </Button>
    </div>
  );
}

export function TeacherRow({
  name,
  employeeId,
  photoFileId,
  status,
  options,
  checkIn,
  checkOut,
  remark,
  remarkOpen,
  changed,
  disabled,
  onStatus,
  onCheckIn,
  onCheckOut,
  onNowIn,
  onNowOut,
  onRemark,
  onToggleRemark,
}: {
  name: string;
  employeeId: string;
  photoFileId: string | null;
  status: StatusKey;
  options: readonly StatusKey[];
  checkIn: string;
  checkOut: string;
  remark: string;
  remarkOpen: boolean;
  changed: boolean;
  disabled: boolean;
  onStatus: (next: StatusKey) => void;
  onCheckIn: (next: string) => void;
  onCheckOut: (next: string) => void;
  onNowIn: () => void;
  onNowOut: () => void;
  onRemark: (next: string) => void;
  onToggleRemark: () => void;
}) {
  const timed = TIMED_STATUSES.includes(status);
  const worked = timed ? workedLabel(checkIn, checkOut) : null;
  const badOrder = timed && !!checkIn && !!checkOut && checkOut < checkIn;
  return (
    <li className={cn("rounded-2xl border bg-card p-3 transition-colors", changed && "border-warning/50 bg-warning/5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <PersonPhoto name={name} fileId={photoFileId} />
          <div className="min-w-0">
            <p className="truncate font-medium">{name}</p>
            <p className="text-xs text-muted-foreground">{employeeId}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusSegmented label={`Status for ${name}`} value={status} options={options} disabled={disabled} onChange={onStatus} />
          <Button type="button" variant="ghost" size="icon" aria-label={`Remark for ${name}`} aria-expanded={remarkOpen} onClick={onToggleRemark}>
            <MessageSquarePlus className={cn(remark && "text-primary")} />
          </Button>
        </div>
      </div>
      {timed && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TimeField label={`Check in for ${name}`} icon={<LogIn />} value={checkIn} onChange={onCheckIn} onNow={onNowIn} disabled={disabled} />
          <TimeField label={`Check out for ${name}`} icon={<LogOut />} value={checkOut} onChange={onCheckOut} onNow={onNowOut} disabled={disabled} />
          {worked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <Timer className="size-3" aria-hidden /> {worked}
            </span>
          )}
          {badOrder && <span className="text-xs text-destructive">Check out is before check in</span>}
        </div>
      )}
      {remarkOpen && (
        <Input
          className="mt-2 h-9"
          aria-label={`Remark text for ${name}`}
          placeholder="Remark (optional)"
          maxLength={200}
          value={remark}
          onChange={(e) => onRemark(e.target.value)}
        />
      )}
    </li>
  );
}
