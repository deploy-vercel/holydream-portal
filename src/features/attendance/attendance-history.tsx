import Link from "next/link";
import { CalendarCheck, CalendarX2 } from "lucide-react";
import { type Column, DataTable } from "@/components/shared/data-table";
import { AttendanceBadge } from "@/components/shared/status-badge";
import { Bars, Panel, Quiet } from "@/features/dashboard/ui";
import { formatDate, formatTime, monthLabel, shortMonth, shortWeekday } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PeriodControls, periodLinker } from "./attendance-controls";
import { Legend, MonthCalendar, Summary, rateTone } from "./attendance-parts";
import {
  type AttendanceKind,
  type AttendanceParams,
  type AttendanceRecord,
  type MonthTally,
  attendanceRateOf,
  buildCalendar,
  monthlyTallies,
  tallyOf,
} from "./history";

function dayColumns(kind: AttendanceKind): Column<AttendanceRecord>[] {
  const cols: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", mobile: "primary", cell: (r) => <span className="font-medium">{formatDate(r.date)}</span> },
    { key: "day", header: "Day", cell: (r) => shortWeekday(r.date) },
    { key: "status", header: "Status", cell: (r) => <AttendanceBadge status={r.status} /> },
  ];
  if (kind === "teacher") {
    cols.push(
      { key: "in", header: "Check in", cell: (r) => <span className="tabular">{formatTime(r.checkIn)}</span> },
      { key: "out", header: "Check out", cell: (r) => <span className="tabular">{formatTime(r.checkOut)}</span> },
    );
  }
  cols.push({ key: "remark", header: "Remark", cell: (r) => r.remark ?? "-" });
  return cols;
}

function monthColumns(kind: AttendanceKind, monthLink: (m: string) => string): Column<MonthTally>[] {
  const cols: Column<MonthTally>[] = [
    {
      key: "month",
      header: "Month",
      mobile: "primary",
      cell: (m) => (
        <Link href={monthLink(m.month)} className="font-medium text-primary hover:underline">
          {monthLabel(m.month)}
        </Link>
      ),
    },
    { key: "present", header: "Present", cell: (m) => <span className="tabular">{m.tally.present}</span> },
    { key: "absent", header: "Absent", cell: (m) => <span className="tabular">{m.tally.absent}</span> },
    { key: "late", header: "Late", cell: (m) => <span className="tabular">{m.tally.late}</span> },
    { key: "leave", header: "Leave", cell: (m) => <span className="tabular">{m.tally.leave}</span> },
  ];
  if (kind === "teacher") cols.push({ key: "half", header: "Half day", cell: (m) => <span className="tabular">{m.tally.halfDay}</span> });
  cols.push({
    key: "rate",
    header: "Rate",
    className: "text-right",
    cell: (m) => {
      const rate = attendanceRateOf(m.tally);
      return (
        <span className={cn("tabular font-semibold", rate !== null && rate < 75 && "text-destructive")}>
          {rate === null ? "-" : `${rate}%`}
        </span>
      );
    },
  });
  return cols;
}

/**
 * Date-wise attendance for one person, shared by the student and teacher
 * profiles. State lives in the URL (`view`, `month`, `year`), so every month
 * and year has its own link; nothing here needs client JavaScript.
 */
export function AttendanceHistory({
  kind,
  basePath,
  params,
  records,
  today,
  noun,
}: {
  kind: AttendanceKind;
  /** Profile path with the attendance tab already chosen, e.g. `/admin/students/ID?tab=attendance`. */
  basePath: string;
  params: AttendanceParams;
  records: AttendanceRecord[];
  today: string;
  noun: string;
}) {
  const { monthLink } = periodLinker(basePath, params);
  const isMonth = params.view === "month";
  const tally = tallyOf(records);
  const title = isMonth ? monthLabel(params.month) : String(params.year);
  const todayMonth = today.slice(0, 7);
  const months = monthlyTallies(records, params.year);

  return (
    <div className="space-y-4">
      <Panel title={isMonth ? "Monthly attendance" : "Yearly attendance"} description={`${title} · ${noun}`} icon={<CalendarCheck />}>
        <div className="space-y-5">
          <PeriodControls basePath={basePath} params={params} today={today} />
          <Summary tally={tally} kind={kind} caption={title} />
        </div>
      </Panel>

      {isMonth ? (
        <div className="grid gap-4 lg:grid-cols-5">
          <Panel title="Calendar" description="Each day at a glance" className="lg:col-span-2">
            <div className="space-y-4">
              <MonthCalendar weeks={buildCalendar(params.month, records, today)} />
              <Legend kind={kind} />
            </div>
          </Panel>
          <Panel
            title="Day by day"
            description={`${records.length} ${records.length === 1 ? "day" : "days"} recorded`}
            className="lg:col-span-3"
          >
            {records.length === 0 ? (
              <Quiet icon={<CalendarX2 />} title="No attendance recorded" hint={`Nothing was marked for ${noun} in ${title}.`} />
            ) : (
              <DataTable columns={dayColumns(kind)} rows={[...records].reverse()} rowKey={(r) => r.date} />
            )}
          </Panel>
        </div>
      ) : (
        <>
          <Panel title="Rate by month" description="Share of recorded days in school">
            <Bars
              summary={`Attendance rate for each month of ${params.year}`}
              tone={rateTone(attendanceRateOf(tally))}
              data={months.map((m) => ({
                label: shortMonth(m.month),
                value: attendanceRateOf(m.tally),
                highlight: m.month === todayMonth,
              }))}
            />
          </Panel>
          <Panel title="Month by month" description={`${params.year} · choose a month to see its days`}>
            <DataTable columns={monthColumns(kind, monthLink)} rows={months} rowKey={(m) => m.month} />
          </Panel>
        </>
      )}
    </div>
  );
}
