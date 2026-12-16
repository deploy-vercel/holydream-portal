"use client";

import { useState, useTransition } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import { collectPaymentAction } from "./actions2";
import { Receipt, StudentHeader, type PayStudent } from "./collector-parts";
import { DueList, type DueItem } from "./due-list";
import { fromCents, toCents } from "./money";
import { PaymentDetailsFields, type PaymentDetails } from "./payment-form";
import { studentDueListQuery } from "./query-actions";
import type { paymentMethodsList } from "./queries";
import { StudentSearch } from "./student-search";

type Method = Awaited<ReturnType<typeof paymentMethodsList>>[number];

/** Find a student, pick what they are paying for, and record the payment. */
export function PaymentCollector({ methods, today, initialStudent, initialDues }: { methods: Method[]; today: string; initialStudent: PayStudent | null; initialDues: DueItem[] }) {
  const [pending, startTransition] = useTransition();
  const [student, setStudent] = useState<PayStudent | null>(initialStudent);
  const [dues, setDues] = useState<DueItem[]>(initialDues);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<{ no: string; amount: string; student: string } | null>(null);
  const [details, setDetails] = useState<PaymentDetails>({ paymentDate: today, methodId: methods[0]?.id ?? "", referenceNo: "", payerName: "", notes: "" });

  const totalCents = Object.values(amounts).reduce((sum, v) => sum + toCents(v), 0);
  const patchDetails = (patch: Partial<PaymentDetails>) => setDetails((d) => ({ ...d, ...patch }));

  function load(s: PayStudent, keepReceipt = false) {
    setStudent(s);
    setAmounts({});
    setErrors({});
    if (!keepReceipt) setReceipt(null);
    startTransition(async () => {
      try {
        setDues(await studentDueListQuery({ studentId: s.id }));
      } catch {
        toast.error("Could not load this student's dues.");
      }
    });
  }

  function reset() {
    setStudent(null);
    setDues([]);
    setAmounts({});
    setReceipt(null);
    setErrors({});
    setDetails((d) => ({ ...d, referenceNo: "", payerName: "", notes: "" }));
  }

  function collect() {
    if (!student) return;
    setErrors({});
    startTransition(async () => {
      const allocations = Object.entries(amounts)
        .filter(([, v]) => toCents(v) > 0)
        .map(([studentFeeId, v]) => ({ studentFeeId, amount: fromCents(toCents(v)) }));
      const r = await collectPaymentAction({
        studentId: student.id,
        paymentDate: details.paymentDate,
        amount: fromCents(totalCents),
        methodId: details.methodId,
        referenceNo: details.referenceNo.trim() || undefined,
        payerName: details.payerName.trim() || undefined,
        notes: details.notes.trim() || undefined,
        allocations,
      });
      if (r.ok) {
        setReceipt({ no: r.data.receiptNo, amount: fromCents(totalCents), student: student.fullName });
        toast.success(`Receipt ${r.data.receiptNo}`);
        setDetails((d) => ({ ...d, referenceNo: "", notes: "" }));
        load(student, true);
        return;
      }
      const next: Record<string, string> = {};
      for (const [field, messages] of Object.entries(r.fieldErrors ?? {})) if (messages[0]) next[field] = messages[0];
      setErrors(next);
      toast.error(r.message);
    });
  }

  if (!student) {
    return (
      <div className="panel-shadow max-w-3xl space-y-3 rounded-2xl border bg-card p-4">
        <p className="flex items-center gap-2 text-sm font-medium"><Search className="size-4 text-primary" aria-hidden /> Find the student</p>
        <StudentSearch onSelect={(s) => load(s)} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <StudentHeader student={student} onChange={reset} />
      {receipt && <Receipt receiptNo={receipt.no} amount={receipt.amount} student={receipt.student} />}

      {pending && dues.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> Loading fees…</p>
      ) : dues.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          {receipt ? "Nothing else is owed. This student is fully paid up." : "No outstanding fees for this student."}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">What is being paid</h2>
            <DueList dues={dues} amounts={amounts} today={today} onChange={(id, v) => setAmounts((a) => ({ ...a, [id]: v }))} />
            {errors.allocations && <p role="alert" className="text-sm text-destructive">{errors.allocations}</p>}
          </div>
          <div className="panel-shadow space-y-4 rounded-2xl border bg-card p-4">
            <PaymentDetailsFields value={details} onChange={patchDetails} methods={methods} errors={errors} today={today} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-sm text-muted-foreground">Total to collect <span className="tabular ml-1 text-xl font-semibold text-foreground">{formatMoney(fromCents(totalCents))}</span></p>
              <Button onClick={collect} disabled={pending || totalCents <= 0 || !details.methodId}>
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Collect payment
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
