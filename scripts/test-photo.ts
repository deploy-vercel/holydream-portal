/**
 * Live test: a new profile photo reaches every place that shows the person.
 * Uses real storage, so the uploaded objects are deleted at the end (the database rows are removed too).
 *
 *   npm run test:photo      (needs the app on http://localhost:3000)
 */
import "./_load-env";
import { inArray } from "drizzle-orm";
import { db, pool } from "../src/db/client";
import { teachers, uploadedFiles, users } from "../src/db/schema";
import { getPrivateStorage } from "../src/lib/storage/adapter";
import { adminAndStudentPhotoTest } from "./_photo-admin";
import { asUser, uploader } from "./_photo-helpers";
import { teacherPhotoTest } from "./_photo-teacher";
import { createLeaveWorld } from "./_leave-fixtures";

const NONE = ["00000000-0000-0000-0000-000000000000"];

async function main() {
  const world = await createLeaveWorld();
  const fileIds: string[] = [];
  try {
    const upload = uploader(fileIds);
    const teacher = await asUser(world.classTeacher);
    await teacherPhotoTest(world, teacher, upload);
    await adminAndStudentPhotoTest(teacher, world.student, upload);
  } finally {
    const ids = fileIds.length ? fileIds : NONE;
    const rows = await db.select().from(uploadedFiles).where(inArray(uploadedFiles.id, ids));
    const { adapter } = getPrivateStorage();
    for (const f of rows) {
      await adapter.delete(f.storageKey).catch(() => {});
      await adapter.delete(f.storageKey.replace(/\.webp$/, "-thumb.webp")).catch(() => {});
    }
    await db.update(teachers).set({ photoFileId: null }).where(inArray(teachers.photoFileId, ids));
    await db.update(users).set({ photoFileId: null }).where(inArray(users.photoFileId, ids));
    await db.delete(uploadedFiles).where(inArray(uploadedFiles.id, ids));
    await world.cleanup();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
