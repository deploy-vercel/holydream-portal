/**
 * Pure attendance-history logic shared by the student and teacher profile
 * pages: tallies, rates, the month calendar and the URL parameters. No server
 * imports, so it can be unit-tested and used from any component.
 */
import { daysInMonth, isoWeekday } from "@/lib/dates";

export type AttendanceKind = "student" | "teacher";

export interface AttendanceRecord {
  date: string;
  status: string;
  remark: string | null;
  checkIn: string | null;
  checkOut: string | null;
}

export interface Tally {
  present: number;
  absent: number;
  late: number;
  leave: number;
  halfDay: number;
  /** Days that have any record at all. */
  marked: number;
}

export const EMPTY_TALLY: Tally = { present: 0, absent: 0, late: 0, leave: 0, halfDay: 0, marked: 0 };

export function tallyOf(records: Pick<AttendanceRecord, "status">[]): Tally {
  const t: Tally = { ...EMPTY_TALLY };
  for (const r of records) {
    t.marked++;
    if (r.status === "present") t.present++;
    else if (r.status === "absent") t.absent++;
    else if (r.status === "late") t.late++;
    else if (r.status === "leave") t.leave++;
    else if (r.status === "half_day") t.halfDay++;
  }
  return t;
}

/** Builds a tally from `status -> count` rows (e.g. a GROUP BY result). */
export function tallyFromCounts(rows: { status: string; n: number }[]): Tally {
  const t: Tally = { ...EMPTY_TALLY };
  for (const { status, n } of rows) {
    t.marked += n;
    if (status === "present") t.present += n;
    else if (status === "absent") t.absent += n;
    else if (status === "late") t.late += n;
    else if (status === "leave") t.leave += n;
    else if (status === "half_day") t.halfDay += n;
  }
  return t;
}

/** Share of marked days spent in school: present and late count in full, a half day counts half. Null when nothing is marked. */
export function attendanceRateOf(t: Tally): number | null {
  if (t.marked === 0) return null;
  return Math.round(((t.present + t.late + t.halfDay * 0.5) / t.marked) * 100);
}

export interface MonthTally {
  /** YYYY-MM */
  month: string;
  tally: Tally;
}

/** Twelve month buckets of a year, January first (months without records have an empty tally). */
export function monthlyTallies(records: AttendanceRecord[], year: number): MonthTally[] {
  const buckets = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  return buckets.map((month) => ({ month, tally: tallyOf(records.filter((r) => r.date.startsWith(month))) }));
}

export interface CalendarDay {
  date: string;
  day: number;
  record: AttendanceRecord | null;
  isToday: boolean;
  isFuture: boolean;
}

/** Weeks (Monday first) of a YYYY-MM month; `null` pads the days outside the month. */
export function buildCalendar(month: string, records: AttendanceRecord[], today: string): (CalendarDay | null)[][] {
  const byDate = new Map(records.map((r) => [r.date, r]));
  const lead = isoWeekday(`${month}-01`) - 1;
  const cells: (CalendarDay | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= daysInMonth(month); day++) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    cells.push({ date, day, record: byDate.get(date) ?? null, isToday: date === today, isFuture: date > today });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (CalendarDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export type AttendanceView = "month" | "year";

export interface AttendanceParams {
  view: AttendanceView;
  /** YYYY-MM, used by the month view. */
  month: string;
  year: number;
}

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const YEAR_RE = /^\d{4}$/;
const inRange = (year: number) => year >= 2000 && year <= 2100;

type Raw = Record<string, string | string[] | undefined>;
const pick = (raw: Raw, key: string): string | undefined => {
  const v = raw[key];
  return Array.isArray(v) ? v[0] : v;
};

/** Reads `view`, `month` and `year` from the URL; anything invalid falls back to today. */
export function parseAttendanceParams(raw: Raw, today: string): AttendanceParams {
  const view: AttendanceView = pick(raw, "view") === "year" ? "year" : "month";
  const m = pick(raw, "month");
  const month = m && MONTH_RE.test(m) && inRange(Number(m.slice(0, 4))) ? m : today.slice(0, 7);
  const y = pick(raw, "year");
  const year = y && YEAR_RE.test(y) && inRange(Number(y)) ? Number(y) : Number(month.slice(0, 4));
  return { view, month, year };
}

/** Inclusive date range the chosen view needs. */
export function rangeFor(p: AttendanceParams): { from: string; to: string } {
  if (p.view === "year") return { from: `${p.year}-01-01`, to: `${p.year}-12-31` };
  return { from: `${p.month}-01`, to: `${p.month}-${String(daysInMonth(p.month)).padStart(2, "0")}` };
}
