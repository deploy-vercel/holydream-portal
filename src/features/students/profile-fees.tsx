import Link from "next/link";
import { AlertTriangle, CheckCircle2, Receipt, Wallet } from "lucide-react";
import { type Column, DataTable } from "@/components/shared/data-table";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Meter, Panel } from "@/features/dashboard/ui";
import { fromCents, remainingCents, toCents } from "@/features/fees/money";
import type { listPayments } from "@/features/fees/queries";
import { formatDate, monthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { feeTotals, paidShare } from "./fee-totals";
import type { FeeLedgerRow } from "./profile-queries";

type Payment = Awaited<ReturnType<typeof listPayments>>[number];

/** Fee dues and payment history of one student. `collectHref` shows the "Collect payment" button when set. */
export function ProfileFees({
  ledger,
  payments,
  today,
  collectHref,
}: {
  ledger: FeeLedgerRow[];
  payments: Payment[];
  today: string;
  collectHref?: string;
}) {
  const t = feeTotals(ledger, today);
  const share = paidShare(t);

  const feeColumns: Column<FeeLedgerRow>[] = [
    {
      key: "fee",
      header: "Fee",
      mobile: "primary",
      cell: (f) => (
        <span className="leading-tight">
          <span className="block font-medium">{f.title}</span>
          <span className="block text-[11px] text-muted-foreground">
            {f.feeHeadName} · {f.sessionName}
            {f.periodMonth ? ` · ${monthLabel(f.periodMonth.slice(0, 7))}` : ""}
          </span>
        </span>
      ),
    },
    {
      key: "due",
      header: "Due date",
      cell: (f) => {
        const late = f.dueDate && f.dueDate < today && f.status !== "paid";
        return <span className={cn(late && "font-medium text-destructive")}>{f.dueDate ? formatDate(f.dueDate) : "-"}</span>;
      },
    },
    { key: "net", header: "Amount", cell: (f) => <span className="tabular">{formatMoney(f.netAmount)}</span> },
    { key: "paid", header: "Paid", cell: (f) => <span className="tabular">{formatMoney(f.paidAmount)}</span> },
    {
      key: "left",
      header: "Balance",
      cell: (f) => {
        const left = remainingCents(f.netAmount, f.paidAmount);
        return <span className={cn("tabular font-semibold", left > 0 && "text-destructive")}>{formatMoney(fromCents(left))}</span>;
      },
    },
    { key: "status", header: "Status", cell: (f) => <StatusBadge status={f.status} /> },
  ];

  const paymentColumns: Column<Payment>[] = [
    {
      key: "receipt",
      header: "Receipt",
      mobile: "primary",
      cell: (p) => <span className={cn("font-mono text-xs", p.status === "voided" && "line-through")}>{p.receiptNo}</span>,
    },
    { key: "date", header: "Date", cell: (p) => formatDate(p.paymentDate) },
    { key: "method", header: "Method", cell: (p) => p.methodName },
    { key: "ref", header: "Reference", cell: (p) => p.referenceNo ?? "-" },
    { key: "by", header: "Received by", cell: (p) => p.receivedByName ?? "-" },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status === "voided" ? "voided" : "paid"} /> },
    {
      key: "amount",
      header: "Amount",
      className: "text-right",
      cell: (p) => <span className={cn("tabular font-semibold", p.status === "voided" && "text-muted-foreground line-through")}>{formatMoney(p.amount)}</span>,
    },
  ];

  const receipts = payments.filter((p) => p.status === "completed");
  const receivedCents = receipts.reduce((s, p) => s + toCents(p.amount), 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total billed" value={formatMoney(fromCents(t.billedCents))} hint={`${ledger.length} fee items`} icon={<Receipt />} />
        <StatCard label="Paid" value={formatMoney(fromCents(t.paidCents))} hint={share === null ? "Nothing billed yet" : `${share}% of billed`} icon={<CheckCircle2 />} tone="success" />
        <StatCard label="Balance due" value={formatMoney(fromCents(t.dueCents))} hint={t.openCount === 0 ? "All paid up" : `${t.openCount} open items`} icon={<Wallet />} tone={t.dueCents > 0 ? "warning" : "success"} />
        <StatCard label="Overdue" value={formatMoney(fromCents(t.overdueCents))} hint={t.overdueCount === 0 ? "Nothing is late" : `${t.overdueCount} items past due`} icon={<AlertTriangle />} tone={t.overdueCount > 0 ? "danger" : "success"} />
      </div>

      <Panel title="Payment progress" description="Paid against billed, all sessions">
        <Meter label="Paid" value={t.paidCents / 100} total={t.billedCents / 100} tone={t.dueCents > 0 ? "warning" : "success"} />
      </Panel>

      <Panel title="Fees" description="Every fee item, newest due date first" icon={<Wallet />}>
        {collectHref && t.dueCents > 0 && (
          <div className="no-print mb-3 flex justify-end">
            <Button size="sm" nativeButton={false} render={<Link href={collectHref} />}>
              <Wallet className="size-4" aria-hidden /> Collect payment
            </Button>
          </div>
        )}
        <DataTable columns={feeColumns} rows={ledger} rowKey={(f) => f.id} emptyTitle="No fees yet" emptyDescription="Fee items appear here once dues are generated." />
      </Panel>

      <Panel title="Payment history" description={`${receipts.length} receipts · ${formatMoney(fromCents(receivedCents))} received`} icon={<Receipt />}>
        <DataTable columns={paymentColumns} rows={payments} rowKey={(p) => p.id} emptyTitle="No payments yet" emptyDescription="Receipts appear here after a payment is recorded." />
      </Panel>
    </div>
  );
}
