"use client";

import { useMemo, useState } from "react";
import { GraduationCap, Plus, Search } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/shared/form-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createClassAction, updateClassAction } from "./actions-classes";
import { ClassCard, needsAttention } from "./class-card";
import { ClassForm } from "./class-form";
import { classTone } from "./class-theme";
import type { ClassOverviewRow } from "./class-types";

type Filter = "all" | "active" | "inactive" | "attention";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
  { key: "attention", label: "Needs attention" },
];

export function ClassGrid({
  rows,
  sessionId,
  canManage,
}: {
  rows: ClassOverviewRow[];
  sessionId: string | null;
  canManage: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<ClassOverviewRow | null>(null);
  const [open, setOpen] = useState(false);

  const options = useMemo(() => rows.map((r) => ({ id: r.id, name: r.name })), [rows]);
  const nextOrder = rows.reduce((max, r) => Math.max(max, r.levelOrder), 0) + 1;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((c) => {
      if (q && !`${c.name} ${c.code}`.toLowerCase().includes(q)) return false;
      if (filter === "active") return c.isActive;
      if (filter === "inactive") return !c.isActive;
      if (filter === "attention") return needsAttention(c);
      return true;
    });
  }, [rows, query, filter]);

  const counts: Record<Filter, number> = {
    all: rows.length,
    active: rows.filter((c) => c.isActive).length,
    inactive: rows.filter((c) => !c.isActive).length,
    attention: rows.filter(needsAttention).length,
  };

  function openNew() {
    setEditing(null);
    setOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search classes"
              aria-label="Search classes"
              className="h-9 w-full pl-8 sm:w-64"
            />
          </div>
          <div role="tablist" aria-label="Filter classes" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
                  filter === f.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
                <span className="tabular rounded-full bg-muted px-1.5 text-[10px]">{counts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {canManage && (
          <Button onClick={openNew}>
            <Plus className="size-4" /> New class
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<GraduationCap aria-hidden />}
          title={rows.length === 0 ? "No classes yet" : "No classes match"}
          description={rows.length === 0 ? "Add the first class level to start building your school structure." : "Try a different search or filter."}
          action={rows.length === 0 && canManage ? <Button onClick={openNew}><Plus className="size-4" /> New class</Button> : undefined}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c, i) => (
            <li
              key={c.id}
              style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}
              className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500"
            >
              <ClassCard c={c} sessionId={sessionId} canManage={canManage} onEdit={() => { setEditing(c); setOpen(true); }} />
            </li>
          ))}
        </ul>
      )}

      <FormDialog
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        title={editing ? `Edit ${editing.name}` : "New class"}
        description={editing ? "Change the details of this class." : "Sections and subjects are added on the class page."}
        icon={<GraduationCap aria-hidden />}
        tone={classTone(editing?.levelOrder ?? nextOrder).gradient}
      >
        <ClassForm
          key={editing?.id ?? "new"}
          existing={editing}
          classes={options}
          nextLevelOrder={nextOrder}
          onDone={() => { setOpen(false); setEditing(null); }}
          action={editing ? (input) => updateClassAction({ ...input, id: editing.id }) : createClassAction}
        />
      </FormDialog>
    </div>
  );
}
