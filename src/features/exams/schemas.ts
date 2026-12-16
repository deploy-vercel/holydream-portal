import { z } from "zod";
import { isoDate } from "@/lib/validators";
import { validateBands } from "./grading-bands";

export const EXAM_TYPES = ["class_test", "midterm", "term", "final", "annual", "other"] as const;
export const EXAM_CLASS_STATUSES = ["draft", "marks_entry", "completed", "published"] as const;
export const MARK_STATUSES = ["pending", "scored", "absent", "exempt"] as const;
export const RESULT_STATUSES = ["pass", "fail", "incomplete", "withheld"] as const;

/* ------------------------------------------------------------------ */
/* Grading Scales                                                     */
/* ------------------------------------------------------------------ */

export const createGradingScaleSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name").max(100),
    description: z.string().max(500).optional(),
    isDefault: z.boolean(),
    maxGradePoint: z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a number such as 5.00"),
    grades: z.array(z.object({
      gradeLabel: z.string().trim().min(1),
      minPercent: z.string().trim().regex(/^\d{1,5}(\.\d{1,2})?$/, "Enter a number"),
      maxPercent: z.string().trim().regex(/^\d{1,5}(\.\d{1,2})?$/, "Enter a number"),
      gradePoint: z.string().trim().regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a number"),
      isFail: z.boolean(),
      sortOrder: z.number().int().min(0),
    })).min(1, "Add at least one grade band").max(30),
  })
  .superRefine((value, ctx) => {
    // Same rule the form shows live: bands must cover 0-100 with no gap and no overlap.
    for (const issue of validateBands(value.grades)) {
      ctx.addIssue({ code: "custom", message: issue.message, path: ["grades"] });
    }
  });

/* ------------------------------------------------------------------ */
/* Examinations                                                       */
/* ------------------------------------------------------------------ */

const examFields = z.object({
  sessionId: z.uuid("Choose a session"),
  name: z.string().trim().min(1, "Enter an exam name").max(200),
  examType: z.enum(EXAM_TYPES, { message: "Choose a type" }),
  startDate: isoDate("start date").optional(),
  endDate: isoDate("end date").optional(),
  resultWeight: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a number such as 100 or 37.5")
    .refine((v) => Number(v) > 0 && Number(v) <= 100, "Weight must be above 0 and at most 100")
    .optional(),
});

const endNotBeforeStart = {
  check: (v: { startDate?: string; endDate?: string }) => !v.startDate || !v.endDate || v.endDate >= v.startDate,
  params: { message: "The end date cannot be before the start date", path: ["endDate"] },
};

export const createExamSchema = examFields.refine(endNotBeforeStart.check, endNotBeforeStart.params);

export type CreateExamInput = z.infer<typeof createExamSchema>;

export const updateExamSchema = examFields
  .extend({ id: z.uuid() })
  .refine(endNotBeforeStart.check, endNotBeforeStart.params);

/* ------------------------------------------------------------------ */
/* Exam Classes                                                       */
/* ------------------------------------------------------------------ */

export const setupExamClassesSchema = z.object({
  examinationId: z.uuid(),
  classIds: z.array(z.uuid()).min(1, "Choose at least one class").max(100),
  gradingScaleId: z.uuid("Choose a grading scale"),
  overallPassPercent: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a number such as 40")
    .refine((v) => Number(v) <= 100, "Cannot be more than 100")
    .optional(),
  requireApproval: z.boolean(),
});

export const changeExamClassStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(EXAM_CLASS_STATUSES),
});

export const removeExamClassSchema = z.object({ id: z.uuid() });

/* ------------------------------------------------------------------ */
/* Marks Entry                                                        */
/* ------------------------------------------------------------------ */

export const marksEntrySchema = z.object({
  examSubjectId: z.uuid(),
  records: z.array(z.object({
    enrollmentId: z.uuid(),
    markStatus: z.enum(MARK_STATUSES),
    marksObtained: z.string().optional(),
  })).min(1),
});

export type MarksEntryInput = z.infer<typeof marksEntrySchema>;

/* ------------------------------------------------------------------ */
/* Results                                                            */
/* ------------------------------------------------------------------ */

export const calculateResultsSchema = z.object({ examClassId: z.uuid() });
export const publishResultsSchema = z.object({ examClassId: z.uuid() });
export const unpublishResultsSchema = z.object({ examClassId: z.uuid() });

export const correctResultSchema = z.object({
  examResultId: z.uuid(),
  reason: z.string().trim().min(5, "Give a reason").max(500),
  subjectCorrections: z.array(z.object({
    examResultSubjectId: z.uuid(),
    marksObtained: z.string().trim().regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter marks"),
  })).optional(),
});

/* ------------------------------------------------------------------ */
/* Report Card Remarks                                                */
/* ------------------------------------------------------------------ */

export const saveRemarksSchema = z.object({
  examClassId: z.uuid(),
  enrollmentId: z.uuid(),
  classTeacherRemark: z.string().max(1000).optional(),
  adminRemark: z.string().max(1000).optional(),
  conductGrade: z.string().max(20).optional(),
});
