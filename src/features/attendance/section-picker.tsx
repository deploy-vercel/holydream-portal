"use client";

import { Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

export interface PickerSection { id: string; name: string; className: string; enrolled: number }

/** Tap-to-select section cards. */
export function SectionPicker({
  sections,
  value,
  onChange,
}: {
  sections: PickerSection[];
  value: string;
  onChange: (id: string) => void;
}) {
  if (sections.length === 0) {
    return (
      <EmptyState
        title="No sections assigned"
        description="You are not assigned to any section yet. Ask an admin to assign you as class teacher."
        icon={<Users />}
      />
    );
  }
  return (
    <section aria-label="Choose a section" className="space-y-2">
      <p className="text-sm font-medium text-muted-foreground">Section</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((s) => {
          const active = s.id === value;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(s.id)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border p-3 text-left outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary/5 shadow-md shadow-primary/10 ring-1 ring-primary/30"
                  : "bg-card hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
              )}
            >
              <span className="min-w-0">
                <span className="block truncate font-semibold">{s.className} · {s.name}</span>
                <span className="text-xs text-muted-foreground">{s.enrolled} students</span>
              </span>
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-xl ring-1 transition-colors",
                  active ? "bg-primary text-primary-foreground ring-primary" : "bg-muted text-muted-foreground ring-border",
                )}
              >
                <Users className="size-4" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
