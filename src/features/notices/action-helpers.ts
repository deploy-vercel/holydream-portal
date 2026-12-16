import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { AppError } from "@/lib/action-result";
import { sections } from "@/db/schema";
import type { CreateNoticeInput } from "./schemas";

/** Shared by the notice Server Actions. Not a "use server" module, so these are plain helpers. */

export function refreshNotices() {
  revalidatePath("/admin/notices");
  revalidatePath("/admin/classes", "layout");
  revalidatePath("/teacher");
  revalidatePath("/student");
}

type Target = CreateNoticeInput["targets"][number];

export const targetRows = (noticeId: string, targets: Target[]) =>
  targets.map((t) => ({
    noticeId,
    audience: t.audience,
    classId: t.classId ?? null,
    sectionId: t.sectionId ?? null,
    teacherId: t.teacherId ?? null,
    studentId: t.studentId ?? null,
  }));

/** A section must belong to the class it is paired with, or the notice would silently reach nobody. */
export async function assertSectionsMatchClasses(tx: Tx, targets: Target[]) {
  for (const t of targets) {
    if (!t.sectionId) continue;
    const [row] = await tx.select({ classId: sections.classId }).from(sections).where(eq(sections.id, t.sectionId)).limit(1);
    if (!row) throw new AppError("NOT_FOUND", "One of the chosen sections no longer exists.");
    if (row.classId !== t.classId) throw new AppError("VALIDATION", "A chosen section does not belong to the chosen class.");
  }
}
