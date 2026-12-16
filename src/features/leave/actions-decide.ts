"use server";

import { eq } from "drizzle-orm";
import { leaveRequests } from "@/db/schema";
import { AppError } from "@/lib/action-result";
import { todayIn } from "@/lib/dates";
import { secureAction } from "@/lib/secure-action";
import { getSettingTx } from "@/lib/settings";
import { actorMayDecide, isOwnLeave, loadLeaveActor } from "./access";
import { refreshLeave } from "./refresh";
import { revertLeaveAttendance } from "./revert";
import { cancelLeaveSchema, decideLeaveSchema, revokeLeaveSchema } from "./schemas";
import { applyLeaveToAttendance } from "./sync";

/**
 * Deciding, revoking and cancelling. The permission is "any signed-in user" at the
 * door on purpose: who may act on THIS request depends on the request (an Admin
 * decides anything, a class teacher only their own section's students, nobody
 * their own), so it is decided per request below from the database.
 */

export const decideLeaveAction = secureAction("leave.decide", {
  permission: null,
  rateLimitPerMinute: 30,
  schema: decideLeaveSchema,
  handler: async (input, { tx, audit, user }) => {
    const [leave] = await tx.select().from(leaveRequests).where(eq(leaveRequests.id, input.id)).for("update");
    if (!leave) throw new AppError("NOT_FOUND", "Leave request not found.");

    const actor = await loadLeaveActor(user);
    if (!(await actorMayDecide(tx, actor, leave))) throw new AppError("FORBIDDEN", "You cannot decide this request.");
    if (leave.status !== "pending") throw new AppError("INVALID_STATE", "This request has already been decided.");

    const [updated] = await tx
      .update(leaveRequests)
      .set({ status: input.decision, decidedBy: user.id, decidedAt: new Date(), decisionNote: input.note || null })
      .where(eq(leaveRequests.id, leave.id))
      .returning();

    let synced = { created: 0, converted: 0 };
    if (input.decision === "approved") {
      const today = todayIn(await getSettingTx(tx, "school.timezone"));
      synced = await applyLeaveToAttendance(tx, updated, today, user.id);
    }
    await audit({
      action: `leave.${input.decision}`,
      module: "leave",
      recordType: "leave_request",
      recordId: leave.id,
      summary: `${input.decision === "approved" ? "Approved" : "Rejected"} ${leave.studentId ? "student" : "teacher"} leave ${leave.fromDate} to ${leave.toDate}`,
      metadata: { note: input.note ?? null, attendanceCreated: synced.created, attendanceConverted: synced.converted },
    });
    refreshLeave();
    return { id: leave.id, ...synced };
  },
});

/** An approver takes back an approval: the attendance this leave wrote is undone. */
export const revokeLeaveAction = secureAction("leave.revoke", {
  permission: null,
  rateLimitPerMinute: 20,
  schema: revokeLeaveSchema,
  handler: async (input, { tx, audit, user }) => {
    const [leave] = await tx.select().from(leaveRequests).where(eq(leaveRequests.id, input.id)).for("update");
    if (!leave) throw new AppError("NOT_FOUND", "Leave request not found.");

    const actor = await loadLeaveActor(user);
    if (!(await actorMayDecide(tx, actor, leave))) throw new AppError("FORBIDDEN", "You cannot change this request.");
    if (leave.status !== "approved") throw new AppError("INVALID_STATE", "Only approved leave can be revoked.");

    const reverted = await revertLeaveAttendance(tx, leave.id, user.id, `Leave revoked: ${input.note}`);
    await tx
      .update(leaveRequests)
      .set({ status: "cancelled", decidedBy: user.id, decidedAt: new Date(), decisionNote: input.note })
      .where(eq(leaveRequests.id, leave.id));
    await audit({
      action: "leave.revoke",
      module: "leave",
      recordType: "leave_request",
      recordId: leave.id,
      summary: `Revoked approved ${leave.studentId ? "student" : "teacher"} leave ${leave.fromDate} to ${leave.toDate}`,
      metadata: { note: input.note, attendanceRestored: reverted.restored, attendanceRemoved: reverted.removed },
    });
    refreshLeave();
    return { id: leave.id, ...reverted };
  },
});

/** The requester withdraws their own pending request, or one that has not started yet. */
export const cancelLeaveAction = secureAction("leave.cancel", {
  permission: "leave.request",
  rateLimitPerMinute: 20,
  schema: cancelLeaveSchema,
  handler: async (input, { tx, audit, user }) => {
    const [leave] = await tx.select().from(leaveRequests).where(eq(leaveRequests.id, input.id)).for("update");
    if (!leave) throw new AppError("NOT_FOUND", "Leave request not found.");

    const actor = await loadLeaveActor(user);
    if (!isOwnLeave(actor, leave)) throw new AppError("FORBIDDEN", "You can only cancel your own requests.");

    const today = todayIn(await getSettingTx(tx, "school.timezone"));
    if (leave.status === "approved" && leave.fromDate <= today) {
      throw new AppError("INVALID_STATE", "This leave has already started. Ask your approver to revoke it.");
    }
    if (leave.status !== "pending" && leave.status !== "approved") {
      throw new AppError("INVALID_STATE", "This request can no longer be cancelled.");
    }

    if (leave.status === "approved") await revertLeaveAttendance(tx, leave.id, user.id, "Leave cancelled by the requester");
    // decidedBy records who ended it; displayStatus tells a withdrawal from a revocation by comparing it with requestedBy.
    await tx
      .update(leaveRequests)
      .set({ status: "cancelled", decidedBy: user.id, decidedAt: new Date() })
      .where(eq(leaveRequests.id, leave.id));
    await audit({
      action: "leave.cancel",
      module: "leave",
      recordType: "leave_request",
      recordId: leave.id,
      summary: `Cancelled own leave request ${leave.fromDate} to ${leave.toDate}`,
    });
    refreshLeave();
    return { id: leave.id };
  },
});
