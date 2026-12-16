import { describe, expect, it } from "vitest";
import { canChangeStatus, countStatuses, examPhase, nextStepHint, pct, phaseHint, plural } from "@/features/exams/exam-meta";

describe("exam workflow", () => {
  it("allows only the moves the status action may make", () => {
    expect(canChangeStatus("draft", "marks_entry")).toBe(true);
    expect(canChangeStatus("marks_entry", "completed")).toBe(true);
    expect(canChangeStatus("completed", "marks_entry")).toBe(true);
    expect(canChangeStatus("draft", "published")).toBe(false);
    expect(canChangeStatus("completed", "published")).toBe(false);
    expect(canChangeStatus("published", "completed")).toBe(false);
    expect(canChangeStatus("draft", "completed")).toBe(false);
  });

  it("counts statuses and suggests the next step", () => {
    const counts = countStatuses(["draft", "draft", "marks_entry", "published"]);
    expect(counts).toEqual({ draft: 2, marks_entry: 1, completed: 0, published: 1 });
    expect(nextStepHint(counts)).toMatch(/2 classes still in setup/);
    expect(nextStepHint(countStatuses([]))).toMatch(/Add the classes/);
    expect(nextStepHint(countStatuses(["published"]))).toMatch(/All results are published/);
    expect(nextStepHint(countStatuses(["completed"]))).toMatch(/ready to publish/);
  });

  it("computes progress percentages safely", () => {
    expect(pct(1, 4)).toBe(25);
    expect(pct(0, 0)).toBeNull();
    expect(pct(9, 4)).toBe(100);
    expect(plural(1, "class", "classes")).toBe("1 class");
    expect(plural(2, "class", "classes")).toBe("2 classes");
  });
});

describe("exam schedule", () => {
  it("places an exam on the calendar", () => {
    expect(examPhase(null, null, "2026-03-05")).toBe("unscheduled");
    expect(examPhase("2026-03-10", "2026-03-15", "2026-03-05")).toBe("upcoming");
    expect(examPhase("2026-03-01", "2026-03-10", "2026-03-05")).toBe("ongoing");
    expect(examPhase("2026-03-01", "2026-03-10", "2026-03-10")).toBe("ongoing");
    expect(examPhase("2026-03-01", "2026-03-10", "2026-03-11")).toBe("finished");
    expect(examPhase("2026-03-05", null, "2026-03-05")).toBe("ongoing");
  });

  it("describes the timing in words", () => {
    expect(phaseHint("2026-03-10", "2026-03-15", "2026-03-05")).toBe("Starts in 5 days");
    expect(phaseHint("2026-03-06", "2026-03-15", "2026-03-05")).toBe("Starts in 1 day");
    expect(phaseHint("2026-03-01", "2026-03-05", "2026-03-03")).toBe("Day 3 of 5");
    expect(phaseHint("2026-03-01", "2026-03-05", "2026-03-08")).toBe("Ended 3 days ago");
  });
});
