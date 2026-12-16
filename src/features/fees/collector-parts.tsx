import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";

export interface PayStudent {
  id: string;
  fullName: string;
  studentCode: string;
  className: string;
  sectionName: string;
}

/** Confirmation shown right after a payment is recorded. */
export function Receipt({ receiptNo, amount, student }: { receiptNo: string; amount: string; student: string }) {
  return (
    <div role="status" className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-4">
      <CheckCircle2 className="size-8 shrink-0 text-success" aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold text-success">Payment recorded</p>
        <p className="text-sm text-muted-foreground">
          Receipt <span className="font-mono font-semibold text-foreground">{receiptNo}</span> · {formatMoney(amount)} from {student}
        </p>
      </div>
    </div>
  );
}

/** Who is paying, with a way to switch to someone else. */
export function StudentHeader({ student, onChange }: { student: PayStudent; onChange: () => void }) {
  return (
    <div className="panel-shadow flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
      <div className="min-w-0">
        <p className="truncate font-semibold">{student.fullName}</p>
        <p className="text-xs text-muted-foreground">
          {student.studentCode} · {student.className} {student.sectionName}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onChange}>
        Change student
      </Button>
    </div>
  );
}
