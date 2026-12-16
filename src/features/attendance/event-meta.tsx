import { CalendarDays, GraduationCap, PartyPopper, Palmtree, Users, XCircle } from "lucide-react";
import { daysBetween } from "@/lib/dates";

export const EVENT_TYPE_META: Record<string, { label: string; icon: React.ReactNode; tile: string; chip: string }> = {
  holiday: { label: "Holiday", icon: <Palmtree />, tile: "from-emerald-500 to-teal-600", chip: "bg-success/15 text-success" },
  exam: { label: "Exam", icon: <GraduationCap />, tile: "from-violet-500 to-purple-600", chip: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  event: { label: "Event", icon: <PartyPopper />, tile: "from-sky-500 to-blue-600", chip: "bg-info/15 text-info" },
  closure: { label: "Closure", icon: <XCircle />, tile: "from-rose-500 to-pink-600", chip: "bg-destructive/10 text-destructive" },
  meeting: { label: "Meeting", icon: <Users />, tile: "from-amber-500 to-orange-600", chip: "bg-warning/25 text-warning-foreground dark:text-warning" },
};

export const FALLBACK_EVENT_META = { label: "Event", icon: <CalendarDays />, tile: "from-sky-500 to-blue-600", chip: "bg-info/15 text-info" };

export type EventPhase = "ongoing" | "upcoming" | "past";

export function eventPhase(startDate: string, endDate: string, today: string): EventPhase {
  if (endDate < today) return "past";
  if (startDate > today) return "upcoming";
  return "ongoing";
}

/** "Today", "Tomorrow", "In 5 days", "3 days ago" relative to today, from the event's start. */
export function relativeStart(startDate: string, endDate: string, today: string): string {
  const phase = eventPhase(startDate, endDate, today);
  if (phase === "ongoing") return "Happening now";
  const days = phase === "upcoming" ? daysBetween(today, startDate) : daysBetween(endDate, today);
  if (phase === "upcoming") return days === 1 ? "Tomorrow" : `In ${days} days`;
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

/** "Dec 2026" group heading for a YYYY-MM-DD date. */
export function monthKey(date: string): string {
  return date.slice(0, 7);
}
