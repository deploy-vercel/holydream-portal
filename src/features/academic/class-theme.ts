/**
 * Every class gets its own colour so the grid is easy to scan. Class strings are
 * written out in full so Tailwind can see them at build time.
 */
export interface ClassTone {
  /** Solid gradient for icon tiles and hero banners. */
  gradient: string;
  /** Thin accent bar along the top of a card. */
  bar: string;
  /** Soft tinted background. */
  soft: string;
  /** Text colour on soft backgrounds. */
  text: string;
  /** Progress bar fill. */
  fill: string;
  /** Hover border and glow. */
  hover: string;
  ring: string;
}

const TONES: ClassTone[] = [
  { gradient: "from-sky-500 to-blue-600", bar: "bg-gradient-to-r from-sky-500 to-blue-600", soft: "bg-sky-500/10", text: "text-sky-700 dark:text-sky-300", fill: "bg-sky-500", hover: "hover:border-sky-500/50 hover:shadow-sky-500/15", ring: "ring-sky-500/25" },
  { gradient: "from-violet-500 to-purple-600", bar: "bg-gradient-to-r from-violet-500 to-purple-600", soft: "bg-violet-500/10", text: "text-violet-700 dark:text-violet-300", fill: "bg-violet-500", hover: "hover:border-violet-500/50 hover:shadow-violet-500/15", ring: "ring-violet-500/25" },
  { gradient: "from-emerald-500 to-teal-600", bar: "bg-gradient-to-r from-emerald-500 to-teal-600", soft: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300", fill: "bg-emerald-500", hover: "hover:border-emerald-500/50 hover:shadow-emerald-500/15", ring: "ring-emerald-500/25" },
  { gradient: "from-amber-500 to-orange-600", bar: "bg-gradient-to-r from-amber-500 to-orange-600", soft: "bg-amber-500/10", text: "text-amber-700 dark:text-amber-300", fill: "bg-amber-500", hover: "hover:border-amber-500/50 hover:shadow-amber-500/15", ring: "ring-amber-500/25" },
  { gradient: "from-rose-500 to-pink-600", bar: "bg-gradient-to-r from-rose-500 to-pink-600", soft: "bg-rose-500/10", text: "text-rose-700 dark:text-rose-300", fill: "bg-rose-500", hover: "hover:border-rose-500/50 hover:shadow-rose-500/15", ring: "ring-rose-500/25" },
  { gradient: "from-cyan-500 to-sky-600", bar: "bg-gradient-to-r from-cyan-500 to-sky-600", soft: "bg-cyan-500/10", text: "text-cyan-700 dark:text-cyan-300", fill: "bg-cyan-500", hover: "hover:border-cyan-500/50 hover:shadow-cyan-500/15", ring: "ring-cyan-500/25" },
  { gradient: "from-fuchsia-500 to-violet-600", bar: "bg-gradient-to-r from-fuchsia-500 to-violet-600", soft: "bg-fuchsia-500/10", text: "text-fuchsia-700 dark:text-fuchsia-300", fill: "bg-fuchsia-500", hover: "hover:border-fuchsia-500/50 hover:shadow-fuchsia-500/15", ring: "ring-fuchsia-500/25" },
  { gradient: "from-indigo-500 to-blue-700", bar: "bg-gradient-to-r from-indigo-500 to-blue-700", soft: "bg-indigo-500/10", text: "text-indigo-700 dark:text-indigo-300", fill: "bg-indigo-500", hover: "hover:border-indigo-500/50 hover:shadow-indigo-500/15", ring: "ring-indigo-500/25" },
];

export function classTone(levelOrder: number): ClassTone {
  const i = Math.abs(Math.trunc(levelOrder) - 1) % TONES.length;
  return TONES[i];
}

/** Colour for a percentage: healthy, watch, or low. */
export function rateTone(rate: number | null): { text: string; fill: string } {
  if (rate === null) return { text: "text-muted-foreground", fill: "bg-muted-foreground/40" };
  if (rate >= 90) return { text: "text-success", fill: "bg-success" };
  if (rate >= 75) return { text: "text-warning-foreground dark:text-warning", fill: "bg-warning" };
  return { text: "text-destructive", fill: "bg-destructive" };
}
