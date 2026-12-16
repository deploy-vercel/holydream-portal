import { eq } from "drizzle-orm";
import { db } from "../src/db/client";
import { uploadedFiles, users } from "../src/db/schema";
import { listUsers } from "../src/features/users/queries";
import { canReadFile } from "../src/features/files/access";
import type { CurrentUser } from "../src/lib/current-user";
import { asUser } from "./_photo-helpers";
import { check } from "./_p2-helpers";

type Upload = (user: CurrentUser, colour: string) => Promise<{ fileId: string; replaced: string | null }>;

/** An Admin has no teacher record, so their picture lives on the login; students may not change theirs. */
export async function adminAndStudentPhotoTest(teacher: CurrentUser, studentUsername: string, upload: Upload) {
  const admin = await asUser("admin");
  const [{ p: before }] = await db.select({ p: users.photoFileId }).from(users).where(eq(users.id, admin.id));
  try {
    const up = await upload(admin, "#00aa00");
    const [a] = await db.select({ p: users.photoFileId }).from(users).where(eq(users.id, admin.id));
    check("an Admin's upload is stored on their login", a.p === up.fileId);

    const [file] = await db.select().from(uploadedFiles).where(eq(uploadedFiles.id, up.fileId));
    check("the Admin can read their photo", await canReadFile(admin, file));
    check("a teacher cannot read an Admin's photo", !(await canReadFile(teacher, file)));

    const rows = (await listUsers({ q: "admin", page: 1, size: 25, offset: 0, filters: { role: "admin", status: "" } })).rows;
    check("the Admin shows their photo in the users list", rows.find((r) => r.username === "admin")?.photoFileId === up.fileId);
  } finally {
    // Put the Admin back exactly as found.
    await db.update(users).set({ photoFileId: before }).where(eq(users.id, admin.id));
  }

  let refused = false;
  try {
    await upload(await asUser(studentUsername), "#123456");
  } catch {
    refused = true;
  }
  check("a student cannot change their own photo (the office keeps it)", refused);
}
