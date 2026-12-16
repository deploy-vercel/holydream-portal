/**
 * Pure helpers for the marks entry grid. One text cell per student and subject:
 *   85      -> scored 85
 *   A / AB  -> absent
 *   E / EX  -> exempt
 *   (blank) -> pending
 * The same parser runs in the browser (live feedback) and on the server (the
 * source of truth), so the two can never disagree.
 */
import { gradeForPercent, type GradeBand } from "./grading";

export type MarkStatus = "pending" | "scored" | "absent" | "exempt";

export interface ParsedCell {
  status: MarkStatus;
  /** Normalised number as text (e.g. "85.5") when scored, else null. */
  marks: string | null;
  error: string | null;
}

const ABSENT = new Set(["a", "ab", "abs", "absent"]);
const EXEMPT = new Set(["e", "ex", "exempt"]);
const PENDING = new Set(["p", "pending"]);

export function parseMarkCell(raw: string, fullMarks: number): ParsedCell {
  const text = raw.trim().toLowerCase();
  if (text === "" || PENDING.has(text)) return { status: "pending", marks: null, error: null };
  if (ABSENT.has(text)) return { status: "absent", marks: null, error: null };
  if (EXEMPT.has(text)) return { status: "exempt", marks: null, error: null };
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(text)) {
    return { status: "pending", marks: null, error: "Enter a number, A (absent) or E (exempt)" };
  }
  const value = Number(text);
  if (value > fullMarks) {
    return { status: "pending", marks: null, error: `Cannot be more than ${fullMarks}` };
  }
  return { status: "scored", marks: String(value), error: null };
}

/** The text a saved mark shows in its cell. */
export function cellText(status: string, marks: string | null): string {
  if (status === "scored") return marks === null ? "" : String(Number(marks));
  if (status === "absent") return "A";
  if (status === "exempt") return "E";
  return "";
}

export function cellsEqual(a: ParsedCell, b: ParsedCell): boolean {
  return a.status === b.status && a.marks === b.marks && a.error === b.error;
}

/**
 * Turns clipboard text from a spreadsheet column into one value per row.
 * When several columns are pasted the last one is used (marks usually come last).
 */
export function splitPaste(text: string): string[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
  return lines.map((line) => {
    const cells = line.split("\t");
    return cells[cells.length - 1].trim();
  });
}

export interface GradePreview {
  label: string;
  isFail: boolean;
}

/** The grade a scored cell would earn, or null when it has no grade yet. */
export function gradePreview(cell: ParsedCell, fullMarks: number, bands: GradeBand[]): GradePreview | null {
  if (cell.status !== "scored" || cell.marks === null || fullMarks <= 0) return null;
  const percent = Math.round((Number(cell.marks) / fullMarks) * 10000) / 100;
  const band = gradeForPercent(percent, bands);
  return band ? { label: band.gradeLabel, isFail: band.isFail } : null;
}

export interface ColumnStats {
  total: number;
  scored: number;
  absent: number;
  exempt: number;
  pending: number;
  /** Cells with a parse error are counted as pending. */
  entered: number;
  pass: number;
  fail: number;
  highest: number | null;
  lowest: number | null;
  average: number | null;
}

/** Summary of one subject column. Pass and fail follow the grade bands, the same rule results use. */
export function columnStats(cells: ParsedCell[], fullMarks: number, bands: GradeBand[]): ColumnStats {
  let scored = 0;
  let absent = 0;
  let exempt = 0;
  let pass = 0;
  let fail = 0;
  let sum = 0;
  let highest: number | null = null;
  let lowest: number | null = null;
  for (const cell of cells) {
    if (cell.error) continue;
    if (cell.status === "absent") absent++;
    else if (cell.status === "exempt") exempt++;
    else if (cell.status === "scored" && cell.marks !== null) {
      const value = Number(cell.marks);
      scored++;
      sum += value;
      highest = highest === null ? value : Math.max(highest, value);
      lowest = lowest === null ? value : Math.min(lowest, value);
      const grade = gradePreview(cell, fullMarks, bands);
      if (grade) {
        if (grade.isFail) fail++;
        else pass++;
      }
    }
  }
  const entered = scored + absent + exempt;
  return {
    total: cells.length,
    scored,
    absent,
    exempt,
    pending: cells.length - entered,
    entered,
    pass,
    fail,
    highest,
    lowest,
    average: scored > 0 ? Math.round((sum / scored) * 100) / 100 : null,
  };
}
