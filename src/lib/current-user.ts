import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { and, eq, isNull, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db/client";
import { roles, students, teachers, users } from "@/db/schema";
import type { RoleKey } from "@/lib/permissions";

export interface CurrentUser {
  id: string;
  name: string;
  username: string;
  role: RoleKey;
  roleId: string;
  mustChangePassword: boolean;
  sessionId: string;
  /**
   * The person's current profile photo: their student or teacher record's photo,
   * or the login's own photo (Admins). Read from the database on every request,
   * so a newly uploaded picture shows everywhere on the next page view.
   */
  photoFileId: string | null;
}

/**
 * Loads the signed-in user. Status, role and must-change-password are read from
 * the database on every request (never from the cookie), so a suspension or a
 * role change takes effect on the next click. Memoised per request only.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      status: users.status,
      mustChangePassword: users.mustChangePassword,
      lockedUntil: users.lockedUntil,
      roleId: users.roleId,
      role: roles.key,
      photoFileId: sql<string | null>`coalesce(${students.photoFileId}, ${teachers.photoFileId}, ${users.photoFileId})`,
    })
    .from(users)
    .innerJoin(roles, eq(roles.id, users.roleId))
    .leftJoin(students, and(eq(students.userId, users.id), isNull(students.deletedAt)))
    .leftJoin(teachers, and(eq(teachers.userId, users.id), isNull(teachers.deletedAt)))
    .where(and(eq(users.id, session.user.id), isNull(users.deletedAt)))
    .limit(1);

  if (!row || row.status !== "active") return null;
  if (row.lockedUntil && row.lockedUntil.getTime() > Date.now()) return null;
  if (row.role !== "admin" && row.role !== "teacher" && row.role !== "student") {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    roleId: row.roleId,
    mustChangePassword: row.mustChangePassword,
    sessionId: session.session.id,
    photoFileId: row.photoFileId,
  };
});
