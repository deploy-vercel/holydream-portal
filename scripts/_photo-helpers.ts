import { eq } from "drizzle-orm";
import sharp from "sharp";
import { db } from "../src/db/client";
import { roles, users } from "../src/db/schema";
import { setOwnPhoto } from "../src/features/account/photo-service";
import type { CurrentUser } from "../src/lib/current-user";

export const png = (colour: string) => sharp({ create: { width: 64, height: 64, channels: 3, background: colour } }).png().toBuffer();

/** A CurrentUser for an existing login, built the same way getCurrentUser() does (minus the session). */
export async function asUser(username: string): Promise<CurrentUser> {
  const [u] = await db
    .select({ id: users.id, name: users.name, username: users.username, roleId: users.roleId, role: roles.key })
    .from(users)
    .innerJoin(roles, eq(roles.id, users.roleId))
    .where(eq(users.username, username));
  return { id: u.id, name: u.name, username: u.username, role: u.role as CurrentUser["role"], roleId: u.roleId, mustChangePassword: false, sessionId: "x", photoFileId: null };
}

/** Uploads through the real service, in its own transaction, and remembers the file for cleanup. */
export function uploader(track: string[]) {
  return async (user: CurrentUser, colour: string) => {
    const bytes = new Uint8Array(await png(colour));
    const ctx = { actor: { userId: user.id, username: user.username, role: user.role } };
    let result!: { fileId: string; replaced: string | null };
    await db.transaction(async (tx) => {
      result = await setOwnPhoto(tx, ctx, user, { bytes, name: "me.png" });
    });
    track.push(result.fileId);
    return result;
  };
}
