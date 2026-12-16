"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { todayIn } from "@/lib/dates";
import { uniqueViolation } from "@/lib/db-errors";
import { secureAction } from "@/lib/secure-action";
import { getTimezone } from "@/lib/settings";
import { feeHeads, feeStructures, feeAdjustments, studentFees, studentEnrollments } from "@/db/schema";
import {
  createAdjustmentSchema,
  createFeeHeadSchema,
  createFeeStructureSchema,
  deleteFeeStructureSchema,
  generateDuesSchema,
  updateFeeHeadSchema,
} from "./schemas";

function refresh() { revalidatePath("/admin/fees"); revalidatePath("/student/fees"); }

/* ------------------------------------------------------------------ */
/* Fee Heads                                                          */
/* ------------------------------------------------------------------ */

const duplicateCode = () => new AppError("CONFLICT", "A fee head with this code already exists.", { code: ["Already used"] });

export const createFeeHeadAction = secureAction("fees.head_create", {
  permission: "fees.structure.manage",
  rateLimitPerMinute: 20,
  schema: createFeeHeadSchema,
  handler: async (input, { tx, audit }) => {
    try {
      const [row] = await tx.insert(feeHeads).values({ ...input, code: input.code.toUpperCase() }).returning();
      await audit({ action: "fee_head.create", module: "fees", recordType: "fee_head", recordId: row.id, summary: `Created fee head ${row.name}` });
      refresh();
      return { id: row.id };
    } catch (error) {
      throw uniqueViolation(error) ? duplicateCode() : error;
    }
  },
});

export const updateFeeHeadAction = secureAction("fees.head_update", {
  permission: "fees.structure.manage",
  rateLimitPerMinute: 20,
  schema: updateFeeHeadSchema,
  handler: async (input, { tx, audit }) => {
    const { id, ...data } = input;
    try {
      const [row] = await tx.update(feeHeads).set({ ...data, code: data.code.toUpperCase() }).where(eq(feeHeads.id, id)).returning();
      if (!row) throw new AppError("NOT_FOUND", "Fee head not found.");
      await audit({ action: "fee_head.update", module: "fees", recordType: "fee_head", recordId: id, summary: `Updated fee head ${row.name}` });
      refresh();
      return { id };
    } catch (error) {
      throw uniqueViolation(error) ? duplicateCode() : error;
    }
  },
});

/* ------------------------------------------------------------------ */
/* Fee Structures                                                     */
/* ------------------------------------------------------------------ */

export const createFeeStructureAction = secureAction("fees.structure_create", {
  permission: "fees.structure.manage",
  rateLimitPerMinute: 30,
  schema: createFeeStructureSchema,
  handler: async (input, { tx, audit }) => {
    try {
      const [row] = await tx.insert(feeStructures).values({ ...input, dueDay: input.dueDay ?? null }).returning();
      await audit({ action: "fee_structure.create", module: "fees", recordType: "fee_structure", recordId: row.id, summary: "Created fee structure" });
      refresh();
      return { id: row.id };
    } catch (error) {
      if (uniqueViolation(error)) {
        throw new AppError("CONFLICT", "This class already has an amount for that fee head this session. Delete it first to change the amount.", { feeHeadId: ["Already set for this class"] });
      }
      throw error;
    }
  },
});

export const deleteFeeStructureAction = secureAction("fees.structure_delete", {
  permission: "fees.structure.manage",
  rateLimitPerMinute: 10,
  schema: deleteFeeStructureSchema,
  handler: async (input, { tx, audit }) => {
    const deleted = await tx.delete(feeStructures).where(eq(feeStructures.id, input.id)).returning({ id: feeStructures.id });
    if (deleted.length === 0) throw new AppError("NOT_FOUND", "Fee structure not found.");
    await audit({ action: "fee_structure.delete", module: "fees", recordType: "fee_structure", recordId: input.id, summary: "Deleted fee structure" });
    refresh();
    return { id: input.id };
  },
});

/* ------------------------------------------------------------------ */
/* Fee Adjustments                                                    */
/* ------------------------------------------------------------------ */

