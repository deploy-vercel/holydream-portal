"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { sessions, teachers } from "@/db/schema";
import { AppError } from "@/lib/action-result";
import { formDataSchema } from "@/lib/form-data";
import { secureAction } from "@/lib/secure-action";
import { PHOTO_MAX_BYTES } from "@/features/students/schemas";
import { setOwnPhoto } from "./photo-service";

/** Ends every sign-in of the current user except the one making the request. */
export const signOutOtherDevicesAction = secureAction("account.sign_out_others", {
  permission: null,
  rateLimitPerMinute: 10,
  schema: z.object({}),
  handler: async (_input, { user, tx, audit }) => {
    const removed = await tx
      .delete(sessions)
      .where(and(eq(sessions.userId, user.id), ne(sessions.id, user.sessionId)))
      .returning({ id: sessions.id });
    await audit({
      action: "auth.sign_out_others",
      module: "auth",
      recordType: "user",
      recordId: user.id,
      summary: `${user.username} signed out ${removed.length} other device(s)`,
    });
    revalidatePath("/account");
    return { count: removed.length };
  },
});

/**
 * Teachers and Admins change their own profile picture. The picture is stored where
 * every screen already reads it (the teacher record, or the Admin's login), and the
 * whole app tree is revalidated, so the new picture shows everywhere at once.
 * Students cannot: the school office keeps their photos (see setOwnPhoto).
 */
export const uploadOwnPhotoAction = secureAction("account.photo", {
  permission: "profile.update_limited",
  rateLimitPerMinute: 10,
  schema: formDataSchema(z.object({})),
  handler: async ({ file }, { user, tx, audit, auditContext }) => {
    if (!file) throw new AppError("VALIDATION", "Choose a photo first.", { file: ["Choose a photo first."] });
    if (file.size > PHOTO_MAX_BYTES) {
      const message = "The photo is too large (4 MB at most).";
      throw new AppError("VALIDATION", message, { file: [message] });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await setOwnPhoto(tx, auditContext, user, { bytes, name: file.name });
    await audit({
      action: "account.photo",
      module: "account",
      recordType: "user",
      recordId: user.id,
      summary: `${user.username} changed their profile photo`,
      metadata: { fileId: result.fileId, replacedFileId: result.replaced },
    });
    revalidatePath("/", "layout");
    return { fileId: result.fileId };
  },
});

/**
 * Teachers may update their own phone number (blueprint 4.2, profile.update_limited).
 * The teacher record is found from the session user, never from the request.
 * Students cannot change contact details (blueprint 4.5).
 */
export const updateOwnPhoneAction = secureAction("account.update_phone", {
  permission: "profile.update_limited",
  rateLimitPerMinute: 10,
  schema: z.object({
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9][0-9\s-]{6,19}$/, "Enter a valid phone number"),
  }),
  handler: async (input, { user, tx, audit }) => {
    if (user.role !== "teacher") {
      throw new AppError("FORBIDDEN", "Only teachers can change their phone number here.");
    }
    const [before] = await tx
      .select({ id: teachers.id, phone: teachers.phone })
      .from(teachers)
      .where(and(eq(teachers.userId, user.id), isNull(teachers.deletedAt)))
      .for("update");
    if (!before) throw new AppError("NOT_FOUND", "Your teacher record is not linked yet.");

    await tx.update(teachers).set({ phone: input.phone }).where(eq(teachers.id, before.id));
    await audit({
      action: "teacher.update_phone",
      module: "teachers",
      recordType: "teacher",
      recordId: before.id,
      summary: `${user.username} updated their phone number`,
      oldData: { phone: before.phone },
      newData: { phone: input.phone },
    });
    revalidatePath("/account");
    return { phone: input.phone };
  },
});
