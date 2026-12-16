import { describe, expect, it } from "vitest";
import { cellText, columnStats, gradePreview, parseMarkCell, splitPaste } from "@/features/exams/marks-entry";
import type { GradeBand } from "@/features/exams/grading";

const bands: GradeBand[] = [
  { gradeLabel: "A+", minPercent: "80", maxPercent: "100", gradePoint: "5.00", isFail: false },
  { gradeLabel: "B", minPercent: "50", maxPercent: "79.99", gradePoint: "3.00", isFail: false },
  { gradeLabel: "F", minPercent: "0", maxPercent: "49.99", gradePoint: "0.00", isFail: true },
];

describe("parseMarkCell", () => {
  it("reads numbers as scored", () => {
    expect(parseMarkCell("85", 100)).toEqual({ status: "scored", marks: "85", error: null });
    expect(parseMarkCell(" 72.5 ", 100)).toEqual({ status: "scored", marks: "72.5", error: null });
    expect(parseMarkCell("0", 100)).toEqual({ status: "scored", marks: "0", error: null });
  });

  it("normalises leading zeros and trailing zeros", () => {
    expect(parseMarkCell("085", 100).marks).toBe("85");
    expect(parseMarkCell("85.50", 100).marks).toBe("85.5");
  });

  it("reads A and E shortcuts, in any case", () => {
    for (const t of ["A", "a", "ab", "AB", "absent"]) expect(parseMarkCell(t, 100).status).toBe("absent");
    for (const t of ["E", "e", "ex", "exempt"]) expect(parseMarkCell(t, 100).status).toBe("exempt");
  });

  it("treats blank as pending, not an error", () => {
    expect(parseMarkCell("", 100)).toEqual({ status: "pending", marks: null, error: null });
    expect(parseMarkCell("   ", 100).error).toBeNull();
  });

  it("rejects marks above the full marks but accepts the maximum", () => {
    expect(parseMarkCell("100", 100).error).toBeNull();
    expect(parseMarkCell("101", 100).error).toMatch(/more than 100/);
    expect(parseMarkCell("50.5", 50).error).toMatch(/more than 50/);
  });

  it("rejects text, negatives and too many decimals", () => {
    for (const t of ["abc", "-5", "5.555", "1e3", "12,5"]) expect(parseMarkCell(t, 100).error, t).not.toBeNull();
  });
});

describe("cellText", () => {
  it("round-trips saved values", () => {
    expect(cellText("scored", "85.00")).toBe("85");
    expect(cellText("scored", "72.50")).toBe("72.5");
    expect(cellText("absent", null)).toBe("A");
    expect(cellText("exempt", null)).toBe("E");
    expect(cellText("pending", null)).toBe("");
  });
});

describe("splitPaste", () => {
  it("splits spreadsheet rows and drops trailing blank lines", () => {
    expect(splitPaste("80\n72\n\n")).toEqual(["80", "72"]);
    expect(splitPaste("80\r\n72\r\n")).toEqual(["80", "72"]);
  });

  it("keeps blanks in the middle so rows stay aligned", () => {
    expect(splitPaste("80\n\n60")).toEqual(["80", "", "60"]);
  });

  it("uses the last column when several are pasted", () => {
    expect(splitPaste("1\tAmina\t85\n2\tBilal\tA")).toEqual(["85", "A"]);
  });
});

describe("gradePreview", () => {
  it("grades scored cells by percentage of full marks", () => {
    expect(gradePreview(parseMarkCell("85", 100), 100, bands)).toEqual({ label: "A+", isFail: false });
    expect(gradePreview(parseMarkCell("20", 40), 40, bands)).toEqual({ label: "B", isFail: false });
    expect(gradePreview(parseMarkCell("10", 100), 100, bands)).toEqual({ label: "F", isFail: true });
  });

  it("gives no grade to absent, exempt, pending or invalid cells", () => {
    for (const t of ["A", "E", "", "999"]) expect(gradePreview(parseMarkCell(t, 100), 100, bands)).toBeNull();
  });
});

describe("columnStats", () => {
  const cells = ["90", "60", "30", "A", "E", ""].map((t) => parseMarkCell(t, 100));

  it("counts every kind of entry", () => {
    const s = columnStats(cells, 100, bands);
    expect(s).toMatchObject({ total: 6, scored: 3, absent: 1, exempt: 1, pending: 1, entered: 5 });
  });

  it("works out pass, fail and the spread from the grade bands", () => {
    const s = columnStats(cells, 100, bands);
    expect(s).toMatchObject({ pass: 2, fail: 1, highest: 90, lowest: 30 });
    expect(s.average).toBe(60);
  });

  it("ignores cells with errors and handles an empty column", () => {
    const s = columnStats([parseMarkCell("500", 100), parseMarkCell("70", 100)], 100, bands);
    expect(s).toMatchObject({ scored: 1, pending: 1, entered: 1, average: 70 });
    const empty = columnStats([], 100, bands);
    expect(empty).toMatchObject({ total: 0, average: null, highest: null, lowest: null });
  });
});
