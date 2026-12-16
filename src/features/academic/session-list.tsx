"use client";

import { useState, useTransition } from "react";
import { CalendarPlus, CheckCircle2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createSessionAction, setCurrentSessionAction, updateSessionAction } from "./actions-sessions";
import type { listSessions } from "./queries";
import { SessionForm } from "./session-form";

type Row = Awaited<ReturnType<typeof listSessions>>[number];

const statusVariant: Record<string, "default" | "secondary" | "outline"> = { planned: "secondary", active: "default", closed: "outline" };

export function SessionList({ sessions }: { sessions: Row[] }) {
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);

  const columns: Column<Row>[] = [
    { key: "name", header: "Name", mobile: "primary", cell: (s) => <span className="font-medium">{s.name}</span> },
    { key: "dates", header: "Period", cell: (s) => `${s.startDate} – ${s.endDate}` },
    { key: "status", header: "Status", cell: (s) => <Badge variant={statusVariant[s.status]}>{s.status}</Badge> },
    {
      key: "actions", header: "", cell: (s) => (
        <div className="flex items-center gap-1 justify-end">
          {!s.isCurrent && (
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => startTransition(async () => {
              const r = await setCurrentSessionAction({ id: s.id });
              if (r.ok) toast.success(`"${s.name}" is now the current session`);
              else toast.error(r.message);
            })}>
              <CheckCircle2 className="size-4" /> Set current
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => { setEditing(s); setOpen(true); }}>
            <Pencil className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Button onClick={() => { setEditing(null); setOpen(true); }}><CalendarPlus className="size-4" /> New session</Button>
      <FormDialog
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        title={editing ? "Edit session" : "New session"}
        description="An academic year with its start and end dates."
        icon={<CalendarPlus aria-hidden />}
        tone="from-emerald-500 to-teal-600"
      >
        <SessionForm
          key={editing?.id ?? "new"}
          existing={editing}
          onDone={() => { setOpen(false); setEditing(null); }}
          action={editing ? (input) => updateSessionAction({ ...input, id: editing.id }) : createSessionAction}
        />
      </FormDialog>
      <DataTable columns={columns} rows={sessions} rowKey={(s) => s.id} emptyTitle="No sessions" emptyDescription="Create the first academic session." />
    </div>
  );
}
