/** Plain shapes shared by the notice queries, the board and the form. No server-only imports. */

export interface NoticeTargetView {
  audience: string;
  classId: string | null;
  sectionId: string | null;
}

export interface NoticeView {
  id: string;
  title: string;
  body: string;
  noticeType: string;
  status: string;
  isPinned: boolean;
  publishAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  /** Readable audience rows, e.g. "Students · Class 6 B". */
  audience: string[];
  targets: NoticeTargetView[];
}

export interface SectionChoice {
  id: string;
  classId: string;
  name: string;
}

export const NOTICE_STATUS_TABS = ["all", "published", "draft", "archived"] as const;
export type NoticeStatusTab = (typeof NOTICE_STATUS_TABS)[number];

/** A published notice whose window has ended is no longer shown to anyone. */
export function isExpired(n: Pick<NoticeView, "status" | "expiresAt">, now: Date): boolean {
  return n.status === "published" && n.expiresAt !== null && n.expiresAt <= now;
}

/** A published notice that has not started yet is queued, not live. */
export function isScheduled(n: Pick<NoticeView, "status" | "publishAt">, now: Date): boolean {
  return n.status === "published" && n.publishAt !== null && n.publishAt > now;
}
