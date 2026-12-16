/**
 * Pure grading and result calculation functions (blueprint Phase 6).
 * No database access: takes grade bands and marks, returns grades and GPAs.
 * Unit-testable so the calculation can be verified against hand-worked samples.
 */

export interface GradeBand {
  gradeLabel: string;
  minPercent: string;
  maxPercent: string;
  gradePoint: string;
  isFail: boolean;
}

export interface SubjectMark {
  marksObtained: string | null;
  fullMarks: string;
  passMarks: string;
  isOptional: boolean;
  countsInTotal: boolean;
  markStatus: string;
}

export interface SubjectResult {
  marksObtained: string | null;
  fullMarks: string;
  percentage: number | null;
  gradeLabel: string | null;
  gradePoint: number | null;
  isPass: boolean | null;
}

export interface ExamResult {
  totalMarks: string;
  totalFullMarks: string;
  percentage: number;
  gpa: number | null;
  gradeLabel: string | null;
  resultStatus: "pass" | "fail" | "incomplete";
  failedSubjectCount: number;
  subjects: SubjectResult[];
}

function toNum(v: string): number {
  return Number(v);
}

/** Find the grade band for a percentage. Returns the first matching band (bands should be ordered). */
export function gradeForPercent(percent: number, bands: GradeBand[]): GradeBand | null {
  for (const b of bands) {
    if (percent >= toNum(b.minPercent) && percent <= toNum(b.maxPercent)) return b;
  }
  return null;
}

/** Calculate per-subject results from raw marks. */
export function calculateSubjectResults(marks: SubjectMark[], bands: GradeBand[]): SubjectResult[] {
  return marks.map((m) => {
    if (m.markStatus === "absent" || m.markStatus === "pending") {
      return { marksObtained: null, fullMarks: m.fullMarks, percentage: null, gradeLabel: null, gradePoint: null, isPass: null };
    }
    if (m.markStatus === "exempt") {
      return { marksObtained: null, fullMarks: m.fullMarks, percentage: null, gradeLabel: null, gradePoint: null, isPass: true };
    }
    const obtained = toNum(m.marksObtained ?? "0");
    const full = toNum(m.fullMarks);
    const percent = full > 0 ? (obtained / full) * 100 : 0;
    const band = gradeForPercent(percent, bands);
    return {
      marksObtained: m.marksObtained,
      fullMarks: m.fullMarks,
      percentage: Math.round(percent * 100) / 100,
      gradeLabel: band?.gradeLabel ?? null,
      gradePoint: band ? toNum(band.gradePoint) : null,
      isPass: band ? !band.isFail : null,
    };
  });
}

/** Calculate overall result: total, percentage, GPA, pass/fail. */
export function calculateOverallResult(subjects: SubjectResult[], marks: SubjectMark[], bands: GradeBand[], overallPassPercent?: number): ExamResult {
  let totalMarks = 0;
  let totalFullMarks = 0;
  let totalGradePoints = 0;
  let countedSubjects = 0;
  let failedCount = 0;
  let hasIncomplete = false;

  for (let i = 0; i < subjects.length; i++) {
    const s = subjects[i];
    const m = marks[i];
    if (!m || !m.countsInTotal) continue;
    if (s.percentage === null) { hasIncomplete = true; continue; }
    totalMarks += toNum(s.marksObtained ?? "0");
    totalFullMarks += toNum(s.fullMarks);
    if (s.gradePoint !== null) { totalGradePoints += s.gradePoint; countedSubjects++; }
    if (s.isPass === false) failedCount++;
  }

  const percentage = totalFullMarks > 0 ? Math.round((totalMarks / totalFullMarks) * 10000) / 100 : 0;
  const gpa = countedSubjects > 0 ? Math.round((totalGradePoints / countedSubjects) * 100) / 100 : null;

  const passThreshold = overallPassPercent ?? 33;
  let resultStatus: ExamResult["resultStatus"];
  if (hasIncomplete) resultStatus = "incomplete";
  else if (failedCount > 0 || percentage < passThreshold) resultStatus = "fail";
  else resultStatus = "pass";

  const overallBand = gradeForPercent(percentage, bands);

  return {
    totalMarks: totalMarks.toFixed(2),
    totalFullMarks: totalFullMarks.toFixed(2),
    percentage,
    gpa,
    gradeLabel: overallBand?.gradeLabel ?? null,
    resultStatus,
    failedSubjectCount: failedCount,
    subjects,
  };
}

/** Dense ranking by percentage: equal percentages share a position. */
function denseRank(items: { id: string; percentage: number }[]): Map<string, number> {
  const sorted = [...items].sort((a, b) => b.percentage - a.percentage);
  const ranks = new Map<string, number>();
  let pos = 0;
  let prevPct: number | null = null;
  for (const r of sorted) {
    if (prevPct === null || r.percentage !== prevPct) pos++;
    ranks.set(r.id, pos);
    prevPct = r.percentage;
  }
  return ranks;
}

/**
 * Assign class and section positions based on percentage (ties get the same position).
 * The section position is ranked within each section; without a `sectionId` the whole
 * list is treated as one section.
 */
export function assignPositions(results: { id: string; percentage: number; sectionId?: string }[]): Map<string, { classPos: number; sectionPos: number }> {
  const classRanks = denseRank(results);
  const bySection = new Map<string, { id: string; percentage: number }[]>();
  for (const r of results) {
    const key = r.sectionId ?? "";
    const group = bySection.get(key) ?? [];
    group.push(r);
    bySection.set(key, group);
  }
  const sectionRanks = new Map<string, number>();
  for (const group of bySection.values()) for (const [id, rank] of denseRank(group)) sectionRanks.set(id, rank);

  const positions = new Map<string, { classPos: number; sectionPos: number }>();
  for (const r of results) positions.set(r.id, { classPos: classRanks.get(r.id) ?? 0, sectionPos: sectionRanks.get(r.id) ?? 0 });
  return positions;
}
