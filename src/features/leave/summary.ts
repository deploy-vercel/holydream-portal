import { addDays, daysBetween, shortWeekday } from "@/lib/dates";
import { isSchoolDay, type SchoolCalendar } from "./rules";

/** Pure summaries for the leave boards. No server imports, so they are unit-tested. */

export interface BoardRow {
  kind: "student" | "teacher";
  status: string;
  fromDate: string;
  toDate: string;
  schoolDays: number | null;
}

const daysOf = (r: Pick<BoardRow, "fromDate" | "toDate" | "schoolDays">) => r.schoolDays ?? daysBetween(r.fromDate, r.toDate) + 1;

export interface BoardStats {
  pending: number;
  awayToday: number;
  awayStudents: number;
  awayTeachers: number;
  upcoming: number;
  approvedDaysThisYear: number;
}

export function summariseBoard(rows: BoardRow[], today: string): BoardStats {
  const stats: BoardStats = { pending: 0, awayToday: 0, awayStudents: 0, awayTeachers: 0, upcoming: 0, approvedDaysThisYear: 0 };
  const year = today.slice(0, 4);
  for (const r of rows) {
    if (r.status === "pending") stats.pending++;
    if (r.status !== "approved") continue;
    if (r.fromDate <= today && today <= r.toDate) {
      stats.awayToday++;
      if (r.kind === "student") stats.awayStudents++;
      else stats.awayTeachers++;
    } else if (r.fromDate > today) {
      stats.upcoming++;
    }
    if (r.fromDate.slice(0, 4) === year) stats.approvedDaysThisYear += daysOf(r);
  }
  return stats;
}

export interface OutlookDay {
  date: string;
  weekday: string;
  closed: boolean;
  isToday: boolean;
  students: number;
  teachers: number;
  pendingStudents: number;
  pendingTeachers: number;
}

/** Who is away on each of the next `count` days: approved (solid) and still waiting (light). */
export function buildOutlook(rows: BoardRow[], today: string, count: number, cal: SchoolCalendar): OutlookDay[] {
  const days: OutlookDay[] = [];
  for (let i = 0; i < count; i++) {
    const date = addDays(today, i);
    const day: OutlookDay = {
      date,
      weekday: shortWeekday(date),
      closed: !isSchoolDay(date, cal),
      isToday: i === 0,
      students: 0,
      teachers: 0,
      pendingStudents: 0,
      pendingTeachers: 0,
    };
    for (const r of rows) {
      if (r.fromDate > date || r.toDate < date) continue;
      if (r.status === "approved") {
        if (r.kind === "student") day.students++;
        else day.teachers++;
      } else if (r.status === "pending") {
        if (r.kind === "student") day.pendingStudents++;
        else day.pendingTeachers++;
      }
    }
    days.push(day);
  }
  return days;
}

export interface PersonalSummary {
  pending: number;
  approvedDaysThisYear: number;
  byType: Record<string, number>;
  nextLeave: { fromDate: string; toDate: string } | null;
  awayToday: boolean;
}

/** The requester's own numbers: pending, days taken this year by type, next approved leave. */
export function summarisePersonal(rows: (BoardRow & { leaveType: string })[], today: string): PersonalSummary {
  const out: PersonalSummary = { pending: 0, approvedDaysThisYear: 0, byType: {}, nextLeave: null, awayToday: false };
  const year = today.slice(0, 4);
  for (const r of rows) {
    if (r.status === "pending") out.pending++;
    if (r.status !== "approved") continue;
    if (r.fromDate.slice(0, 4) === year) {
      const d = daysOf(r);
      out.approvedDaysThisYear += d;
      out.byType[r.leaveType] = (out.byType[r.leaveType] ?? 0) + d;
    }
    if (r.fromDate <= today && today <= r.toDate) out.awayToday = true;
    if (r.toDate >= today && (!out.nextLeave || r.fromDate < out.nextLeave.fromDate)) {
      out.nextLeave = { fromDate: r.fromDate, toDate: r.toDate };
    }
  }
  return out;
}
