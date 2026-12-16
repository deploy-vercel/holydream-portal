"use server";

import { eq } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { fromLocalInput } from "@/lib/dates";
import { secureAction } from "@/lib/secure-action";
import { getTimezone } from "@/lib/settings";
import { notices, noticeTargets } from "@/db/schema";
import { assertSectionsMatchClasses, refreshNotices, targetRows } from "./action-helpers";
import { createNoticeSchema, updateNoticeSchema } from "./schemas";

export const createNoticeAction = secureAction("notices.create", {
  permission: "notices.manage",
  rateLimitPerMinute: 20,
  schema: createNoticeSchema,
  handler: async (input, { tx, audit, user }) => {
    const zone = await getTimezone();
    await assertSectionsMatchClasses(tx, input.targets);
    const [notice] = await tx
      .insert(notices)
      .values({
        title: input.title,
        body: input.body,
        noticeType: input.noticeType,
        status: "draft",
        isPinned: input.isPinned,
        publishAt: fromLocalInput(input.publishAt, zone),
        expiresAt: fromLocalInput(input.expiresAt, zone),
        createdBy: user.id,
      })
      .returning();
    await tx.insert(noticeTargets).values(targetRows(notice.id, input.targets));
    await audit({ action: "notice.create", module: "notices", recordType: "notice", recordId: notice.id, summary: `Created notice: ${notice.title}` });
    refreshNotices();
    return { id: notice.id };
  },
});

export const updateNoticeAction = secureAction("notices.update", {
  permission: "notices.manage",
  rateLimitPerMinute: 20,
  schema: updateNoticeSchema,
  handler: async (input, { tx, audit }) => {
    const { id, targets, publishAt, expiresAt, ...data } = input;
    const zone = await getTimezone();
    await assertSectionsMatchClasses(tx, targets);
    // The status is never changed here; only publish and archive move it.
    const [row] = await tx
      .update(notices)
      .set({ ...data, publishAt: fromLocalInput(publishAt, zone), expiresAt: fromLocalInput(expiresAt, zone) })
      .where(eq(notices.id, id))
      .returning({ title: notices.title });
    if (!row) throw new AppError("NOT_FOUND", "Notice not found.");
    await tx.delete(noticeTargets).where(eq(noticeTargets.noticeId, id));
    await tx.insert(noticeTargets).values(targetRows(id, targets));
    await audit({ action: "notice.update", module: "notices", recordType: "notice", recordId: id, summary: `Updated notice: ${row.title}` });
    refreshNotices();
    return { id };
  },
});
