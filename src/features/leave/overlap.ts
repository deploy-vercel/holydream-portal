import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { leaveRequests } from "@/db/schema";

/** Another pending or approved request of the same person that touches these dates (it blocks a new one). */
export async function findOverlap(
  tx: DbOrTx,
  who: { teacherId?: string | null; studentId?: string | null },
  from: string,
  to: string,
  ignoreId?: string,
) {
  const person = who.studentId ? eq(leaveRequests.studentId, who.studentId) : eq(leaveRequests.teacherId, who.teacherId ?? "");
  const [row] = await tx
    .select({ id: leaveRequests.id, fromDate: leaveRequests.fromDate, toDate: leaveRequests.toDate, status: leaveRequests.status })
    .from(leaveRequests)
    .where(
      and(
        person,
        inArray(leaveRequests.status, ["pending", "approved"]),
        sql`${leaveRequests.fromDate} <= ${to}`,
        sql`${leaveRequests.toDate} >= ${from}`,
        ignoreId ? ne(leaveRequests.id, ignoreId) : undefined,
      ),
    )
    .limit(1);
  return row ?? null;
}
