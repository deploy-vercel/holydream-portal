import { DataTable, type Column } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { attendancePercent } from "./report-math";
import type { attendanceReport, classListReport, feeCollectionReport } from "./queries";

type ClassRow = Awaited<ReturnType<typeof classListReport>>[number];
type FeeRow = Awaited<ReturnType<typeof feeCollectionReport>>[number];
type AttendanceRow = Awaited<ReturnType<typeof attendanceReport>>[number];

export function ClassListTable({ rows }: { rows: ClassRow[] }) {
  const columns: Column<ClassRow>[] = [
    { key: "roll", header: "Roll", cell: (r) => <span className="tabular">{r.rollNo ?? "-"}</span> },
    { key: "name", header: "Student", mobile: "primary", cell: (r) => <span className="font-medium">{r.studentName}</span> },
    { key: "code", header: "Student ID", cell: (r) => <span className="font-mono text-xs">{r.studentCode}</span> },
    { key: "class", header: "Class", cell: (r) => `${r.className} ${r.sectionName}` },
    { key: "phone", header: "Guardian phone", cell: (r) => r.guardianPhone ?? "-" },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(r) => r.studentCode} emptyTitle="No students" emptyDescription="No active students match these filters." />;
}

/** Fee receipts with voided ones struck through; only completed payments count towards totals elsewhere. */
export function FeeCollectionTable({ rows }: { rows: FeeRow[] }) {
  const columns: Column<FeeRow>[] = [
    { key: "receipt", header: "Receipt", mobile: "primary", cell: (r) => <span className={cn("font-mono text-xs", r.status === "voided" && "line-through")}>{r.receiptNo}</span> },
    { key: "student", header: "Student", cell: (r) => <span>{r.studentName} <span className="text-xs text-muted-foreground">{r.studentCode}</span></span> },
    { key: "date", header: "Date", cell: (r) => formatDate(r.paymentDate) },
    { key: "method", header: "Method", cell: (r) => r.methodName },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status === "voided" ? "voided" : "paid"} /> },
    { key: "amount", header: "Amount", className: "text-right", cell: (r) => <span className={cn("tabular font-semibold", r.status === "voided" && "text-muted-foreground line-through")}>{formatMoney(r.amount)}</span> },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(r) => r.receiptNo} emptyTitle="No payments" emptyDescription="No payments were recorded in this date range." />;
}

export function AttendanceTable({ rows }: { rows: AttendanceRow[] }) {
  const columns: Column<AttendanceRow>[] = [
    { key: "roll", header: "Roll", cell: (r) => <span className="tabular">{r.rollNo ?? "-"}</span> },
    { key: "name", header: "Student", mobile: "primary", cell: (r) => <span className="font-medium">{r.studentName}</span> },
    { key: "present", header: "Present", cell: (r) => <span className="tabular text-success">{r.present}</span> },
    { key: "late", header: "Late", cell: (r) => <span className="tabular text-warning-foreground dark:text-warning">{r.late}</span> },
    { key: "absent", header: "Absent", cell: (r) => <span className={cn("tabular", r.absent > 0 && "font-medium text-destructive")}>{r.absent}</span> },
    { key: "leave", header: "Leave", cell: (r) => <span className="tabular text-info">{r.leave}</span> },
    {
      key: "rate",
      header: "Attendance",
      className: "text-right",
      cell: (r) => {
        const pct = attendancePercent(r);
        return <span className={cn("tabular font-semibold", pct !== null && pct < 75 && "text-destructive")}>{pct === null ? "-" : `${pct}%`}</span>;
      },
    },
  ];
  return <DataTable columns={columns} rows={rows} rowKey={(r) => r.studentCode} emptyTitle="No students" emptyDescription="This section has no active students." />;
}