export const createAdjustmentAction = secureAction("fees.adjustment_create", {
  permission: "fees.discount.manage",
  rateLimitPerMinute: 20,
  schema: createAdjustmentSchema,
  handler: async (input, { tx, audit, user }) => {
    const [row] = await tx.insert(feeAdjustments).values({ ...input, validTo: input.validTo ?? null, approvedBy: user.id }).returning();
    await audit({ action: "fee_adjustment.create", module: "fees", recordType: "fee_adjustment", recordId: row.id, summary: `${input.adjustmentType} of ${input.value} (${input.valueType})` });
    refresh();
    return row;
  },
});

/* ------------------------------------------------------------------ */
/* Dues Generation                                                    */
/* ------------------------------------------------------------------ */

export const generateDuesAction = secureAction("fees.generate_dues", {
  permission: "fees.collect",
  rateLimitPerMinute: 5,
  schema: generateDuesSchema,
  handler: async (input, { tx, audit }) => {
    const structures = await tx.select().from(feeStructures).where(and(eq(feeStructures.sessionId, input.sessionId), input.classId ? eq(feeStructures.classId, input.classId) : undefined));
    if (structures.length === 0) throw new AppError("NOT_FOUND", "No fee structures found for this session/class.");

    const enrollments = await tx
      .select({ id: studentEnrollments.id, studentId: studentEnrollments.studentId, classId: studentEnrollments.classId })
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.sessionId, input.sessionId), input.classId ? eq(studentEnrollments.classId, input.classId) : undefined, eq(studentEnrollments.status, "active")));

    // Bill the first day of the chosen month; default to the current month in the school's zone, not the server's.
    const periodMonth = `${(input.periodMonth ?? todayIn(await getTimezone())).slice(0, 7)}-01`;
    const headNames = new Map((await tx.select({ id: feeHeads.id, name: feeHeads.name }).from(feeHeads)).map((h) => [h.id, h.name]));

    let count = 0;
    for (const enrollment of enrollments) {
      const classStructures = structures.filter((s) => s.classId === enrollment.classId);
      for (const structure of classStructures) {

        // Apply active adjustments for this enrollment and fee head
        const adjustments = await tx
          .select()
          .from(feeAdjustments)
          .where(and(
            eq(feeAdjustments.enrollmentId, enrollment.id),
            eq(feeAdjustments.feeHeadId, structure.feeHeadId),
            eq(feeAdjustments.isActive, true),
            sql`${feeAdjustments.validFrom} <= ${periodMonth}`,
            sql`${feeAdjustments.validTo} is null or ${feeAdjustments.validTo} >= ${periodMonth}`,
          ));

        let discountAmount = "0";
        for (const adj of adjustments) {
          if (adj.valueType === "fixed") {
            discountAmount = (Number(discountAmount) + Number(adj.value)).toFixed(2);
          } else if (adj.valueType === "percent") {
            const pctDiscount = (Number(structure.amount) * Number(adj.value)) / 100;
            discountAmount = (Number(discountAmount) + pctDiscount).toFixed(2);
          }
        }
        // Cap discount at base amount
        if (Number(discountAmount) > Number(structure.amount)) discountAmount = structure.amount;

        // The unique index is partial (generated rows only), so no conflict target is named; any duplicate is skipped.
        const created = await tx.insert(studentFees).values({
          enrollmentId: enrollment.id, feeHeadId: structure.feeHeadId, feeStructureId: structure.id,
          source: "generated", periodMonth, title: headNames.get(structure.feeHeadId) ?? "Fee",
          baseAmount: structure.amount, discountAmount, dueDate: structure.dueDay ? `${periodMonth.slice(0, 8)}${String(structure.dueDay).padStart(2, "0")}` : null,
        }).onConflictDoNothing().returning({ id: studentFees.id });
        count += created.length;
      }
    }

    await audit({ action: "dues.generate", module: "fees", recordType: "student_fees", summary: `Generated ${count} fee records for ${periodMonth.slice(0, 7)}` });
    refresh();
    return { count };
  },
});
