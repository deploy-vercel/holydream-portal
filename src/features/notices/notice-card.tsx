"use client";

import { Archive, Clock, Eye, Pencil, Pin, Send, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { deleteNoticeAction, archiveNoticeAction, publishNoticeAction } from "./actions-lifecycle";
import { NOTICE_TYPE_META } from "./notice-meta";
import { isExpired, isScheduled, type NoticeView } from "./types";

/** One notice on the board: type, state, audience, window and the actions that fit its state. */
export function NoticeCard({ notice, now, timezone, onEdit }: { notice: NoticeView; now: Date; timezone: string; onEdit: () => void }) {
  const meta = NOTICE_TYPE_META[notice.noticeType] ?? NOTICE_TYPE_META.general;
  const expired = isExpired(notice, now);
  const scheduled = isScheduled(notice, now);
  // Expired and scheduled are read from the dates, so the badge says what readers actually experience.
  const state = expired ? "expired" : scheduled ? "scheduled" : notice.status;

  return (
    <article className={cn("panel-shadow flex h-full flex-col gap-3 rounded-2xl border bg-card p-4", notice.status === "archived" && "opacity-75")}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3.5", meta.className)}>
          {meta.icon} {meta.label}
        </span>
        <span className="flex items-center gap-2">
          {notice.isPinned && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Pin className="size-3" aria-hidden /> Pinned</span>}
          {state === "scheduled" ? (
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-info/15 px-2.5 text-xs font-medium text-info"><Clock className="size-3" aria-hidden /> Scheduled</span>
          ) : (
            <StatusBadge status={state} />
          )}
        </span>
      </header>

      <div className="min-w-0 space-y-1">
        <h3 className="font-semibold">{notice.title}</h3>
        <p className="line-clamp-3 text-sm whitespace-pre-line text-muted-foreground">{notice.body}</p>
      </div>

      <ul className="flex flex-wrap gap-1.5" aria-label="Audience">
        {notice.audience.map((a, i) => (
          <li key={`${a}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
            <Users className="size-3" aria-hidden /> {a}
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">
        {notice.status === "draft" ? "Draft · created" : notice.status === "published" ? "Shown from" : "Created"}{" "}
        {formatDateTime(notice.publishAt && notice.status !== "draft" ? notice.publishAt : notice.createdAt, timezone)}
        {notice.expiresAt && ` · until ${formatDateTime(notice.expiresAt, timezone)}`}
      </p>

      <footer className="mt-auto flex flex-wrap items-center gap-1.5 border-t pt-3">
        {notice.status === "draft" && (
          <ConfirmDialog
            trigger={<Button size="sm"><Send className="size-3.5" aria-hidden /> Publish</Button>}
            title="Publish this notice?"
            description="It becomes visible to its audience straight away (or from the time you set)."
            confirmLabel="Publish"
            onConfirm={async () => {
              const r = await publishNoticeAction({ id: notice.id });
              if (!r.ok) return r.message;
              toast.success("Notice published");
            }}
          />
        )}
        {notice.status === "published" && (
          <ConfirmDialog
            trigger={<Button size="sm" variant="outline"><Archive className="size-3.5" aria-hidden /> Archive</Button>}
            title="Archive this notice?"
            description="It disappears for students and teachers. You can still edit it, but it cannot be published again."
            confirmLabel="Archive"
            onConfirm={async () => {
              const r = await archiveNoticeAction({ id: notice.id });
              if (!r.ok) return r.message;
              toast.success("Notice archived");
            }}
          />
        )}
        {notice.status !== "archived" && (
          <Button size="sm" variant="ghost" onClick={onEdit}><Pencil className="size-3.5" aria-hidden /> Edit</Button>
        )}
        {notice.status === "archived" && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Eye className="size-3" aria-hidden /> Hidden from readers</span>}
        <ConfirmDialog
          trigger={<Button size="icon-sm" variant="ghost" className="ml-auto" aria-label={`Delete ${notice.title}`}><Trash2 className="size-3.5 text-destructive" /></Button>}
          title="Delete this notice?"
          description="It is removed everywhere. The deletion is recorded in the audit log."
          confirmLabel="Delete notice"
          destructive
          onConfirm={async () => {
            const r = await deleteNoticeAction({ id: notice.id });
            if (!r.ok) return r.message;
            toast.success("Notice deleted");
          }}
        />
      </footer>
    </article>
  );
}
