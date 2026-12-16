/**
 * Plain, serialisable shapes and pure helpers for the section details page.
 * No server-only imports, so server and client components can share them.
 */

export interface SectionInfo {
  id: string;
  name: string;
  capacity: number | null;
  room: string | null;
  classId: string;
  className: string;
  levelOrder: number;
  sessionId: string;
  sessionName: string;
  classTeacherId: string | null;
  classTeacherName: string | null;
  classTeacherPhotoId: string | null;
  classTeacherPhone: string | null;
}

export interface SectionStudentRow {
  enrollmentId: string;
  studentId: string;
  fullName: string;
  studentCode: string;
  gender: string;
  photoFileId: string | null;
  rollNo: number | null;
  /** Today's attendance status, or null when not marked. */
  todayStatus: string | null;
  present: number;
  absent: number;
  late: number;
  leave: number;
}

export interface SectionResultRow {
  enrollmentId: string;
  examClassId: string;
  examName: string;
  examType: string;
  startDate: string | null;
  status: string;
  percentage: number;
  gradeLabel: string | null;
  resultStatus: string;
  position: number | null;
}

export interface AttendanceDay {
  date: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
}

export interface SectionNotice {
  id: string;
  title: string;
  body: string;
  noticeType: string;
  isPinned: boolean;
  publishedAt: string | null;
}

export interface Topper {
  enrollmentId: string;
  name: string;
  percentage: number;
  gradeLabel: string | null;
}

export interface ExamSummary {
  examClassId: string;
  examName: string;
  examType: string;
  startDate: string | null;
  status: string;
  total: number;
  passed: number;
  failed: number;
  avg: number;
  top: number;
  toppers: Topper[];
}

interface Counts {
  present: number;
  absent: number;
  late: number;
  leave: number;
}

/** Share of marked days a student (or group) was in school: present or late. Null when nothing is marked. */
export function attendanceRate(c: Counts): number | null {
  const total = c.present + c.absent + c.late + c.leave;
  if (total === 0) return null;
  return Math.round(((c.present + c.late) / total) * 100);
}

export function sumCounts(items: Counts[]): Counts {
  return items.reduce(
    (a, c) => ({ present: a.present + c.present, absent: a.absent + c.absent, late: a.late + c.late, leave: a.leave + c.leave }),
    { present: 0, absent: 0, late: 0, leave: 0 },
  );
}

/** One summary per exam, in the order the rows arrive (newest first). */
export function summariseExams(rows: SectionResultRow[], nameOf: Map<string, string>): ExamSummary[] {
  const order: string[] = [];
  const groups = new Map<string, SectionResultRow[]>();
  for (const r of rows) {
    if (!groups.has(r.examClassId)) {
      groups.set(r.examClassId, []);
      order.push(r.examClassId);
    }
    groups.get(r.examClassId)!.push(r);
  }
  return order.map((id) => {
    const g = groups.get(id)!;
    const sorted = [...g].sort((a, b) => b.percentage - a.percentage);
    return {
      examClassId: id,
      examName: g[0].examName,
      examType: g[0].examType,
      startDate: g[0].startDate,
      status: g[0].status,
      total: g.length,
      passed: g.filter((r) => r.resultStatus === "pass").length,
      failed: g.filter((r) => r.resultStatus === "fail").length,
      avg: g.reduce((s, r) => s + r.percentage, 0) / g.length,
      top: sorted[0].percentage,
      toppers: sorted.slice(0, 3).map((r) => ({
        enrollmentId: r.enrollmentId,
        name: nameOf.get(r.enrollmentId) ?? "Student",
        percentage: r.percentage,
        gradeLabel: r.gradeLabel,
      })),
    };
  });
}

/** Rows arrive newest exam first, so the first row per student is their latest result. */
export function latestResults(rows: SectionResultRow[]): Map<string, SectionResultRow> {
  const map = new Map<string, SectionResultRow>();
  for (const r of rows) if (!map.has(r.enrollmentId)) map.set(r.enrollmentId, r);
  return map;
}

export const fmtPct = (n: number): string => `${Math.round(n * 10) / 10}%`;

export const EXAM_TYPE_LABEL: Record<string, string> = {
  class_test: "Class test",
  midterm: "Midterm",
  term: "Term",
  final: "Final",
  annual: "Annual",
  other: "Other",
};
