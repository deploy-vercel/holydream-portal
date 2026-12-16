/** Shapes shared by the leave queries (server) and the leave screens (client). Plain data only. */

export interface LeaveInsight {
  /** School days this request covers (holidays and closures left out). */
  schoolDays: number;
  /** Approved leave days this person has already taken this calendar year. */
  daysTakenThisYear: number;
  /** Other people (same section for a student, other staff for a teacher) away on overlapping days. */
  othersAway: number;
  /** Student only: attendance rate so far this session (late counts as present, leave is excused). */
  attendancePercent: number | null;
  /** Student only: days in the range already marked present or late (approval will not overwrite them). */
  presentConflicts: number;
  /** Teacher only: timetable lessons that fall on the days away. */
  lessonsAffected: number | null;
}

export interface LeaveItem {
  id: string;
  kind: "student" | "teacher";
  personId: string;
  name: string;
  /** Student ID or employee ID. */
  code: string | null;
  photoFileId: string | null;
  className: string | null;
  sectionName: string | null;
  rollNo: number | null;
  leaveType: string;
  fromDate: string;
  toDate: string;
  schoolDays: number | null;
  reason: string | null;
  /** pending | approved | rejected | cancelled (withdrawn by the requester) | revoked (approval taken back by an approver). */
  status: string;
  createdAt: string;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  /** This is the signed-in person's own request. */
  mine: boolean;
  canDecide: boolean;
  canRevoke: boolean;
  canCancel: boolean;
  insight?: LeaveInsight;
}

export type LeaveView = "pending" | "active" | "history" | "all";
export const LEAVE_VIEWS: readonly LeaveView[] = ["pending", "active", "history", "all"];
