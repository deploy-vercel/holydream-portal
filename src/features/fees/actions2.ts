"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { uniqueViolation } from "@/lib/db-errors";
import { secureAction } from "@/lib/secure-action";
import { paymentAllocations, paymentMethods, payments, studentEnrollments, studentFees } from "@/db/schema";
import { collectPaymentSchema, voidPaymentSchema } from "./schemas";
import { getSetting } from "@/lib/settings";

function refresh() { revalidatePath("/admin/fees"); revalidatePath("/admin/fees/collect"); revalidatePath("/student/fees"); }

/* ------------------------------------------------------------------ */
/* Collect Payment                                                    */
/* ------------------------------------------------------------------ */

export const collectPaymentAction = secureAction("fees.collect_payment", {
  permission: "fees.collect",
  rateLimitPerMinute: 30,
  schema: collectPaymentSchema,
  handler: async (input, { tx, audit, user }) => {
    const [method] = await tx.select().from(paymentMethods).where(eq(paymentMethods.id, input.methodId)).limit(1);
    if (!method || !method.isActive) throw new AppError("NOT_FOUND", "That payment method is not available.", { methodId: ["Choose another method"] });
    const reference = input.referenceNo?.trim() || null;
    if (method.requiresReference && !reference) {
      throw new AppError("VALIDATION", `${method.name} payments need a reference or transaction number.`, { referenceNo: ["Required for this method"] });
    }

    // Verify allocations match amount
    const allocTotal = input.allocations.reduce((sum, a) => sum + Number(a.amount), 0);
    if (Math.abs(allocTotal - Number(input.amount)) > 0.01) throw new AppError("VALIDATION", "Allocation amounts must equal the payment amount.");
    if (new Set(input.allocations.map((a) => a.studentFeeId)).size !== input.allocations.length) {
      throw new AppError("VALIDATION", "A fee item appears twice in this payment.");
    }

    // Every fee item must belong to THIS student, be open, and not be overpaid. The browser is never trusted for this.
    for (const a of input.allocations) {
      const [fee] = await tx
        .select({ netAmount: studentFees.netAmount, paidAmount: studentFees.paidAmount, status: studentFees.status, studentId: studentEnrollments.studentId })
        .from(studentFees)
        .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentFees.enrollmentId))
        .where(eq(studentFees.id, a.studentFeeId))
        .limit(1);
      if (!fee || fee.studentId !== input.studentId) throw new AppError("NOT_FOUND", "A selected fee item does not belong to this student.");
      if (fee.status === "paid" || fee.status === "cancelled") throw new AppError("INVALID_STATE", "A selected fee item is already settled. Reload and try again.");
      const remaining = Number(fee.netAmount) - Number(fee.paidAmount);
      if (Number(a.amount) > remaining + 0.001) throw new AppError("VALIDATION", "Payment exceeds the remaining balance for one fee item.");
    }

    // Generate the receipt number only after validation, so a rejected payment never burns a number.
    const prefix = await getSetting("receipt.prefix");
    const seqResult = await tx.execute<{ nextval: string }>(sql`select nextval('receipt_seq') as nextval`);
    const nextVal = seqResult.rows[0]?.nextval ?? "1";
    const receiptNo = `${prefix}-${String(nextVal).padStart(6, "0")}`;

    let payment: typeof payments.$inferSelect;
    try {
      [payment] = await tx.insert(payments).values({
        receiptNo, studentId: input.studentId, paymentDate: input.paymentDate, amount: input.amount,
        methodId: input.methodId, referenceNo: reference, payerName: input.payerName?.trim() || null,
        receivedBy: user.id, notes: input.notes?.trim() || null,
      }).returning();
    } catch (error) {
      if (uniqueViolation(error)) {
        throw new AppError("CONFLICT", `A ${method.name} payment with this reference was already recorded.`, { referenceNo: ["Already used"] });
      }
      throw error;
    }

    for (const a of input.allocations) {
      await tx.insert(paymentAllocations).values({ paymentId: payment.id, studentFeeId: a.studentFeeId, amount: a.amount });
      await tx.update(studentFees).set({
        paidAmount: sql`${studentFees.paidAmount} + ${a.amount}`,
        status: sql`case when ${studentFees.paidAmount} + ${a.amount} >= ${studentFees.netAmount} then 'paid' else 'partial' end`,
      }).where(eq(studentFees.id, a.studentFeeId));
    }

    await audit({ action: "payment.collect", module: "fees", recordType: "payment", recordId: payment.id, summary: `Payment ${receiptNo}: ${input.amount}`, newData: { receiptNo, amount: input.amount } });
    refresh();
    return { id: payment.id, receiptNo };
  },
});

/* ------------------------------------------------------------------ */
/* Void Payment                                                       */
/* ------------------------------------------------------------------ */

export const voidPaymentAction = secureAction("fees.void_payment", {
  permission: "payments.correct",
  rateLimitPerMinute: 10,
  schema: voidPaymentSchema,
  handler: async (input, { tx, audit, user }) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.id, input.id)).limit(1);
    if (!payment) throw new AppError("NOT_FOUND", "Payment not found.");
    if (payment.status === "voided") throw new AppError("INVALID_STATE", "Payment is already voided.");

    // Reverse allocations
    const allocs = await tx.select().from(paymentAllocations).where(eq(paymentAllocations.paymentId, input.id));
    for (const a of allocs) {
      await tx.update(studentFees).set({
        paidAmount: sql`${studentFees.paidAmount} - ${a.amount}`,
        status: sql`case when ${studentFees.paidAmount} - ${a.amount} <= 0 then 'unpaid' when ${studentFees.paidAmount} - ${a.amount} < ${studentFees.netAmount} then 'partial' else 'paid' end`,
      }).where(eq(studentFees.id, a.studentFeeId));
    }

    await tx.update(payments).set({ status: "voided", voidedAt: new Date(), voidedBy: user.id, voidReason: input.reason }).where(eq(payments.id, input.id));
    await audit({ action: "payment.void", module: "fees", recordType: "payment", recordId: input.id, summary: `Voided payment ${payment.receiptNo}`, newData: { reason: input.reason } });
    refresh();
    return { id: input.id };
  },
});
