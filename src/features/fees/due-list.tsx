"use client";

import { AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { clampToRemaining, fromCents, remainingCents, toCents } from "./money";

export interface DueItem {
  id: string;
  feeHeadName: string;
  title: string;
  netAmount: string | null;
  paidAmount: string;
  dueDate: string | null;
  status: string;
  periodMonth: string | null;
}

/** "2026-12-01" -> "Dec 2026". */
function monthLabel(periodMonth: string | null): string {
  if (!periodMonth) return "";
  const [y, m] = periodMonth.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/**
 * The student's open fee items, each with an amount box. The box can never go above
 * what is owed. "Pay in full" fills the whole balance in one click.
 */
export function DueList({
  dues,
  amounts,
  today,
  onChange,
}: {
  dues: DueItem[];
  /** What the person typed per fee item id. */
  amounts: Record<string, string>;
  today: string;
  onChange: (id: string, value: string) => void;
}) {
  return (
    <ul className="divide-y rounded-2xl border">
      {dues.map((d) => {
        const remaining = remainingCents(d.netAmount, d.paidAmount);
        const late = !!d.dueDate && d.dueDate < today;
        const typed = amounts[d.id] ?? "";
        const over = toCents(typed) > remaining;
        const full = toCents(typed) === remaining && remaining > 0;
        return (
          <li key={d.id} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {d.feeHeadName}
                {d.periodMonth && <span className="text-xs font-normal text-muted-foreground">{monthLabel(d.periodMonth)}</span>}
                {d.status === "partial" && <StatusBadge status="partial" />}
              </p>
              <p className="tabular text-xs text-muted-foreground">
                Owes <span className="font-medium text-foreground">{formatMoney(fromCents(remaining))}</span>
                {toCents(d.paidAmount) > 0 && ` of ${formatMoney(d.netAmount)}`}
                {d.dueDate && (
                  <span className={cn("ml-2 inline-flex items-center gap-1", late && "font-medium text-destructive")}>
                    {late && <AlertTriangle className="size-3" aria-hidden />} due {formatDate(d.dueDate)}
                  </span>
                )}
              </p>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Input
                aria-label={`Amount for ${d.feeHeadName}`}
                inputMode="decimal"
                placeholder="0.00"
                value={typed}
                aria-invalid={over}
                className="tabular h-9 w-full text-right sm:w-32"
                onChange={(e) => onChange(d.id, e.target.value)}
                onBlur={() => onChange(d.id, typed ? fromCents(clampToRemaining(typed, remaining)) : "")}
              />
              <button
                type="button"
                onClick={() => onChange(d.id, full ? "" : fromCents(remaining))}
                className={cn("h-9 shrink-0 rounded-lg border px-2.5 text-xs font-medium transition-colors", full ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50 hover:bg-primary/5")}
              >
                {full ? "Clear" : "Pay in full"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
