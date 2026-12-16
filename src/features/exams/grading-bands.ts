/**
 * Validation and presets for grading scale bands. Pure, so the form (live
 * feedback), the Server Action (the real check) and the tests all share it.
 *
 * Percentages are compared in hundredths (79.99 -> 7999) so there is no
 * floating-point error. A scale must cover 0 to 100 with no gap and no overlap:
 * 70-79.99 followed by 80-89.99 is complete; 70-79 followed by 80-89 leaves
 * 79.01-79.99 without a grade.
 */

export interface BandInput {
  gradeLabel: string;
  minPercent: string;
  maxPercent: string;
  gradePoint: string;
  isFail: boolean;
}

export interface BandIssue {
  /** Row the problem belongs to, or null for a whole-scale problem. */
  index: number | null;
  message: string;
}

const PERCENT = /^\d{1,3}(\.\d{1,2})?$/;
const POINT = /^\d(\.\d{1,2})?$/;

function hundredths(value: string): number | null {
  const text = value.trim();
  return PERCENT.test(text) ? Math.round(Number(text) * 100) : null;
}

function show(h: number): string {
  return String(h / 100);
}

export function validateBands(bands: BandInput[]): BandIssue[] {
  if (bands.length === 0) return [{ index: null, message: "Add at least one grade band." }];

  const issues: BandIssue[] = [];
  const labels = new Set<string>();
  const valid: { index: number; label: string; min: number; max: number }[] = [];

  bands.forEach((band, index) => {
    const row = `Band ${index + 1}`;
    const label = band.gradeLabel.trim();
    if (!label) issues.push({ index, message: `${row}: enter a grade label.` });
    else if (labels.has(label.toLowerCase())) issues.push({ index, message: `${row}: "${label}" is used more than once.` });
    else labels.add(label.toLowerCase());

    if (!POINT.test(band.gradePoint.trim())) {
      issues.push({ index, message: `${row}: enter a grade point such as 4.00 (below 10).` });
    }

    const min = hundredths(band.minPercent);
    const max = hundredths(band.maxPercent);
    if (min === null || max === null) {
      issues.push({ index, message: `${row}: enter the range as numbers such as 80 or 79.99.` });
      return;
    }
    if (min > 10000 || max > 10000) {
      issues.push({ index, message: `${row}: a percentage cannot be more than 100.` });
      return;
    }
    if (min > max) {
      issues.push({ index, message: `${row}: the lowest percent is above the highest.` });
      return;
    }
    valid.push({ index, label: label || `Band ${index + 1}`, min, max });
  });

  valid.sort((a, b) => a.min - b.min);
  let next = 0; // the lowest hundredth not yet covered
  for (const band of valid) {
    if (band.min < next) {
      issues.push({ index: band.index, message: `"${band.label}" overlaps another band.` });
    } else if (band.min > next) {
      issues.push({ index: null, message: `No grade covers ${show(next)}% to ${show(band.min - 1)}%.` });
    }
    next = Math.max(next, band.max + 1);
  }
  if (valid.length > 0 && next <= 10000) {
    issues.push({ index: null, message: `No grade covers ${show(next)}% to 100%.` });
  }
  return issues;
}

/** Bands highest first, the order results are read in. Unparseable rows sort last. */
export function sortBandsDescending<T extends { minPercent: string }>(bands: T[]): T[] {
  const key = (b: T) => hundredths(b.minPercent) ?? -1;
  return [...bands].sort((a, b) => key(b) - key(a));
}

export interface ScalePreset {
  key: string;
  label: string;
  description: string;
  maxGradePoint: string;
  bands: BandInput[];
}

const band = (gradeLabel: string, minPercent: string, maxPercent: string, gradePoint: string, isFail = false): BandInput => ({
  gradeLabel, minPercent, maxPercent, gradePoint, isFail,
});

export const SCALE_PRESETS: ScalePreset[] = [
  {
    key: "gpa5",
    label: "GPA 5.0",
    description: "A+ to F on a 5-point scale (33% pass)",
    maxGradePoint: "5.00",
    bands: [
      band("A+", "80", "100", "5.00"),
      band("A", "70", "79.99", "4.00"),
      band("A-", "60", "69.99", "3.50"),
      band("B", "50", "59.99", "3.00"),
      band("C", "40", "49.99", "2.00"),
      band("D", "33", "39.99", "1.00"),
      band("F", "0", "32.99", "0.00", true),
    ],
  },
  {
    key: "gpa4",
    label: "GPA 4.0",
    description: "A to F on a 4-point scale (60% pass)",
    maxGradePoint: "4.00",
    bands: [
      band("A", "90", "100", "4.00"),
      band("B", "80", "89.99", "3.00"),
      band("C", "70", "79.99", "2.00"),
      band("D", "60", "69.99", "1.00"),
      band("F", "0", "59.99", "0.00", true),
    ],
  },
  {
    key: "passfail",
    label: "Pass / fail",
    description: "A single pass mark at 33%",
    maxGradePoint: "1.00",
    bands: [band("Pass", "33", "100", "1.00"), band("Fail", "0", "32.99", "0.00", true)],
  },
];
