"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpen, Layers, Pencil, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MiniStat, ProgressBar } from "./class-bits";
import { classTone, rateTone } from "./class-theme";
import { markedCount, presentRate, type ClassOverviewRow } from "./class-types";

/** A class is flagged when it is active but still missing sections, subjects or teachers. */
export function needsAttention(c: ClassOverviewRow): boolean {
  if (!c.isActive) return false;
  return c.sectionCount === 0 || c.subjectCount === 0 || c.sectionsWithoutTeacher > 0 || c.assignmentsDone < c.assignmentsNeeded;
}

function attentionNotes(c: ClassOverviewRow): string[] {
  const notes: string[] = [];
  if (c.sectionCount === 0) notes.push("No sections yet");
  if (c.subjectCount === 0) notes.push("No subjects yet");
  if (c.sectionsWithoutTeacher > 0) notes.push(`${c.sectionsWithoutTeacher} without a class teacher`);
  const missing = c.assignmentsNeeded - c.assignmentsDone;
  if (missing > 0) notes.push(`${missing} subject ${missing === 1 ? "teacher" : "teachers"} missing`);
  return notes;
}

function CardHeader({ c, href }: { c: ClassOverviewRow; href: string }) {
  const tone = classTone(c.levelOrder);
  return (
    <div className="flex items-start gap-3 p-4 pb-3">
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-lg font-bold text-white shadow-lg ring-4 transition-transform duration-300 group-hover/card:-rotate-3 group-hover/card:scale-105",
          tone.gradient,
          tone.ring,
        )}
      >
        {c.code.slice(0, 3)}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-base font-semibold">
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {c.name}
          </Link>
        </h3>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span>Level {c.levelOrder}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            <ArrowRight className="size-3" aria-hidden />
            {c.promotesToName ?? "Final class"}
          </span>
        </p>
      </div>
      <span
        className={cn(
          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
          c.isActive ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
        )}
      >
        {c.isActive ? "Active" : "Inactive"}
      </span>
    </div>
  );
}

function CardBars({ c }: { c: ClassOverviewRow }) {
  const tone = classTone(c.levelOrder);
  const rate = presentRate(c.stats);
  const rateColor = rateTone(rate);
  const marked = markedCount(c.stats);
  const fill = c.capacity ? Math.round((c.stats.enrolled / c.capacity) * 100) : null;
  return (
    <div className="mt-3 space-y-3 px-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Present today</span>
          <span className={cn("tabular font-semibold", rateColor.text)}>
            {rate === null ? "Not marked" : `${c.stats.present + c.stats.late} / ${marked}`}
          </span>
        </div>
        <ProgressBar value={rate ?? 0} fillClass={rateColor.fill} />
      </div>
      {c.capacity !== null && fill !== null && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Seats filled</span>
            <span className="tabular font-semibold">{c.stats.enrolled} / {c.capacity}</span>
          </div>
          <ProgressBar value={fill} fillClass={fill > 100 ? "bg-destructive" : tone.fill} />
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Boys <span className="tabular font-medium text-foreground">{c.stats.male}</span></span>
        <span>Girls <span className="tabular font-medium text-foreground">{c.stats.female}</span></span>
      </div>
    </div>
  );
}

export function ClassCard({
  c,
  sessionId,
  canManage,
  onEdit,
}: {
  c: ClassOverviewRow;
  sessionId: string | null;
  canManage: boolean;
  onEdit: () => void;
}) {
  const tone = classTone(c.levelOrder);
  const notes = attentionNotes(c);
  const href = sessionId ? `/admin/classes/${c.id}?session=${sessionId}` : `/admin/classes/${c.id}`;

  return (
    <article
      className={cn(
        "group/card panel-shadow relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
        tone.hover,
        !c.isActive && "opacity-75",
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-full", tone.bar)} />
      <CardHeader c={c} href={href} />

      <div className="grid grid-cols-2 gap-2 px-4">
        <MiniStat icon={<Users />} value={c.stats.enrolled} label="Students" />
        <MiniStat icon={<Layers />} value={c.sectionCount} label={c.sectionCount === 1 ? "Section" : "Sections"} />
        <MiniStat icon={<BookOpen />} value={c.subjectCount} label={c.subjectCount === 1 ? "Subject" : "Subjects"} />
        <MiniStat icon={<UserCheck />} value={c.teacherCount} label={c.teacherCount === 1 ? "Teacher" : "Teachers"} />
      </div>

      <CardBars c={c} />

      <div className="mt-auto flex items-end justify-between gap-2 p-4 pt-3">
        <div className="flex min-w-0 flex-wrap gap-1">
          {c.sectionNames.slice(0, 6).map((n) => (
            <span key={n} className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-semibold", tone.soft, tone.text)}>
              {n}
            </span>
          ))}
          {c.sectionNames.length > 6 && <span className="text-[11px] text-muted-foreground">+{c.sectionNames.length - 6}</span>}
          {c.sectionNames.length === 0 && <span className="text-[11px] text-muted-foreground">No sections</span>}
        </div>
        <div className="relative z-10 flex items-center gap-1">
          {canManage && (
            <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${c.name}`}>
              <Pencil className="size-3.5" />
            </Button>
          )}
          <ArrowRight className="size-4 text-muted-foreground transition-transform duration-300 group-hover/card:translate-x-1 group-hover/card:text-foreground" aria-hidden />
        </div>
      </div>

      {notes.length > 0 && (
        <div className="flex items-start gap-1.5 border-t bg-warning/10 px-4 py-2 text-[11px] text-warning-foreground dark:text-warning">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span>{notes.join(" · ")}</span>
        </div>
      )}
    </article>
  );
}
