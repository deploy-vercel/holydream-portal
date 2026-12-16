"use server";

import { eq } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { secureAction } from "@/lib/secure-action";
import { notices } from "@/db/schema";
import { refreshNotices } from "./action-helpers";
import { archiveNoticeSchema, deleteNoticeSchema, publishNoticeSchema } from "./schemas";

export const publishNoticeAction = secureAction("notices.publish", {
  permission: "notices.manage",
  rateLimitPerMinute: 20,
  schema: publishNoticeSchema,
  handler: async (input, { tx, audit, user }) => {
    const [current] = await tx.select({ status: notices.status, publishAt: notices.publishAt, title: notices.title }).from(notices).where(eq(notices.id, input.id)).limit(1);
    if (!current) throw new AppError("NOT_FOUND", "Notice not found.");
    if (current.status === "published") throw new AppError("INVALID_STATE", "This notice is already published.");
    const now = new Date();
    // A time set in the future is kept, so "publish later" really waits; otherwise it goes live now.
    const publishAt = current.publishAt && current.publishAt > now ? current.publishAt : now;
    await tx.update(notices).set({ status: "published", publishedBy: user.id, publishAt }).where(eq(notices.id, input.id));
    await audit({ action: "notice.publish", module: "notices", recordType: "notice", recordId: input.id, summary: `Published notice: ${current.title}` });
    refreshNotices();
    return { id: input.id };
  },
});

export const archiveNoticeAction = secureAction("notices.archive", {
  permission: "notices.manage",
  rateLimitPerMinute: 20,
  schema: archiveNoticeSchema,
  handler: async (input, { tx, audit }) => {
    const [row] = await tx.update(notices).set({ status: "archived" }).where(eq(notices.id, input.id)).returning({ title: notices.title });
    if (!row) throw new AppError("NOT_FOUND", "Notice not found.");
    await audit({ action: "notice.archive", module: "notices", recordType: "notice", recordId: input.id, summary: `Archived notice: ${row.title}` });
    refreshNotices();
    return { id: input.id };
  },
});

/** Soft delete: the row stays for the audit trail but disappears everywhere. */
export const deleteNoticeAction = secureAction("notices.delete", {
  permission: "notices.manage",
  rateLimitPerMinute: 20,
  schema: deleteNoticeSchema,
  handler: async (input, { tx, audit, user }) => {
    const [row] = await tx.update(notices).set({ deletedAt: new Date(), deletedBy: user.id }).where(eq(notices.id, input.id)).returning({ title: notices.title });
    if (!row) throw new AppError("NOT_FOUND", "Notice not found.");
    await audit({ action: "notice.delete", module: "notices", recordType: "notice", recordId: input.id, summary: `Deleted notice: ${row.title}` });
    refreshNotices();
    return { id: input.id };
  },
});
