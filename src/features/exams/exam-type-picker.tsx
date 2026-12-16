"use client";

import { cn } from "@/lib/utils";
import { EXAM_TYPE_META } from "./exam-meta";
import { EXAM_TYPES } from "./schemas";

/** Radio-style tiles for choosing an exam type. */
export function ExamTypePicker({ value, onChange }: { value: string; onChange: (type: string) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">Type</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Exam type">
        {EXAM_TYPES.map((t) => {
          const meta = EXAM_TYPE_META[t];
          const on = value === t;
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(t)}
              className={cn("rounded-xl border px-3 py-2 text-left transition-all", on ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "hover:border-primary/40 hover:bg-muted/50")}
            >
              <span className="block text-sm font-medium">{meta.label}</span>
              <span className="block text-[11px] leading-tight text-muted-foreground">{meta.hint}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
