import "server-only";
import { and, desc, eq, exists, gt, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  examClasses,
  examResults,
  examinations,
  noticeTargets,
  notices,
  studentEnrollments,
} from "@/db/schema";
import type { SectionNotice, SectionResultRow } from "./section-types";

/** Every calculated result of the section's students, newest exam first. */
export async function sectionResultRows(sectionId: string): Promise<SectionResultRow[]> {
  const rows = await db
    .select({
      enrollmentId: examResults.enrollmentId,
      examClassId: examClasses.id,
      examName: examinations.name,
      examType: examinations.examType,
      startDate: examinations.startDate,
      status: examClasses.status,
      percentage: examResults.percentage,
      gradeLabel: examResults.gradeLabel,
      resultStatus: examResults.resultStatus,
      position: examResults.positionInSection,
    })
    .from(examResults)
    .innerJoin(studentEnrollments, eq(studentEnrollments.id, examResults.enrollmentId))
    .innerJoin(examClasses, eq(examClasses.id, examResults.examClassId))
    .innerJoin(examinations, eq(examinations.id, examClasses.examinationId))
    .where(eq(studentEnrollments.sectionId, sectionId))
    .orderBy(sql`${examinations.startDate} desc nulls last`, desc(examClasses.createdAt));
  return rows.map((r) => ({ ...r, percentage: Number(r.percentage) }));
}

/** Live published notices that reach this section: school-wide, its class, or the section itself. */
export async function sectionNotices(classId: string, sectionId: string): Promise<SectionNotice[]> {
  const now = new Date();
  const reaches = exists(
    db
      .select({ one: sql`1` })
      .from(noticeTargets)
      .where(
        and(
          eq(noticeTargets.noticeId, notices.id),
          eq(noticeTargets.audience, "student"),
          isNull(noticeTargets.studentId),
          or(
            eq(noticeTargets.sectionId, sectionId),
            and(eq(noticeTargets.classId, classId), isNull(noticeTargets.sectionId)),
            and(isNull(noticeTargets.classId), isNull(noticeTargets.sectionId)),
          ),
        ),
      ),
  );
  const rows = await db
    .select({
      id: notices.id,
      title: notices.title,
      body: notices.body,
      noticeType: notices.noticeType,
      isPinned: notices.isPinned,
      publishAt: notices.publishAt,
      createdAt: notices.createdAt,
    })
    .from(notices)
    .where(
      and(
        eq(notices.status, "published"),
        isNull(notices.deletedAt),
        or(isNull(notices.publishAt), lte(notices.publishAt, now)),
        or(isNull(notices.expiresAt), gt(notices.expiresAt, now)),
        reaches,
      ),
    )
    .orderBy(desc(notices.isPinned), desc(notices.publishAt), desc(notices.createdAt))
    .limit(20);
  return rows.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    noticeType: n.noticeType,
    isPinned: n.isPinned,
    publishedAt: (n.publishAt ?? n.createdAt).toISOString(),
  }));
}
