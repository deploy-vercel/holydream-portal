import { listPeriods, busySlotsElsewhere, sectionEntries } from "@/features/timetable/queries";
import { SectionTimetable } from "@/features/timetable/section-timetable";
import { visibleDays } from "@/features/timetable/schemas";
import { addDays, formatDate, isoWeekday } from "@/lib/dates";
import { getSetting } from "@/lib/settings";
import { teacherOptions } from "./queries2";
import type { ClassDetail } from "./class-types";
import { SectionAttendance } from "./section-attendance";
import { SectionHero } from "./section-hero";
import { SectionNotices } from "./section-notices";
import { SectionOverview } from "./section-overview";
import { sectionAttendanceTrend, sectionStudentRows } from "./section-queries";
import { sectionNotices, sectionResultRows } from "./section-queries2";
import { SectionResults } from "./section-results";
import { SectionStudents } from "./section-students";
import { SectionTabs } from "./section-tabs";
import { latestResults, summariseExams, type SectionInfo } from "./section-types";

const TREND_DAYS = 45;

/** Loads everything the section page needs, then lays out the banner and the tabs. */
export async function SectionBody({
  info,
  today,
  detail,
  canOpenStudents,
  canOpenResults,
  canEditTimetable,
  teacherHref,
}: {
  info: SectionInfo;
  today: string;
  detail: ClassDetail;
  canOpenStudents: boolean;
  canOpenResults: boolean;
  canEditTimetable: boolean;
  teacherHref: string | null;
}) {
  const from = addDays(today, -TREND_DAYS);
  const [students, trend, resultRows, notices, periods, entries, busy, teachers, weeklyHolidays] = await Promise.all([
    sectionStudentRows(info.id, today),
    sectionAttendanceTrend(info.id, from, today),
    sectionResultRows(info.id),
    sectionNotices(info.classId, info.id),
    listPeriods(),
    sectionEntries(info.sessionId, info.id),
    // Only an editor needs the other sections' bookings (to warn about a double-booked teacher).
    canEditTimetable ? busySlotsElsewhere(info.sessionId, info.id) : Promise.resolve([]),
    canEditTimetable ? teacherOptions() : Promise.resolve([]),
    getSetting("school.weekly_holidays"),
  ]);

  const names = new Map(students.map((s) => [s.enrollmentId, s.fullName]));
  const exams = summariseExams(resultRows, names);
  const latest = latestResults(resultRows);
  const latestRecord = Object.fromEntries(latest);
  const latestValues = [...latest.values()];
  const avgResult = latestValues.length ? latestValues.reduce((s, r) => s + r.percentage, 0) / latestValues.length : null;

  const marked = students.filter((s) => s.todayStatus).length;
  const inSchool = students.filter((s) => s.todayStatus === "present" || s.todayStatus === "late").length;

  const subjectTeachers = detail.subjects.map((sub) => {
    const a = sub.teachers[info.id];
    return {
      subjectId: sub.subjectId,
      subjectName: sub.name,
      subjectCode: sub.code,
      teacherName: a?.teacherName ?? null,
      teacherPhotoId: a?.teacherPhotoId ?? null,
    };
  });

  return (
    <>
      <SectionHero
        info={info}
        enrolled={students.length}
        male={students.filter((s) => s.gender === "male").length}
        female={students.filter((s) => s.gender === "female").length}
        todayPresent={inSchool}
        todayMarked={marked}
        avgResult={avgResult}
        teacherHref={teacherHref}
      />
      <SectionTabs
        counts={{ students: students.length, timetable: entries.length, results: exams.length, notices: notices.length }}
        panels={{
          overview: <SectionOverview students={students} subjectTeachers={subjectTeachers} latestExam={exams[0] ?? null} notices={notices} />,
          students: <SectionStudents students={students} latest={latestRecord} canOpen={canOpenStudents} />,
          timetable: (
            <SectionTimetable
              sectionId={info.id}
              sectionLabel={`${info.className} · Section ${info.name}`}
              defaultRoom={info.room}
              days={visibleDays(weeklyHolidays, entries.map((e) => e.dayOfWeek))}
              periods={periods}
              entries={entries}
              subjects={detail.subjects.map((sub) => ({
                subjectId: sub.subjectId,
                name: sub.name,
                code: sub.code,
                teacherId: sub.teachers[info.id]?.teacherId ?? null,
                teacherName: sub.teachers[info.id]?.teacherName ?? null,
              }))}
              teachers={teachers}
              busy={busy}
              today={isoWeekday(today)}
              canEdit={canEditTimetable}
            />
          ),
          results: <SectionResults exams={exams} sectionId={info.id} linkResults={canOpenResults} />,
          attendance: <SectionAttendance today={formatDate(today)} trend={trend} students={students} periodLabel={`Last ${TREND_DAYS} days`} />,
          notices: <SectionNotices notices={notices} />,
        }}
      />
    </>
  );
}
