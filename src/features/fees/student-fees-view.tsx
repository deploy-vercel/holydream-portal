import { CheckCircle2, Wallet } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { SectionCard } from "@/components/shared/section-card";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fromCents, remainingCents, toCents } from "./money";
import type { listPayments, studentDueList } from "./queries";

type DueItem = Awaited<ReturnType<typeof studentDueList>>[number];
type Payment = Awaited<ReturnType<typeof listPayments>>[number];

/** A student's own fees: what is owed now and the receipts already paid. Read-only. */
export function StudentFeesView({ dues, payments, today }: { dues: DueItem[]; payments: Payment[]; today: string }) {
  const owedCents = dues.reduce((sum, d) => sum + remainingCents(d.netAmount, d.paidAmount), 0);
  const overdue = dues.filter((d) => d.dueDate && d.dueDate < today);
  const paidCents = payments.filter((p) => p.status === "completed").reduce((sum, p) => sum + toCents(p.amount), 0);

  const dueColumns: Column<DueItem>[] = [
    { key: "fee", header: "Fee", mobile: "primary", cell: (d) => <span className="font-medium">{d.feeHeadName}</span> },
    { key: "owed", header: "Owed", cell: (d) => <span className="tabular font-semibold">{formatMoney(fromCents(remainingCents(d.netAmount, d.paidAmount)))}</span> },
    { key: "total", header: "Fee amount", cell: (d) => <span className="tabular">{formatMoney(d.netAmount)}</span> },
    {
      key: "due",
      header: "Due",
      cell: (d) => <span className={cn(d.dueDate && d.dueDate < today && "font-medium text-destructive")}>{d.dueDate ? formatDate(d.dueDate) : "-"}</span>,
    },
    { key: "status", header: "Status", cell: (d) => <StatusBadge status={d.status} /> },
  ];

  const paymentColumns: Column<Payment>[] = [
    { key: "receipt", header: "Receipt", mobile: "primary", cell: (p) => <span className={cn("font-mono text-xs", p.status === "voided" && "line-through")}>{p.receiptNo}</span> },
    { key: "date", header: "Date", cell: (p) => formatDate(p.paymentDate) },
    { key: "method", header: "Method", cell: (p) => p.methodName },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status === "voided" ? "voided" : "paid"} /> },
    { key: "amount", header: "Amount", className: "text-right", cell: (p) => <span className="tabular font-semibold">{formatMoney(p.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total owed" value={formatMoney(fromCents(owedCents))} hint={dues.length === 0 ? "You are all paid up" : `${dues.length} open fee items`} icon={<Wallet />} tone={owedCents > 0 ? "warning" : "success"} />
        <StatCard label="Overdue" value={overdue.length} hint={overdue.length === 0 ? "Nothing is late" : "Items past their due date"} icon={<Wallet />} tone={overdue.length > 0 ? "danger" : "success"} />
        <StatCard label="Paid so far" value={formatMoney(fromCents(paidCents))} hint={`${payments.filter((p) => p.status === "completed").length} receipts`} icon={<CheckCircle2 />} tone="success" />
      </div>
      <SectionCard title="Fees to pay" description="Pay at the school office and keep the receipt.">
        <DataTable columns={dueColumns} rows={dues} rowKey={(d) => d.id} emptyTitle="Nothing to pay" emptyDescription="You have no outstanding fees." />
      </SectionCard>
      <SectionCard title="Payment history">
        <DataTable columns={paymentColumns} rows={payments} rowKey={(p) => p.id} emptyTitle="No payments yet" emptyDescription="Receipts appear here after you pay." />
      </SectionCard>
    </div>
  );
}