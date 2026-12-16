import { Award, CalendarCheck, Wallet } from "lucide-react";
import { MetricCard, Ring } from "@/features/dashboard/ui";
import { rateTone } from "@/features/attendance/attendance-parts";
import { attendanceRateOf, tallyOf, type AttendanceRecord } from "@/features/attendance/history";
import { fromCents } from "@/features/fees/money";
import { fmtPercent, ordinal } from "@/features/results/stats";
import { monthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { FeeTotals } from "./fee-totals";
import type { StudentResultRow } from "./profile-queries";

/**
 * Three numbers that answer "how is this student doing?" before anyone opens a
 * tab. Each card is only built from data the viewer is allowed to see: pass
 * `undefined` to leave one out. Cards link to their tab.
 */
export function ProfileSnapshot({
  month,
  attendance,
  latestResult,
  fees,
  tabHref,
}: {
  month: string;
  attendance?: AttendanceRecord[];
  latestResult?: StudentResultRow | null;
  fees?: FeeTotals;
  tabHref: (tab: string) => string;
}) {
  const cards: React.ReactNode[] = [];

  if (attendance) {
    const tally = tallyOf(attendance);
    const rate = attendanceRateOf(tally);
    cards.push(
      <MetricCard
        key="attendance"
        label={`Attendance · ${monthLabel(month)}`}
        value={rate === null ? "-" : `${rate}%`}
        hint={rate === null ? "Nothing recorded this month" : `${tally.present + tally.late} in school · ${tally.absent} absent · ${tally.leave} on leave`}
        icon={<CalendarCheck />}
        tone={rateTone(rate)}
        href={tabHref("attendance")}
        footer={<Ring value={rate} size={56} stroke={6} tone={rateTone(rate)} label="Attendance rate" />}
      />,
    );
  }

  if (latestResult !== undefined) {
    cards.push(
      <MetricCard
        key="result"
        label="Latest result"
        value={latestResult ? fmtPercent(latestResult.percentage, 1) : "-"}
        hint={
          latestResult
            ? `${latestResult.examName} · grade ${latestResult.gradeLabel ?? "-"} · rank ${ordinal(latestResult.position)}`
            : "No results yet"
        }
        icon={<Award />}
        tone={latestResult ? (latestResult.resultStatus === "pass" ? "success" : "danger") : "primary"}
        href={tabHref("results")}
        index={1}
      />,
    );
  }

  if (fees) {
    cards.push(
      <MetricCard
        key="fees"
        label="Fee balance"
        value={formatMoney(fromCents(fees.dueCents))}
        hint={
          fees.overdueCount > 0
            ? `${fees.overdueCount} overdue · ${formatMoney(fromCents(fees.overdueCents))}`
            : fees.openCount > 0
              ? `${fees.openCount} open items, none late`
              : "All paid up"
        }
        icon={<Wallet />}
        tone={fees.overdueCount > 0 ? "danger" : fees.dueCents > 0 ? "warning" : "success"}
        href={tabHref("fees")}
        index={2}
      />,
    );
  }

  if (cards.length === 0) return null;
  return <div className="mb-4 grid gap-4 md:grid-cols-3">{cards}</div>;
}
