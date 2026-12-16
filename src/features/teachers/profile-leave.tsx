import { CalendarOff, ClipboardCheck, Hourglass } from "lucide-react";
import { type Column, DataTable } from "@/components/shared/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Panel } from "@/features/dashboard/ui";
import { daysBetween, formatDate } from "@/lib/dates";
import { LEAVE_TYPE_LABEL, summariseLeave } from "./leave-stats";
import type { LeaveRow } from "./profile-queries";

const days = (r: LeaveRow) => daysBetween(r.fromDate, r.toDate) + 1;

/** Leave requests of one teacher plus the approved days taken this year. */
export function ProfileLeave({ rows, year }: { rows: LeaveRow[]; year: number }) {
  const sum = summariseLeave(rows, year);
  const breakdown = Object.entries(sum.daysByType)
    .map(([type, n]) => `${LEAVE_TYPE_LABEL[type] ?? type} ${n}`)
    .join(" · ");

  const columns: Column<LeaveRow>[] = [
    {
      key: "dates",
      header: "Dates",
      mobile: "primary",
      cell: (r) => (
        <span className="leading-tight">
          <span className="block font-medium">
            {formatDate(r.fromDate)}
            {r.toDate !== r.fromDate ? ` - ${formatDate(r.toDate)}` : ""}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            {days(r)} {days(r) === 1 ? "day" : "days"}
          </span>
        </span>
      ),
    },
    { key: "type", header: "Type", cell: (r) => LEAVE_TYPE_LABEL[r.leaveType] ?? r.leaveType },
    { key: "reason", header: "Reason", className: "max-w-64 whitespace-normal", cell: (r) => r.reason ?? "-" },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "note", header: "Decision note", className: "max-w-64 whitespace-normal", cell: (r) => r.decisionNote ?? "-" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={`Approved days in ${year}`} value={sum.totalApprovedDays} hint={breakdown || "No approved leave"} icon={<CalendarOff />} tone="info" />
        <StatCard label="Waiting for a decision" value={sum.pending} hint={sum.pending === 0 ? "Nothing pending" : "Pending requests"} icon={<Hourglass />} tone={sum.pending > 0 ? "warning" : "success"} />
        <StatCard label="Requests in total" value={rows.length} hint="All time" icon={<ClipboardCheck />} />
      </div>
      <Panel title="Leave requests" description="Newest first" icon={<CalendarOff />}>
        <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} emptyTitle="No leave requests" emptyDescription="Requests made by this teacher appear here." />
      </Panel>
    </div>
  );
}
