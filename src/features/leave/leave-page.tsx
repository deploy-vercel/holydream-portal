import { Pagination } from "@/components/shared/pagination";
import { loadLeaveActor } from "./access";
import { loadCalendar } from "./calendar";
import { LeaveFilterBar } from "./filter-bar";
import { loadInsights } from "./insights";
import { LeaveList } from "./leave-list";
import { ApproverStats, PersonalStats } from "./leave-stats";
import { OutlookStrip } from "./outlook-strip";
import { boardRows, listLeave, viewCounts, type LeaveScope } from "./queries";
import { RequestLeaveDialog } from "./request-dialog";
import { buildOutlook, summariseBoard, summarisePersonal } from "./summary";
import { LEAVE_VIEWS, type LeaveInsight, type LeaveView } from "./types";
import { LeaveTabs } from "./view-tabs";
import { addDays } from "@/lib/dates";
import { db } from "@/db/client";
import type { CurrentUser } from "@/lib/current-user";
import { parseListParams, type RawSearchParams } from "@/lib/list-params";
import { LEAVE_TYPES } from "./schemas";

/**
 * One composer for every leave screen. `mode` decides the framing; the scope
 * (whose requests may be listed) is built here from the signed-in user, never
 * from the URL, so changing the address bar cannot widen what a person sees.
 */
export type LeaveMode =
  /** Admin: every teacher and every student. */
  | { kind: "school" }
  /** Class teacher: the students of their own sections. */
  | { kind: "class"; teacherId: string; sessionId: string }
  /** A teacher or student looking at (and sending) their own requests. */
  | { kind: "mine"; teacherId: string | null; studentId: string | null; person: "teacher" | "student" };

function pickView(raw: RawSearchParams, fallback: LeaveView): LeaveView {
  const asked = Array.isArray(raw.view) ? raw.view[0] : raw.view;
  return LEAVE_VIEWS.find((v) => v === asked) ?? fallback;
}

export async function LeaveScreen({ user, mode, raw, basePath, today }: { user: CurrentUser; mode: LeaveMode; raw: RawSearchParams; basePath: string; today: string }) {
  const actor = await loadLeaveActor(user);
  const scope: LeaveScope = mode.kind === "school" ? { kind: "all" } : mode.kind === "class" ? { kind: "class", teacherId: mode.teacherId, sessionId: mode.sessionId } : { kind: "mine", teacherId: mode.teacherId, studentId: mode.studentId };
  const approver = mode.kind !== "mine";

  // Approvers land on what needs them; people checking their own requests land on everything.
  const params = parseListParams(raw, { type: LEAVE_TYPES, ...(mode.kind === "school" ? { person: ["student", "teacher"] } : {}) });
  const view = pickView(raw, approver ? "pending" : "all");
  const filters = { q: params.q, type: params.filters.type, person: params.filters.person, today };

  const [list, counts, rows, calendar] = await Promise.all([
    listLeave(actor, scope, { ...filters, view }, { size: params.size, offset: params.offset }),
    viewCounts(scope, filters),
    boardRows(scope, today),
    loadCalendar(db, today, addDays(today, 14)),
  ]);
  const insightMap = approver ? await loadInsights(list.forInsight, today) : new Map<string, LeaveInsight>();
  const insights = Object.fromEntries(insightMap);

  return (
    <div className="space-y-5">
      {approver ? (
        <>
          <ApproverStats stats={summariseBoard(rows, today)} showStudents showTeachers={mode.kind === "school"} />
          <OutlookStrip days={buildOutlook(rows, today, 14, calendar)} showStudents showTeachers={mode.kind === "school"} />
        </>
      ) : (
        <PersonalStats summary={summarisePersonal(rows, today)} />
      )}

      <LeaveTabs basePath={basePath} active={view} counts={counts} raw={raw} />
      {(approver || list.total > 5 || params.q) && <LeaveFilterBar allowPersonFilter={mode.kind === "school"} />}

      <LeaveList
        items={list.items}
        insights={insights}
        view={view}
        showPerson={approver}
        emptyAction={!approver ? <RequestLeaveDialog kind={mode.kind === "mine" ? mode.person : "teacher"} today={today} /> : undefined}
      />
      <Pagination basePath={basePath} searchParams={raw} page={params.page} size={params.size} total={list.total} />
    </div>
  );
}
