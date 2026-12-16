import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { type Column } from "@/components/shared/data-table";
import { PersonPhoto } from "@/components/shared/person-photo";
import { AttendanceBadge, StatusBadge } from "@/components/shared/status-badge";
import { RateCell } from "@/features/attendance/rate-cell";
import { formatDate, tenureLabel } from "@/lib/dates";
import type { TeacherRowInsight } from "./list-insights";
import type { TeacherListRow } from "./queries";
import { EMPLOYMENT_LABEL } from "./schemas";

export type TeacherRow = TeacherListRow & { insight?: TeacherRowInsight };

/** Columns of the Admin teacher list. `today` is used for length of service. */
export function adminTeacherColumns(today: string): Column<TeacherRow>[] {
  return [
    {
      key: "name",
      header: "Teacher",
      mobile: "primary",
      cell: (t) => (
        <Link href={`/admin/teachers/${t.id}`} className="group/name flex items-center gap-3">
          <PersonPhoto name={t.fullName} fileId={t.photoFileId} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-medium text-foreground transition-colors group-hover/name:text-primary">{t.fullName}</span>
            <span className="block truncate text-[11px] text-muted-foreground">
              <span className="font-mono">{t.employeeId}</span>
              {t.designation ? ` · ${t.designation}` : ""}
            </span>
          </span>
        </Link>
      ),
    },
    {
      key: "teaching",
      header: "Teaching",
      cell: (t) => {
        const i = t.insight;
        if (!i || i.sections === 0) return <span className="text-xs text-muted-foreground">Not assigned</span>;
        return (
          <span className="leading-tight">
            <span className="block text-sm font-medium">
              {i.sections} {i.sections === 1 ? "section" : "sections"}
            </span>
            {i.classTeacherOf.length > 0 && (
              <span className="inline-flex items-center rounded-lg bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">
                Class teacher · {i.classTeacherOf.join(", ")}
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: "today",
      header: "Today",
      cell: (t) => (t.insight?.today ? <AttendanceBadge status={t.insight.today} /> : <span className="text-xs text-muted-foreground">Not marked</span>),
    },
    { key: "attendance", header: "Attendance (this month)", cell: (t) => <RateCell tally={t.insight?.month ?? null} /> },
    {
      key: "service",
      header: "Service",
      cell: (t) =>
        t.joiningDate ? (
          <span className="leading-tight">
            <span className="block text-sm">{tenureLabel(t.joiningDate, today)}</span>
            <span className="block text-[11px] text-muted-foreground">Since {formatDate(t.joiningDate)}</span>
          </span>
        ) : (
          "-"
        ),
    },
    {
      key: "phone",
      header: "Phone",
      cell: (t) =>
        t.phone ? (
          <a href={`tel:${t.phone}`} className="inline-flex items-center gap-1.5 text-sm hover:text-primary">
            <Phone className="size-3.5 text-muted-foreground" aria-hidden />
            {t.phone}
          </a>
        ) : (
          "-"
        ),
    },
    {
      key: "status",
      header: "Status",
      cell: (t) =>
        t.deletedAt ? (
          <StatusBadge status="archived" />
        ) : t.employmentStatus === "active" ? (
          <StatusBadge status="active" />
        ) : (
          <span className="text-sm">{EMPLOYMENT_LABEL[t.employmentStatus as keyof typeof EMPLOYMENT_LABEL] ?? t.employmentStatus}</span>
        ),
    },
    {
      key: "open",
      header: "",
      mobile: "hide",
      className: "w-10 text-right",
      cell: (t) => (
        <Link
          href={`/admin/teachers/${t.id}`}
          aria-label={`Open ${t.fullName}`}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ),
    },
  ];
}
