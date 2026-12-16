import { CalendarDays, GraduationCap, Megaphone, Siren, Wallet } from "lucide-react";

export const NOTICE_TYPE_META: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  general: { label: "General", icon: <Megaphone />, className: "bg-primary/10 text-primary" },
  urgent: { label: "Urgent", icon: <Siren />, className: "bg-destructive/10 text-destructive" },
  exam: { label: "Exam", icon: <GraduationCap />, className: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  event: { label: "Event", icon: <CalendarDays />, className: "bg-info/15 text-info" },
  fee: { label: "Fee", icon: <Wallet />, className: "bg-warning/25 text-warning-foreground dark:text-warning" },
  holiday: { label: "Holiday", icon: <CalendarDays />, className: "bg-success/15 text-success" },
};
