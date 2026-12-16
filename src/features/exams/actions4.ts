"use server";

import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { secureAction } from "@/lib/secure-action";
import { examClasses, examResults } from "@/db/schema";
import { publishResultsSchema, unpublishResultsSchema } from "./schemas";

function refresh() {
  revalidatePath("/admin/exams");
  revalidatePath("/admin/exams/[id]", "page");
  revalidatePath("/teacher/marks");
  revalidatePath("/admin/results");
}

export const publishResultsAction = secureAction("results.publish", {
  permission: "results.publish",
  rateLimitPerMinute: 10,
  schema: publishResultsSchema,
  handler: async (input, { tx, audit, user }) => {
    const [ec] = await tx.select().from(examClasses).where(eq(examClasses.id, input.examClassId)).limit(1);
    if (!ec) throw new AppError("NOT_FOUND", "Exam class not found.");
    if (ec.status === "published") throw new AppError("INVALID_STATE", "These results are already published.");
    if (ec.status !== "completed") throw new AppError("INVALID_STATE", "Close marks entry and calculate results before publishing.");
    const [{ n }] = await tx.select({ n: count() }).from(examResults).where(eq(examResults.examClassId, input.examClassId));
    if (n === 0) throw new AppError("INVALID_STATE", "There are no calculated results to publish. Calculate results first.");
    await tx.update(examResults).set({ isPublished: true }).where(eq(examResults.examClassId, input.examClassId));
    await tx.update(examClasses).set({ status: "published", publishedAt: new Date(), publishedBy: user.id }).where(eq(examClasses.id, input.examClassId));
    await audit({ action: "results.publish", module: "exams", recordType: "exam_class", recordId: input.examClassId, summary: `Published results for ${n} students` });
    refresh();
    return { ok: true, count: n };
  },
});

export const unpublishResultsAction = secureAction("results.unpublish", {
  permission: "results.unpublish",
  rateLimitPerMinute: 5,
  schema: unpublishResultsSchema,
  handler: async (input, { tx, audit }) => {
    const [ec] = await tx.select().from(examClasses).where(eq(examClasses.id, input.examClassId)).limit(1);
    if (!ec) throw new AppError("NOT_FOUND", "Exam class not found.");
    if (ec.status !== "published") throw new AppError("INVALID_STATE", "These results are not published.");
    await tx.update(examResults).set({ isPublished: false }).where(eq(examResults.examClassId, input.examClassId));
    await tx.update(examClasses).set({ status: "completed", publishedAt: null, publishedBy: null }).where(eq(examClasses.id, input.examClassId));
    await audit({ action: "results.unpublish", module: "exams", recordType: "exam_class", recordId: input.examClassId, summary: "Unpublished results" });
    refresh();
    return { ok: true };
  },
});
