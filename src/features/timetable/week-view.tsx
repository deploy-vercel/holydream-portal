import { CalendarClock } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { isoWeekday, todayIn } from "@/lib/dates";
import { getSetting, getTimezone } from "@/lib/settings";
import { listPeriods } from "./queries";
import { visibleDays } from "./schemas";
import { TimetableGrid, type GridAudience } from "./timetable-grid";
import { gridPeriods, type TimetableEntry } from "./types";

/**
 * Read-only weekly timetable for the teacher and student pages: the same grid the
 * admin edits on the section page, so everyone sees one consistent routine.
 */
export async function WeekView({ entries, audience }: { entries: TimetableEntry[]; audience: GridAudience }) {
  const [periods, holidays, timezone] = await Promise.all([listPeriods(), getSetting("school.weekly_holidays"), getTimezone()]);
  const shown = gridPeriods(periods, entries);
  if (entries.length === 0 || shown.length === 0) {
    return (
      <EmptyState
        icon={<CalendarClock aria-hidden />}
        title="No timetable yet"
        description="Your weekly routine will appear here once the school publishes it."
      />
    );
  }
  return (
    <TimetableGrid
      days={visibleDays(holidays, entries.map((e) => e.dayOfWeek))}
      periods={shown}
      entries={entries}
      today={isoWeekday(todayIn(timezone))}
      audience={audience}
    />
  );
}
