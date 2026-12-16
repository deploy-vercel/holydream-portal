import { z } from "zod";

export const NOTICE_TYPES = ["general", "urgent", "exam", "event", "fee", "holiday"] as const;
export const NOTICE_STATUSES = ["draft", "published", "archived"] as const;
export const AUDIENCES = ["student", "teacher"] as const;

const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const optionalLocalDateTime = z
  .string()
  .optional()
  .refine((v) => !v || LOCAL_DATETIME.test(v), "Enter a valid date and time");

const noticeBase = z.object({
  title: z.string().trim().min(2, "Enter a title").max(200),
  body: z.string().trim().min(5, "Enter the notice body").max(5000),
  noticeType: z.enum(NOTICE_TYPES, { message: "Choose a type" }),
  isPinned: z.boolean(),
  publishAt: optionalLocalDateTime,
  expiresAt: optionalLocalDateTime,
  targets: z.array(z.object({
    audience: z.enum(AUDIENCES),
    classId: z.string().uuid().optional(),
    sectionId: z.string().uuid().optional(),
    teacherId: z.string().uuid().optional(),
    studentId: z.string().uuid().optional(),
  })).min(1, "Choose at least one audience"),
});

type NoticeFields = z.infer<typeof noticeBase>;

/** Cross-field rules, shared by create and update. */
function checkNotice(v: NoticeFields, ctx: z.RefinementCtx) {
  if (v.publishAt && v.expiresAt && v.expiresAt <= v.publishAt) {
    ctx.addIssue({ code: "custom", message: "Expiry must be after the publish time", path: ["expiresAt"] });
  }
  v.targets.forEach((t, i) => {
    // The database requires a class whenever a section is given.
    if (t.sectionId && !t.classId) ctx.addIssue({ code: "custom", message: "Choose the class of this section", path: ["targets", i] });
  });
}

export const createNoticeSchema = noticeBase.superRefine(checkNotice);

export type CreateNoticeInput = z.infer<typeof createNoticeSchema>;

export const updateNoticeSchema = noticeBase.extend({ id: z.uuid() }).superRefine(checkNotice);

export const publishNoticeSchema = z.object({ id: z.uuid() });
export const archiveNoticeSchema = z.object({ id: z.uuid() });
export const deleteNoticeSchema = z.object({ id: z.uuid() });
