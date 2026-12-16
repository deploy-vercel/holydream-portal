import "server-only";
import { and, asc, desc, eq, gte, lt, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, paymentMethods, payments, sections, studentEnrollments, studentFees, students, users } from "@/db/schema";
import { monthRange } from "@/lib/dates";

/** Open items: money still to be collected. */
const open = sql`${studentFees.status} in ('unpaid', 'partial')`;
const remaining = sql`(${studentFees.netAmount} - ${studentFees.paidAmount})`;

export interface FeeOverview {
  collectedThisMonth: string;
  collectedLastMonth: string;
  outstanding: string;
  openItems: number;
  overdue: string;
  overdueItems: number;
  /** Paid share of everything billed this session, 0-100, or null when nothing is billed. */
  collectionRate: number | null;
}

/** Headline money numbers for the fees page. `today` is the school's date (YYYY-MM-DD). */
export async function feeOverview(today: string, sessionId: string | null): Promise<FeeOverview> {
  const month = monthRange(today);
  const [y, m] = month.start.split("-").map(Number);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);

  const collected = (from: string, to: string) =>
    db
      .select({ total: sql<string>`coalesce(sum(${payments.amount}), 0)::text` })
      .from(payments)
      .where(and(eq(payments.status, "completed"), gte(payments.paymentDate, from), lt(payments.paymentDate, to)));
  const dues = (extra?: ReturnType<typeof lt>) =>
    db
      .select({ total: sql<string>`coalesce(sum(${remaining}), 0)::text`, n: sql<number>`count(*)::int` })
      .from(studentFees)
      .where(and(open, extra));

  const [thisMonth, lastMonth, all, late, billed] = await Promise.all([
    collected(month.start, month.end),
    collected(prev, month.start),
    dues(),
    dues(lt(studentFees.dueDate, today)),
    sessionId
      ? db
          .select({ net: sql<string>`coalesce(sum(${studentFees.netAmount}), 0)::text`, paid: sql<string>`coalesce(sum(${studentFees.paidAmount}), 0)::text` })
          .from(studentFees)
          .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentFees.enrollmentId))
          .where(and(eq(studentEnrollments.sessionId, sessionId), ne(studentFees.status, "cancelled")))
      : Promise.resolve([{ net: "0", paid: "0" }]),
  ]);

  const net = Number(billed[0].net);
  return {
    collectedThisMonth: thisMonth[0].total,
    collectedLastMonth: lastMonth[0].total,
    outstanding: all[0].total,
    openItems: all[0].n,
    overdue: late[0].total,
    overdueItems: late[0].n,
    collectionRate: net > 0 ? Math.round((Number(billed[0].paid) / net) * 100) : null,
  };
}

export interface DueRow {
  studentId: string;
  studentName: string;
  studentCode: string;
  className: string;
  sectionName: string;
  items: number;
  amount: string;
  /** Earliest due date among the open items, or null when none has one. */
  oldestDue: string | null;
}

/** One row per student with open dues in a session, biggest debt first. */
export async function dueRows(sessionId: string, classId?: string, overdueOnly = false, today?: string): Promise<DueRow[]> {
  return db
    .select({
      studentId: students.id,
      studentName: students.fullName,
      studentCode: students.studentCode,
      className: classes.name,
      sectionName: sections.name,
      items: sql<number>`count(*)::int`,
      amount: sql<string>`sum(${remaining})::text`,
      oldestDue: sql<string | null>`min(${studentFees.dueDate})::text`,
    })
    .from(studentFees)
    .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentFees.enrollmentId))
    .innerJoin(students, eq(students.id, studentEnrollments.studentId))
    .innerJoin(classes, eq(classes.id, studentEnrollments.classId))
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .where(
      and(
        open,
        eq(studentEnrollments.sessionId, sessionId),
        classId ? eq(studentEnrollments.classId, classId) : undefined,
        overdueOnly && today ? lt(studentFees.dueDate, today) : undefined,
      ),
    )
    .groupBy(students.id, classes.id, sections.id)
    .orderBy(desc(sql`sum(${remaining})`), asc(students.fullName));
}

export interface PaymentRow {
  id: string;
  receiptNo: string;
  studentName: string;
  studentCode: string;
  paymentDate: string;
  amount: string;
  methodName: string;
  referenceNo: string | null;
  status: string;
  receivedByName: string | null;
  voidReason: string | null;
}

/** Recent payments, newest first, optionally limited to a date range. */
export async function paymentRows(opts: { from?: string; to?: string; limit?: number } = {}): Promise<PaymentRow[]> {
  return db
    .select({
      id: payments.id,
      receiptNo: payments.receiptNo,
      studentName: students.fullName,
      studentCode: students.studentCode,
      paymentDate: payments.paymentDate,
      amount: payments.amount,
      methodName: paymentMethods.name,
      referenceNo: payments.referenceNo,
      status: payments.status,
      receivedByName: users.name,
      voidReason: payments.voidReason,
    })
    .from(payments)
    .innerJoin(students, eq(students.id, payments.studentId))
    .innerJoin(paymentMethods, eq(paymentMethods.id, payments.methodId))
    .leftJoin(users, eq(users.id, payments.receivedBy))
    .where(and(opts.from ? gte(payments.paymentDate, opts.from) : undefined, opts.to ? lte(payments.paymentDate, opts.to) : undefined))
    .orderBy(desc(payments.paymentDate), desc(payments.createdAt))
    .limit(opts.limit ?? 100);
}
