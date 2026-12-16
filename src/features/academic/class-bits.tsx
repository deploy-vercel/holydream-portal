"use client";

import { usePathname, useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** Animated horizontal bar. `value` is 0-100. */
export function ProgressBar({ value, fillClass, className }: { value: number; fillClass: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div className={cn("bar-grow h-full rounded-full", fillClass)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Small icon + number + caption tile. */
export function MiniStat({
  icon,
  value,
  label,
  className,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2 rounded-xl bg-muted/50 px-2.5 py-2 transition-colors group-hover/card:bg-muted", className)}>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-sm ring-1 ring-border [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="tabular block text-sm font-semibold">{value}</span>
        <span className="block truncate text-[11px] text-muted-foreground">{label}</span>
      </span>
    </div>
  );
}

/** Switches the academic session by changing `?session=` in the URL. */
export function SessionSwitcher({
  sessions,
  value,
}: {
  sessions: { id: string; name: string; isCurrent: boolean }[];
  value: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <div className="no-print flex items-center gap-2">
      <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
      <Select value={value} onValueChange={(v) => v && router.push(`${pathname}?session=${v}`)}>
        <SelectTrigger className="min-w-44" aria-label="Academic session">
          <SelectValue placeholder="Session" />
        </SelectTrigger>
        <SelectContent>
          {sessions.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
              {s.isCurrent ? " (current)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
