"use client";

import { Ban } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { voidPaymentAction } from "./actions2";

/** Reverses a payment: the fee items it paid go back to unpaid/partial. A reason is required and audited. */
export function VoidPaymentButton({ id, receiptNo }: { id: string; receiptNo: string }) {
  return (
    <ConfirmDialog
      trigger={<Button variant="ghost" size="icon-sm" aria-label={`Void receipt ${receiptNo}`}><Ban className="size-3.5 text-destructive" /></Button>}
      title={`Void receipt ${receiptNo}?`}
      description="The payment is cancelled and the fee items it paid become due again. This cannot be undone."
      confirmLabel="Void payment"
      destructive
      requireReason
      reasonLabel="Why is this payment being voided?"
      onConfirm={async (reason) => {
        const r = await voidPaymentAction({ id, reason });
        if (!r.ok) return r.message;
        toast.success("Payment voided");
      }}
    />
  );
}
