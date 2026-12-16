import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DueRow, PaymentRow } from "./overview-queries";
import { VoidPaymentButton } from "./void-payment-button";

/** Students who owe money, biggest debt first. Each links straight to the collection screen. */
export function DuesTable({ rows, today }: { rows: DueRow[]; today: string }) {
  const columns: Column<DueRow>[] = [
    {
      key: "student",
      header: "Student",
      mobile: "primary",
      cell: (r) => (
        <Link href={`/admin/fees/collect?student=${r.studentId}`} className="font-medium text-primary hover:underline">{r.studentName}</Link>
      ),
    },
    { key: "code", header: "ID", cell: (r) => <span className="font-mono text-xs">{r.studentCode}</span> },
    { key: "class", header: "Class", cell: (r) => `${r.className} ${r.sectionName}` },
    { key: "items", header: "Items", cell: (r) => <span className="tabular">{r.items}</span> },
    {
      key: "due",
      header: "Oldest due",
      cell: (r) => {
        if (!r.oldestDue) return <span className="text-muted-foreground">-</span>;
        const late = r.oldestDue < today;
        return (
          <span className={cn("inline-flex items-center gap-1", late && "font-medium text-destructive")}>
            {late && <AlertTriangle className="size-3.5" aria-hidden />}
            {formatDate(r.oldestDue)}
          </span>
        );
      },
    },
    { key: "amount", header: "Owes", className: "text-right", cell: (r) => <span className="tabular font-semibold">{formatMoney(r.amount)}</span> },
  ];
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.studentId}
      emptyTitle="No outstanding fees"
      emptyDescription="Everyone is paid up for the billed months. Generate the next month's fees when it is time."
    />
  );
}

/** Recent receipts. Voided ones stay listed, struck through, with the reason. */
export function PaymentsTable({ rows, canVoid }: { rows: PaymentRow[]; canVoid: boolean }) {
  const columns: Column<PaymentRow>[] = [
    { key: "receipt", header: "Receipt", mobile: "primary", cell: (r) => <span className={cn("font-mono text-xs", r.status === "voided" && "line-through")}>{r.receiptNo}</span> },
    { key: "student", header: "Student", cell: (r) => <span>{r.studentName} <span className="text-xs text-muted-foreground">{r.studentCode}</span></span> },
    { key: "date", header: "Date", cell: (r) => formatDate(r.paymentDate) },
    { key: "method", header: "Method", cell: (r) => <span>{r.methodName}{r.referenceNo && <span className="ml-1 font-mono text-xs text-muted-foreground">{r.referenceNo}</span>}</span> },
    { key: "by", header: "Received by", cell: (r) => r.receivedByName ?? "-" },
    {
      key: "status",
      header: "Status",
      cell: (r) => (r.status === "voided" ? <span title={r.voidReason ?? undefined}><StatusBadge status="voided" /></span> : <StatusBadge status="paid" />),
    },
    { key: "amount", header: "Amount", className: "text-right", cell: (r) => <span className={cn("tabular font-semibold", r.status === "voided" && "text-muted-foreground line-through")}>{formatMoney(r.amount)}</span> },
    ...(canVoid
      ? [{ key: "void", header: "", className: "w-10", cell: (r: PaymentRow) => (r.status === "completed" ? <VoidPaymentButton id={r.id} receiptNo={r.receiptNo} /> : null) } satisfies Column<PaymentRow>]
      : []),
  ];
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      emptyTitle="No payments yet"
      emptyDescription="Receipts appear here as soon as a payment is collected."
    />
  );
}
