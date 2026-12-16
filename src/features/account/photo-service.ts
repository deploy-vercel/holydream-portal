import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { teachers, users } from "@/db/schema";
import { AppError } from "@/lib/action-result";
import type { AuditContext } from "@/lib/audit";
import type { CurrentUser } from "@/lib/current-user";
import { markFileDeleted, storeUpload } from "@/features/files/service";

/**
 * Where a signed-in person's own picture lives:
 *  - a teacher: their teacher record (the same photo Admin sees on the teacher profile),
 *  - an Admin:  their login (they have no teacher record),
 *  - a student: not allowed here. Student photos are kept by the school office, so a
 *               student cannot swap the picture teachers and the office rely on.
 * Because every screen reads these same columns, one upload shows up everywhere.
 */
export async function setOwnPhoto(
  tx: Tx,
  ctx: AuditContext,
  user: CurrentUser,
  file: { bytes: Uint8Array; name: string },
): Promise<{ fileId: string; replaced: string | null }> {
  if (user.role === "student") {
    throw new AppError("FORBIDDEN", "Your photo is kept by the school office. Ask them to change it.");
  }

  if (user.role === "teacher") {
    const [t] = await tx
      .select({ id: teachers.id, photoFileId: teachers.photoFileId })
      .from(teachers)
      .where(and(eq(teachers.userId, user.id), isNull(teachers.deletedAt)))
      .for("update");
    if (!t) throw new AppError("NOT_FOUND", "Your teacher record is not linked yet.");
    const stored = await storeUpload(tx, ctx, { bytes: file.bytes, originalName: file.name, purpose: "teacher_photo", entityType: "teacher", entityId: t.id });
    await tx.update(teachers).set({ photoFileId: stored.id, updatedAt: new Date() }).where(eq(teachers.id, t.id));
    if (t.photoFileId) await markFileDeleted(tx, ctx, t.photoFileId);
    return { fileId: stored.id, replaced: t.photoFileId };
  }

  const [u] = await tx.select({ id: users.id, photoFileId: users.photoFileId }).from(users).where(eq(users.id, user.id)).for("update");
  if (!u) throw new AppError("NOT_FOUND", "Account not found.");
  const stored = await storeUpload(tx, ctx, { bytes: file.bytes, originalName: file.name, purpose: "user_photo", entityType: "user", entityId: u.id });
  await tx.update(users).set({ photoFileId: stored.id, updatedAt: new Date() }).where(eq(users.id, u.id));
  if (u.photoFileId) await markFileDeleted(tx, ctx, u.photoFileId);
  return { fileId: stored.id, replaced: u.photoFileId };
}
