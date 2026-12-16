"use client";

import { useState } from "react";
import { Megaphone, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { NoticeCard } from "./notice-card";
import { NoticeForm } from "./notice-form";
import type { NoticeStatusTab, NoticeView, SectionChoice } from "./types";

const EMPTY: Record<NoticeStatusTab, { title: string; description: string }> = {
  all: { title: "No notices yet", description: "Write the first notice and choose who should see it." },
  published: { title: "Nothing published", description: "Published notices that readers can see right now appear here." },
  draft: { title: "No drafts", description: "Notices you have saved but not published appear here." },
  archived: { title: "Nothing archived", description: "Notices you archive are kept here for reference." },
};

/** The notices for the chosen status tab, plus the create/edit dialog. The tab itself lives in the URL. */
export function NoticeBoard({
  notices,
  tab,
  classes,
  sections,
  timezone,
  nowIso,
}: {
  notices: NoticeView[];
  tab: NoticeStatusTab;
  classes: { id: string; name: string }[];
  sections: SectionChoice[];
  timezone: string;
  /** Server time, so the first render and hydration agree about what is expired. */
  nowIso: string;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<NoticeView | null>(null);
  const now = new Date(nowIso);

  function openNew() {
    setEditing(null);
    setOpen(true);
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex justify-end">
        <Button onClick={openNew}><Plus className="size-4" aria-hidden /> New notice</Button>
      </div>

      {notices.length === 0 ? (
        <EmptyState
          icon={<Megaphone aria-hidden />}
          title={EMPTY[tab].title}
          description={EMPTY[tab].description}
          action={tab !== "archived" ? <Button onClick={openNew}><Plus className="size-4" aria-hidden /> New notice</Button> : undefined}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {notices.map((n, i) => (
            <li key={n.id} style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }} className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500">
              <NoticeCard notice={n} now={now} timezone={timezone} onEdit={() => { setEditing(n); setOpen(true); }} />
            </li>
          ))}
        </ul>
      )}

      <FormDialog
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        size="lg"
        title={editing ? "Edit notice" : "New notice"}
        description="Write the notice and choose who should see it."
        icon={<Megaphone aria-hidden />}
        tone="from-cyan-500 to-sky-600"
      >
        <NoticeForm key={editing?.id ?? "new"} existing={editing} classes={classes} sections={sections} timezone={timezone} onDone={() => setOpen(false)} />
      </FormDialog>
    </div>
  );
}
