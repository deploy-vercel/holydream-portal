"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SectionChoice } from "./types";

export interface TargetDraft {
  audience: "student" | "teacher";
  /** "" means everyone. */
  classId: string;
  sectionId: string;
}

const ALL = "all";

/**
 * Who a notice is for. Each row is one audience (OR-combined by the visibility
 * rules): students or teachers, optionally narrowed to a class and, for students,
 * to one section of it.
 */
export function NoticeTargets({
  value,
  onChange,
  classes,
  sections,
}: {
  value: TargetDraft[];
  onChange: (next: TargetDraft[]) => void;
  classes: { id: string; name: string }[];
  sections: SectionChoice[];
}) {
  const patch = (i: number, change: Partial<TargetDraft>) => onChange(value.map((t, n) => (n === i ? { ...t, ...change } : t)));

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {value.map((t, i) => {
          const sectionsOfClass = sections.filter((s) => s.classId === t.classId);
          return (
            <li key={i} className="grid gap-2 rounded-xl border bg-muted/30 p-2.5 sm:grid-cols-[8rem_1fr_1fr_auto]">
              <Select value={t.audience} onValueChange={(v) => patch(i, { audience: v === "teacher" ? "teacher" : "student", sectionId: "" })}>
                <SelectTrigger aria-label="Audience" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="teacher">Teachers</SelectItem>
                </SelectContent>
              </Select>
              <Select value={t.classId || ALL} onValueChange={(v) => patch(i, { classId: !v || v === ALL ? "" : v, sectionId: "" })}>
                <SelectTrigger aria-label="Class" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All classes</SelectItem>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {t.audience === "student" ? (
                <Select value={t.sectionId || ALL} disabled={!t.classId} onValueChange={(v) => patch(i, { sectionId: !v || v === ALL ? "" : v })}>
                  <SelectTrigger aria-label="Section" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All sections</SelectItem>
                    {sectionsOfClass.map((s) => <SelectItem key={s.id} value={s.id}>Section {s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <span className="hidden sm:block" aria-hidden />
              )}
              <Button type="button" variant="ghost" size="icon" aria-label="Remove audience" disabled={value.length === 1} onClick={() => onChange(value.filter((_, n) => n !== i))}>
                <X className="size-4" />
              </Button>
            </li>
          );
        })}
      </ul>
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { audience: "student", classId: "", sectionId: "" }])}>
        <Plus className="size-4" aria-hidden /> Add audience
      </Button>
    </div>
  );
}
