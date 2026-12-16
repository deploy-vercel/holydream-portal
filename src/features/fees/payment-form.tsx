"use client";

import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { paymentMethodsList } from "./queries";

type Method = Awaited<ReturnType<typeof paymentMethodsList>>[number];

export interface PaymentDetails {
  paymentDate: string;
  methodId: string;
  referenceNo: string;
  payerName: string;
  notes: string;
}

/** Date, method, reference and notes of a payment. The reference becomes required for methods that need one. */
export function PaymentDetailsFields({
  value,
  onChange,
  methods,
  errors,
  today,
}: {
  value: PaymentDetails;
  onChange: (patch: Partial<PaymentDetails>) => void;
  methods: Method[];
  errors: Record<string, string>;
  today: string;
}) {
  const method = methods.find((m) => m.id === value.methodId);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <FormField id="pay-date" label="Payment date" required error={errors.paymentDate}>
        <Input id="pay-date" type="date" max={today} value={value.paymentDate} onChange={(e) => onChange({ paymentDate: e.target.value })} />
      </FormField>
      <FormField id="pay-method" label="Method" required error={errors.methodId}>
        <Select value={value.methodId} onValueChange={(v) => onChange({ methodId: v ?? "" })}>
          <SelectTrigger id="pay-method" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
          <SelectContent>{methods.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <FormField
        id="pay-ref"
        label={method?.requiresReference ? "Reference / transaction no." : "Reference (optional)"}
        required={!!method?.requiresReference}
        error={errors.referenceNo}
      >
        <Input id="pay-ref" value={value.referenceNo} maxLength={100} onChange={(e) => onChange({ referenceNo: e.target.value })} />
      </FormField>
      <FormField id="pay-payer" label="Paid by (optional)" error={errors.payerName}>
        <Input id="pay-payer" value={value.payerName} maxLength={200} placeholder="Guardian's name" onChange={(e) => onChange({ payerName: e.target.value })} />
      </FormField>
      <FormField id="pay-notes" label="Note (optional)" error={errors.notes} className="sm:col-span-2">
        <Textarea id="pay-notes" rows={2} maxLength={500} value={value.notes} onChange={(e) => onChange({ notes: e.target.value })} />
      </FormField>
    </div>
  );
}
