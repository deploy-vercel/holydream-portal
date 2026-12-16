import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/shared/skeletons";
import { PageHeader } from "@/components/shared/page-header";
import { PaymentCollector } from "@/features/fees/payment-collector";
import { paymentMethodsList, studentDueList, studentForPayment } from "@/features/fees/queries";
import { todayIn } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { UUID_PATTERN } from "@/lib/validators";
import { getTimezone } from "@/lib/settings";

export const metadata: Metadata = { title: "Collect payment" };

async function Content({ searchParams }: { searchParams: Promise<{ student?: string | string[] }> }) {
  await requirePermission("fees.collect");
  const raw = (await searchParams).student;
  const studentId = Array.isArray(raw) ? raw[0] : raw;

  const [methods, timezone] = await Promise.all([paymentMethodsList(), getTimezone()]);
  // Opened from the dues list: start on that student. A malformed id just shows the search box.
  const initial = studentId && UUID_PATTERN.test(studentId) ? await studentForPayment(studentId) : null;
  const dues = initial ? await studentDueList(initial.id) : [];

  return (
    <>
      <PageHeader
        title="Collect payment"
        description="Find a student, choose what they are paying for, and record the payment."
        breadcrumbs={[{ label: "Fees", href: "/admin/fees" }, { label: "Collect payment" }]}
      />
      <PaymentCollector methods={methods} today={todayIn(timezone)} initialStudent={initial} initialDues={dues} />
    </>
  );
}

export default function CollectPaymentPage({ searchParams }: PageProps<"/admin/fees/collect">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}