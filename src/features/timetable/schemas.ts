import { z } from "zod";

export const PERIOD_KINDS = ["lesson", "break"] as const;
export const DAYS = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 7, label: "Sunday", short: "Sun" },
] as const;

export type TimetableDay = (typeof DAYS)[number];

/**
 * Days shown on a timetable: every weekday except the school's weekly holidays,
 * plus any holiday that already carries a lesson so existing data never disappears.
 */
export function visibleDays(weeklyHolidays: readonly number[], usedDays: readonly number[] = []): TimetableDay[] {
  const holidays = new Set(weeklyHolidays);
  const used = new Set(usedDays);
  return DAYS.filter((d) => !holidays.has(d.value) || used.has(d.value));
}

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time such as 09:00");

const periodBase = z.object({
  name: z.string().trim().min(1, "Enter a name").max(50),
  kind: z.enum(PERIOD_KINDS, { message: "Choose lesson or break" }),
  startTime: clock,
  endTime: clock,
  isActive: z.boolean(),
});

const endsAfterStart = (v: { startTime: string; endTime: string }) => v.endTime > v.startTime;
const endsAfterStartMessage = { message: "End time must be after the start time", path: ["endTime"] };

export const createPeriodSchema = periodBase.refine(endsAfterStart, endsAfterStartMessage);
export const updatePeriodSchema = periodBase.extend({ id: z.uuid() }).refine(endsAfterStart, endsAfterStartMessage);
export const deletePeriodSchema = z.object({ id: z.uuid() });

export type CreatePeriodInput = z.infer<typeof createPeriodSchema>;

const entryBase = z.object({
  sectionId: z.uuid("Choose a section"),
  dayOfWeek: z.number().int().min(1).max(7),
  periodId: z.uuid("Choose a period"),
  subjectId: z.uuid("Choose a subject"),
  teacherId: z.uuid("Choose a teacher"),
  room: z.string().trim().max(30).optional(),
});

export const createEntrySchema = entryBase;
export const updateEntrySchema = entryBase.extend({ id: z.uuid() });
export const deleteEntrySchema = z.object({ id: z.uuid() });

export type CreateEntryInput = z.infer<typeof createEntrySchema>;
