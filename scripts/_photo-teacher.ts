import { eq } from "drizzle-orm";
import { db } from "../src/db/client";
import { teachers, uploadedFiles } from "../src/db/schema";
import { activeTeachers } from "../src/features/attendance/queries2";
import { listUsers } from "../src/features/users/queries";
import type { CurrentUser } from "../src/lib/current-user";
import type { LeaveWorld } from "./_leave-fixtures";
import { check, loginCookie } from "./_p2-helpers";
import { fileRequest, password } from "./_test-fixtures";

type Upload = (user: CurrentUser, colour: string) => Promise<{ fileId: string; replaced: string | null }>;

/** A teacher changes their photo: every screen that lists teachers reads the same column, and access stays tight. */
export async function teacherPhotoTest(world: LeaveWorld, teacher: CurrentUser, upload: Upload) {
  const first = await upload(teacher, "#ff0000");
  const [t] = await db.select({ id: teachers.id, photo: teachers.photoFileId }).from(teachers).where(eq(teachers.userId, teacher.id));
  check("a teacher's upload is stored on their teacher record", t.photo === first.fileId);

  const second = await upload(teacher, "#0000ff");
  const [t2] = await db.select({ photo: teachers.photoFileId }).from(teachers).where(eq(teachers.id, t.id));
  const [oldFile] = await db.select({ status: uploadedFiles.status }).from(uploadedFiles).where(eq(uploadedFiles.id, first.fileId));
  check("replacing it points everything at the NEW file and retires the old one", t2.photo === second.fileId && oldFile.status === "deleted");

  check("the staff attendance list carries the new photo", (await activeTeachers()).find((x) => x.id === t.id)?.photoFileId === second.fileId);
  const users = await listUsers({ q: world.classTeacher, page: 1, size: 25, offset: 0, filters: { role: "", status: "" } });
  check("the Admin users list carries the new photo", users.rows.find((r) => r.username === world.classTeacher)?.photoFileId === second.fileId);

  const own = await loginCookie(world.classTeacher, password);
  check("the teacher can load their new photo (and its thumbnail)", (await fileRequest(second.fileId, own)).status === 302 && (await fileRequest(second.fileId, own, "?variant=thumb")).status === 302);
  const student = await loginCookie(world.student, password);
  check("a student cannot load a teacher's photo", (await fileRequest(second.fileId, student)).status === 404);
  check("an anonymous visitor cannot load it", (await fileRequest(second.fileId, null)).status === 404);
}
