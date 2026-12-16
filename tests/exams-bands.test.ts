import { describe, expect, it } from "vitest";
import { SCALE_PRESETS, sortBandsDescending, validateBands, type BandInput } from "@/features/exams/grading-bands";
import { assignPositions } from "@/features/exams/grading";
import { createExamSchema, createGradingScaleSchema, setupExamClassesSchema } from "@/features/exams/schemas";

const band = (gradeLabel: string, minPercent: string, maxPercent: string, gradePoint = "1.00", isFail = false): BandInput => ({ gradeLabel, minPercent, maxPercent, gradePoint, isFail });

describe("validateBands", () => {
  it("accepts every built-in preset", () => {
    for (const p of SCALE_PRESETS) expect(validateBands(p.bands), p.key).toEqual([]);
  });

  it("accepts bands given in any order", () => {
    expect(validateBands([band("F", "0", "49.99"), band("A", "50", "100")])).toEqual([]);
  });

  it("reports a gap between bands", () => {
    const issues = validateBands([band("A", "80", "100"), band("B", "50", "79"), band("F", "0", "49.99")]);
    expect(issues.some((i) => /79\.01% to 79\.99%/.test(i.message))).toBe(true);
  });

  it("reports when the top or bottom is not covered", () => {
    expect(validateBands([band("A", "10", "100")]).some((i) => /0% to 9\.99%/.test(i.message))).toBe(true);
    expect(validateBands([band("A", "0", "90")]).some((i) => /90\.01% to 100%/.test(i.message))).toBe(true);
  });

  it("flags the band that starts inside another band's range", () => {
    // B (40-60) runs into A (50-100): A starts before B has ended, so A is the row marked.
    const issues = validateBands([band("A", "50", "100"), band("B", "40", "60"), band("F", "0", "39.99")]);
    const overlap = issues.find((i) => /overlaps/.test(i.message));
    expect(overlap?.index).toBe(0);
    expect(overlap?.message).toMatch(/"A"/);
  });

  it("does not report an overlap for bands that touch without sharing a hundredth", () => {
    expect(validateBands([band("A", "50", "100"), band("F", "0", "49.99")])).toEqual([]);
    expect(validateBands([band("A", "50", "100"), band("F", "0", "50")]).some((i) => /overlaps/.test(i.message))).toBe(true);
  });

  it("reports bad rows: duplicate label, reversed range, over 100, not a number, bad GPA", () => {
    expect(validateBands([band("A", "0", "50"), band("a", "50.01", "100")]).some((i) => /more than once/.test(i.message))).toBe(true);
    expect(validateBands([band("A", "60", "40")]).some((i) => /above the highest/.test(i.message))).toBe(true);
    expect(validateBands([band("A", "0", "120")]).some((i) => /more than 100/.test(i.message))).toBe(true);
    expect(validateBands([band("A", "x", "100")]).some((i) => /numbers/.test(i.message))).toBe(true);
    expect(validateBands([band("A", "0", "100", "abc")]).some((i) => /grade point/.test(i.message))).toBe(true);
    expect(validateBands([band("", "0", "100")]).some((i) => /label/.test(i.message))).toBe(true);
  });

  it("needs at least one band", () => {
    expect(validateBands([])).toHaveLength(1);
  });

  it("sorts highest first", () => {
    expect(sortBandsDescending([band("F", "0", "49.99"), band("A", "80", "100"), band("B", "50", "79.99")]).map((b) => b.gradeLabel)).toEqual(["A", "B", "F"]);
  });
});

describe("exam schemas", () => {
  const sessionId = "6f1c1d4e-0a73-4a43-9d3e-7b2b2c1f1111";
  const ok = { sessionId, name: "Term 1", examType: "term" as const };

  it("accepts a valid exam and rejects an end date before the start", () => {
    expect(createExamSchema.safeParse({ ...ok, startDate: "2026-03-01", endDate: "2026-03-10" }).success).toBe(true);
    expect(createExamSchema.safeParse({ ...ok, startDate: "2026-03-10", endDate: "2026-03-01" }).success).toBe(false);
    expect(createExamSchema.safeParse({ ...ok, startDate: "2026-03-10" }).success).toBe(true);
  });

  it("limits the result weight to 0-100", () => {
    expect(createExamSchema.safeParse({ ...ok, resultWeight: "37.5" }).success).toBe(true);
    for (const w of ["0", "101", "abc", "-5"]) expect(createExamSchema.safeParse({ ...ok, resultWeight: w }).success, w).toBe(false);
  });

  it("requires at least one class when setting up an exam", () => {
    const base = { examinationId: sessionId, gradingScaleId: sessionId, requireApproval: false };
    expect(setupExamClassesSchema.safeParse({ ...base, classIds: [] }).success).toBe(false);
    expect(setupExamClassesSchema.safeParse({ ...base, classIds: [sessionId] }).success).toBe(true);
    expect(setupExamClassesSchema.safeParse({ ...base, classIds: [sessionId], overallPassPercent: "150" }).success).toBe(false);
  });

  it("rejects a grading scale whose bands have a gap", () => {
    const scale = (bands: BandInput[]) => ({ name: "S", isDefault: false, maxGradePoint: "5.00", grades: bands.map((b, i) => ({ ...b, sortOrder: i })) });
    expect(createGradingScaleSchema.safeParse(scale(SCALE_PRESETS[0].bands)).success).toBe(true);
    expect(createGradingScaleSchema.safeParse(scale([band("A", "80", "100"), band("F", "0", "50")])).success).toBe(false);
  });
});

describe("assignPositions", () => {
  it("ranks the class together and each section on its own, with ties sharing a place", () => {
    const pos = assignPositions([
      { id: "a1", percentage: 90, sectionId: "A" },
      { id: "a2", percentage: 70, sectionId: "A" },
      { id: "b1", percentage: 80, sectionId: "B" },
      { id: "b2", percentage: 80, sectionId: "B" },
      { id: "b3", percentage: 60, sectionId: "B" },
    ]);
    expect(pos.get("a1")).toEqual({ classPos: 1, sectionPos: 1 });
    expect(pos.get("b1")).toEqual({ classPos: 2, sectionPos: 1 });
    expect(pos.get("b2")).toEqual({ classPos: 2, sectionPos: 1 });
    expect(pos.get("a2")).toEqual({ classPos: 3, sectionPos: 2 });
    expect(pos.get("b3")).toEqual({ classPos: 4, sectionPos: 2 });
  });

  it("still works when no sections are given", () => {
    const pos = assignPositions([{ id: "x", percentage: 50 }, { id: "y", percentage: 70 }]);
    expect(pos.get("y")).toEqual({ classPos: 1, sectionPos: 1 });
    expect(pos.get("x")).toEqual({ classPos: 2, sectionPos: 2 });
  });
});
