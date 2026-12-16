import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { type Column } from "@/components/shared/data-table";
import { PersonPhoto } from "@/components/shared/person-photo";
import { StatusBadge } from "@/components/shared/status-badge";
import { RateCell } from "@/features/attendance/rate-cell";
import { fromCents } from "@/features/fees/money";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { StudentRowInsight } from "./list-insights";
import type { StudentListRow } from "./queries";

export type StudentRow = StudentListRow & { insight?: StudentRowInsight };

/** Columns of the Admin student list. `showFees` adds the balance column. */
export function adminStudentColumns(showFees: boolean): Column<StudentRow>[] {
  const cols: Column<StudentRow>[] = [
    {
      key: "name",
      header: "Student",
      mobile: "primary",
      cell: (s) => (
        <Link href={`/admin/students/${s.id}`} className="group/name flex items-center gap-3">
          <PersonPhoto name={s.fullName} fileId={s.photoFileId} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-medium text-foreground transition-colors group-hover/name:text-primary">{s.fullName}</span>
            <span className="block truncate font-mono text-[11px] text-muted-foreground">
              {s.studentCode} · Adm {s.admissionNo}
            </span>
          </span>
        </Link>
      ),
    },
    {
      key: "class",
      header: "Class",
      cell: (s) =>
        s.className ? (
          <span className="leading-tight">
            <span className="inline-flex items-center rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              {`${s.className} ${s.sectionName ?? ""}`.trim()}
            </span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">Roll {s.rollNo ?? "-"}</span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Not placed</span>
        ),
    },
    { key: "attendance", header: "Attendance (this month)", cell: (s) => <RateCell tally={s.insight?.attendance ?? null} /> },
  ];
  if (showFees) {
    cols.push({
      key: "fees",
      header: "Fee balance",
      cell: (s) => {
        const due = s.insight?.dueCents ?? 0;
        const late = s.insight?.overdueCount ?? 0;
        if (due === 0) return <span className="text-xs text-success">Paid up</span>;
        return (
          <span className="leading-tight">
            <span className={cn("tabular block text-sm font-semibold", late > 0 && "text-destructive")}>{formatMoney(fromCents(due))}</span>
            {late > 0 && <span className="block text-[11px] text-destructive">{late} overdue</span>}
          </span>
        );
      },
    });
  }
  cols.push(
    {
      key: "phone",
      header: "Guardian",
      cell: (s) =>
        s.guardianPhone ? (
          <a href={`tel:${s.guardianPhone}`} className="inline-flex items-center gap-1.5 text-sm hover:text-primary">
            <Phone className="size-3.5 text-muted-foreground" aria-hidden />
            {s.guardianPhone}
          </a>
        ) : (
          "-"
        ),
    },
    { key: "status", header: "Status", cell: (s) => (s.deletedAt ? <StatusBadge status="archived" /> : <StatusBadge status={s.status} />) },
    {
      key: "open",
      header: "",
      mobile: "hide",
      className: "w-10 text-right",
      cell: (s) => (
        <Link
          href={`/admin/students/${s.id}`}
          aria-label={`Open ${s.fullName}`}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ),
    },
  );
  return cols;
}
