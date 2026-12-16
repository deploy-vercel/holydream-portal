import { Bell, CalendarDays, GraduationCap, Megaphone, Pin, Siren, Wallet } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { SectionNotice } from "./section-types";

const TYPE: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  general: { label: "General", icon: <Megaphone />, className: "bg-primary/10 text-primary" },
  urgent: { label: "Urgent", icon: <Siren />, className: "bg-destructive/10 text-destructive" },
  exam: { label: "Exam", icon: <GraduationCap />, className: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  event: { label: "Event", icon: <CalendarDays />, className: "bg-info/15 text-info" },
  fee: { label: "Fee", icon: <Wallet />, className: "bg-warning/25 text-warning-foreground dark:text-warning" },
  holiday: { label: "Holiday", icon: <CalendarDays />, className: "bg-success/15 text-success" },
};

/** Published notices that reach this section's students. */
export function SectionNotices({ notices }: { notices: SectionNotice[] }) {
  if (notices.length === 0) {
    return <EmptyState icon={<Bell aria-hidden />} title="No notices" description="Notices sent to this section, its class or the whole school show up here." />;
  }
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {notices.map((n, i) => {
        const t = TYPE[n.noticeType] ?? TYPE.general;
        return (
          <li key={n.id} style={{ animationDelay: `${Math.min(i, 10) * 45}ms` }} className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500">
            <article className="panel-shadow h-full space-y-2 rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
              <header className="flex items-center justify-between gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3.5", t.className)}>
                  {t.icon} {t.label}
                </span>
                {n.isPinned && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Pin className="size-3" aria-hidden /> Pinned</span>}
              </header>
              <h3 className="font-semibold">{n.title}</h3>
              <p className="line-clamp-3 text-sm whitespace-pre-line text-muted-foreground">{n.body}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(n.publishedAt)}</p>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
