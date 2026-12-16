import "server-only";
import { asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, notices, noticeTargets, sections } from "@/db/schema";
import type { NoticeView } from "./types";

export async function listNotices() {
  return db.select().from(notices).orderBy(desc(notices.createdAt));
}

/** Human label of one audience row: "Students · Class 6 B", "Teachers · everyone". */
function audienceLabel(t: { audience: string; className: string | null; sectionName: string | null }): string {
  const who = t.audience === "teacher" ? "Teachers" : "Students";
  if (!t.className) return `${who} · everyone`;
  return `${who} · ${t.className}${t.sectionName ? ` ${t.sectionName}` : ""}`;
}

/** Every notice with its audience, newest first (pinned on top). */
export async function listNoticeViews(): Promise<NoticeView[]> {
  const [rows, targets] = await Promise.all([
    db
      .select({
        id: notices.id,
        title: notices.title,
        body: notices.body,
        noticeType: notices.noticeType,
        status: notices.status,
        isPinned: notices.isPinned,
        publishAt: notices.publishAt,
        expiresAt: notices.expiresAt,
        createdAt: notices.createdAt,
      })
      .from(notices)
      .where(isNull(notices.deletedAt))
      .orderBy(desc(notices.isPinned), desc(notices.createdAt)),
    db
      .select({
        noticeId: noticeTargets.noticeId,
        audience: noticeTargets.audience,
        classId: noticeTargets.classId,
        sectionId: noticeTargets.sectionId,
        className: classes.name,
        sectionName: sections.name,
      })
      .from(noticeTargets)
      .leftJoin(classes, eq(classes.id, noticeTargets.classId))
      .leftJoin(sections, eq(sections.id, noticeTargets.sectionId)),
  ]);

  const byNotice = new Map<string, typeof targets>();
  for (const t of targets) byNotice.set(t.noticeId, [...(byNotice.get(t.noticeId) ?? []), t]);

  return rows.map((n) => {
    const own = byNotice.get(n.id) ?? [];
    return {
      ...n,
      audience: own.map(audienceLabel),
      targets: own.map((t) => ({ audience: t.audience, classId: t.classId, sectionId: t.sectionId })),
    };
  });
}

/** Sections of a session with their class, so the form can offer only the sections of the chosen class. */
export async function sectionChoices(sessionId: string) {
  return db
    .select({ id: sections.id, classId: sections.classId, name: sections.name })
    .from(sections)
    .where(eq(sections.sessionId, sessionId))
    .orderBy(asc(sections.name));
}

export async function getNoticeWithTargets(id: string) {
  const [notice] = await db.select().from(notices).where(eq(notices.id, id)).limit(1);
  if (!notice) return null;
  const targets = await db.select().from(noticeTargets).where(eq(noticeTargets.noticeId, id));
  return { ...notice, targets };
}
