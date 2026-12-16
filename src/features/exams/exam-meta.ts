/**
 * Pure presentation and workflow rules for exams (no database, no React).
 * Shared by the admin exam pages, the marks pages and the tests.
 */
import { daysBetween } from "@/lib/dates";
import { EXAM_CLASS_STATUSES, EXAM_TYPES } from "./schemas";

export type ExamType = (typeof EXAM_TYPES)[number];
export type ExamClassStatus = (typeof EXAM_CLASS_STATUSES)[number];

/* ------------------------------------------------------------------ */
/* Exam types                                                          */
/* ------------------------------------------------------------------ */

export interface ExamTypeMeta {
  label: string;
  hint: string;
  /** Tailwind gradient stops for accents and dialog headers. */
  accent: string;
  /** Tailwind classes for a small type chip. */
  chip: string;
}

export const EXAM_TYPE_META: Record<ExamType, ExamTypeMeta> = {
  class_test: { label: "Class test", hint: "Short, frequent check", accent: "from-sky-500 to-blue-600", chip: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  midterm: { label: "Midterm", hint: "Halfway through a term", accent: "from-violet-500 to-purple-600", chip: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  term: { label: "Term exam", hint: "End of a term", accent: "from-emerald-500 to-teal-600", chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  final: { label: "Final", hint: "Final assessment", accent: "from-amber-500 to-orange-600", chip: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  annual: { label: "Annual", hint: "Whole-year exam", accent: "from-rose-500 to-pink-600", chip: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
  other: { label: "Other", hint: "Any other assessment", accent: "from-slate-500 to-slate-700", chip: "bg-slate-500/10 text-slate-700 dark:text-slate-300" },
};

export function examTypeMeta(type: string): ExamTypeMeta {
  return EXAM_TYPE_META[type as ExamType] ?? EXAM_TYPE_META.other;
}

/* ------------------------------------------------------------------ */
/* Schedule                                                            */
/* ------------------------------------------------------------------ */

export type ExamPhase = "unscheduled" | "upcoming" | "ongoing" | "finished";

export const PHASE_META: Record<ExamPhase, { label: string; chip: string }> = {
  unscheduled: { label: "Not scheduled", chip: "bg-muted text-muted-foreground" },
  upcoming: { label: "Upcoming", chip: "bg-info/15 text-info" },
  ongoing: { label: "Ongoing", chip: "bg-success/15 text-success" },
  finished: { label: "Finished", chip: "bg-muted text-muted-foreground" },
};

/** Where an exam sits on the calendar. All dates are YYYY-MM-DD, so string comparison is date comparison. */
export function examPhase(start: string | null, end: string | null, today: string): ExamPhase {
  if (!start && !end) return "unscheduled";
  const from = start ?? (end as string);
  const to = end ?? (start as string);
  if (today < from) return "upcoming";
  if (today > to) return "finished";
  return "ongoing";
}

export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n === 1 ? word : many}`;
}

/** A short human line such as "Starts in 5 days" or "Day 2 of 5". */
export function phaseHint(start: string | null, end: string | null, today: string): string {
  const phase = examPhase(start, end, today);
  if (phase === "unscheduled") return "Add dates to schedule this exam";
  const from = start ?? (end as string);
  const to = end ?? (start as string);
  if (phase === "upcoming") return `Starts in ${plural(daysBetween(today, from), "day")}`;
  if (phase === "finished") return `Ended ${plural(daysBetween(to, today), "day")} ago`;
  return `Day ${daysBetween(from, today) + 1} of ${daysBetween(from, to) + 1}`;
}

/* ------------------------------------------------------------------ */
/* Workflow: draft -> marks entry -> completed -> published            */
/* ------------------------------------------------------------------ */

export const WORKFLOW: { key: ExamClassStatus; label: string; hint: string }[] = [
  { key: "draft", label: "Setup", hint: "Class and subjects are ready" },
  { key: "marks_entry", label: "Marks entry", hint: "Teachers enter marks" },
  { key: "completed", label: "Results", hint: "Marks closed and results calculated" },
  { key: "published", label: "Published", hint: "Visible to students" },
];

export function workflowIndex(status: string): number {
  return WORKFLOW.findIndex((s) => s.key === status);
}

/**
 * Moves the generic status action may make. Publishing and unpublishing have their
 * own actions (they check results and write the audit trail), so `published` is
 * neither a target nor a source here.
 */
export const STATUS_TRANSITIONS: Record<ExamClassStatus, readonly ExamClassStatus[]> = {
  draft: ["marks_entry"],
  marks_entry: ["draft", "completed"],
  completed: ["marks_entry"],
  published: [],
};

export function canChangeStatus(from: string, to: string): boolean {
  return (STATUS_TRANSITIONS[from as ExamClassStatus] ?? []).includes(to as ExamClassStatus);
}

export const STATUS_SEGMENT: Record<ExamClassStatus, { label: string; bar: string }> = {
  draft: { label: "Draft", bar: "bg-muted-foreground/30" },
  marks_entry: { label: "Marks entry", bar: "bg-info" },
  completed: { label: "Completed", bar: "bg-warning" },
  published: { label: "Published", bar: "bg-success" },
};

export type StatusCounts = Record<ExamClassStatus, number>;

export function emptyStatusCounts(): StatusCounts {
  return { draft: 0, marks_entry: 0, completed: 0, published: 0 };
}

export function countStatuses(statuses: readonly string[]): StatusCounts {
  const counts = emptyStatusCounts();
  for (const s of statuses) if (s in counts) counts[s as ExamClassStatus]++;
  return counts;
}

export function totalOf(counts: StatusCounts): number {
  return counts.draft + counts.marks_entry + counts.completed + counts.published;
}

/** What to do next for an exam, given where its classes are. */
export function nextStepHint(counts: StatusCounts): string {
  const total = totalOf(counts);
  if (total === 0) return "Add the classes that sit this exam.";
  if (counts.draft > 0) return `${plural(counts.draft, "class", "classes")} still in setup: open marks entry when ready.`;
  if (counts.marks_entry > 0) return "Teachers are entering marks.";
  if (counts.completed > 0) return "Results are ready to publish.";
  return "All results are published.";
}

/** Whole-number percentage, or null when there is nothing to measure. */
export function pct(done: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.min(100, Math.round((done / total) * 100));
}