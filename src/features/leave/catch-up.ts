import "server-only";
import { and, eq, isNull, lt, lte, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { leaveRequests } from "@/db/schema";
import { applyLeaveToAttendance } from "./sync";

/**
 * Catch-up for approved leave that is now due: a leave approved last week for
 * "Monday to Friday" needs Tuesday's row once Tuesday arrives. Cheap when there
 * is nothing to do (one indexed query), so the app shell runs it on page loads.
 * Never throws: attendance sync must not be able to break a page.
 */
export async function catchUpApprovedLeave(today: string): Promise<void> {
  try {
    const due = await db
      .select({ id: leaveRequests.id })
      .from(leaveRequests)
      .where(
        and(
          eq(leaveRequests.status, "approved"),
          lte(leaveRequests.fromDate, today),
          or(
            isNull(leaveRequests.attendanceSyncedTo),
            lt(leaveRequests.attendanceSyncedTo, sql`least(${leaveRequests.toDate}, ${today}::date)`),
          ),
        ),
      )
      .limit(25);

    for (const { id } of due) {
      await db.transaction(async (tx) => {
        // Lock the row so two page loads at once cannot both sync it.
        const [leave] = await tx.select().from(leaveRequests).where(eq(leaveRequests.id, id)).for("update");
        if (leave) await applyLeaveToAttendance(tx, leave, today, leave.decidedBy);
      });
    }
  } catch (error) {
    console.error("[leave] catch-up failed", error);
  }
}
