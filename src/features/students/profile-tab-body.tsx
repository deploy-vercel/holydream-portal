import { AttendanceHistory } from "@/features/attendance/attendance-history";
import { parseAttendanceParams, rangeFor } from "@/features/attendance/history";
import { studentAttendanceRecords } from "@/features/attendance/history-queries";
import { listPayments } from "@/features/fees/queries";
import type { RawSearchParams } from "@/lib/list-params";
import { feeTotals } from "./fee-totals";
import { HistoryList } from "./history-list";
import { ProfileFees } from "./profile-fees";
import { ProfileSnapshot } from "./profile-overview";
import { studentFeeLedger, studentResultHistory, type ResultScope, type StudentResultRow } from "./profile-queries";
import { ProfileResults } from "./profile-results";
import { ProfileView } from "./profile-view";
import { getStudentHistory, type getStudentForView } from "./queries";

type View = NonNullable<Awaited<ReturnType<typeof getStudentForView>>>;

export type TabKey = "overview" | "attendance" | "results" | "fees";

export interface TabAccess {
  attendance: boolean;
  results: boolean;
  fees: boolean;
  collect: boolean;
}

export interface TabRoutes {
  result: (r: StudentResultRow) => string;
  collect: ((studentId: string) => string) | null;
}

/** Loads only what the open tab shows. Access flags were decided by the caller. */
export async function StudentTabBody({
  active,
  view,
  studentId,
  basePath,
  raw,
  today,
  access,
  routes,
  resultScope,
  tabHref,
}: {
  active: TabKey;
  view: View;
  studentId: string;
  basePath: string;
  raw: RawSearchParams;
  today: string;
  access: TabAccess;
  routes: TabRoutes;
  resultScope: ResultScope;
  tabHref: (key: string) => string;
}) {
  const own = view.level === "student";

  if (active === "attendance") {
    const params = parseAttendanceParams(raw, today);
    const { from, to } = rangeFor(params);
    const records = await studentAttendanceRecords(studentId, from, to);
    return (
      <AttendanceHistory
        kind="student"
        basePath={`${basePath}?tab=attendance`}
        params={params}
        records={records}
        today={today}
        noun={own ? "you" : (view.student.fullName ?? "this student")}
      />
    );
  }

  if (active === "results") {
    const rows = await studentResultHistory(studentId, resultScope);
    return <ProfileResults rows={rows} hrefFor={routes.result} note={own ? "and published by the school" : undefined} />;
  }

  if (active === "fees") {
    const [ledger, payments] = await Promise.all([studentFeeLedger(studentId), listPayments(studentId)]);
    return (
      <ProfileFees
        ledger={ledger}
        payments={payments}
        today={today}
        collectHref={access.collect && routes.collect ? routes.collect(studentId) : undefined}
      />
    );
  }

  const month = today.slice(0, 7);
  const [attendance, results, ledger, history] = await Promise.all([
    access.attendance ? studentAttendanceRecords(studentId, `${month}-01`, today) : Promise.resolve(undefined),
    access.results ? studentResultHistory(studentId, resultScope) : Promise.resolve(undefined),
    access.fees ? studentFeeLedger(studentId) : Promise.resolve(undefined),
    view.level === "admin" ? getStudentHistory(studentId) : Promise.resolve(null),
  ]);
  return (
    <>
      <ProfileSnapshot
        month={month}
        attendance={attendance}
        latestResult={results === undefined ? undefined : (results[0] ?? null)}
        fees={ledger ? feeTotals(ledger, today) : undefined}
        tabHref={tabHref}
      />
      <ProfileView view={view} />
      {history && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <HistoryList history={history} />
        </div>
      )}
    </>
  );
}
