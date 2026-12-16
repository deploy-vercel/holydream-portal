import { z } from "zod";
import { isoDate } from "@/lib/validators";

export const LEAVE_TYPES = ["casual", "sick", "unpaid", "other"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

/** Students never take "unpaid" leave: that is a payroll idea. */
export const STUDENT_LEAVE_TYPES = ["casual", "sick", "other"] as const;

export const LEAVE_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const createLeaveSchema = z
  .object({
    leaveType: z.enum(LEAVE_TYPES, { message: "Choose a leave type" }),
    fromDate: isoDate("from date"),
    toDate: isoDate("to date"),
    reason: z.string().trim().min(5, "Give a reason").max(500),
  })
  .refine((v) => v.toDate >= v.fromDate, { message: "To date must be on or after from date", path: ["toDate"] });

export type CreateLeaveInput = z.infer<typeof createLeaveSchema>;

export const decideLeaveSchema = z
  .object({
    id: z.uuid(),
    decision: z.enum(["approved", "rejected"]),
    note: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.decision === "approved" || (v.note?.length ?? 0) >= 3, {
    message: "Tell them why it was rejected",
    path: ["note"],
  });

export const revokeLeaveSchema = z.object({
  id: z.uuid(),
  note: z.string().trim().min(3, "Give a reason").max(500),
});

export const cancelLeaveSchema = z.object({ id: z.uuid() });
