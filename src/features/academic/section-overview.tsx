import { BookOpen, GraduationCap, Trophy } from "lucide-react";
import { SectionCard } from "@/components/shared/section-card";
import { PersonPhoto } from "@/components/shared/person-photo";
import { cn } from "@/lib/utils";
import { ProgressBar } from "./class-bits";
import { fmtPct, type ExamSummary, type SectionNotice, type SectionStudentRow } from "./section-types";

export interface SubjectTeacherRow {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string | null;
  teacherPhotoId: string | null;
}

/** Default tab: gender split, subject teachers, latest exam and the newest notices. */
export function SectionOverview({
  students,
  subjectTeachers,
  latestExam,
  notices,
}: {
  students: SectionStudentRow[];
  subjectTeachers: SubjectTeacherRow[];
  latestExam: ExamSummary | null;
  notices: SectionNotice[];
}) {
  const male = students.filter((s) => s.gender === "male").length;
  const female = students.filter((s) => s.gender === "female").length;
  const other = students.length - male - female;
  const pct = (n: number) => (students.length ? Math.round((n / students.length) * 100) : 0);
  const assigned = subjectTeachers.filter((s) => s.teacherName).length;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <SectionCard title="Students" description="Gender split of this section" className="lg:col-span-1">
        <div className="space-y-4">
          {[
            { label: "Boys", n: male, fill: "bg-sky-500" },
            { label: "Girls", n: female, fill: "bg-pink-500" },
            ...(other > 0 ? [{ label: "Other", n: other, fill: "bg-violet-500" }] : []),
          ].map((g) => (
            <div key={g.label} className="space-y-1.5">
              <div className="flex justify-between text-sm"><span>{g.label}</span><span className="tabular font-semibold">{g.n} · {pct(g.n)}%</span></div>
              <ProgressBar value={pct(g.n)} fillClass={g.fill} className="h-2" />
            </div>
          ))}
          <p className="border-t pt-3 text-sm text-muted-foreground">Total <span className="tabular font-semibold text-foreground">{students.length}</span> active students</p>
        </div>
      </SectionCard>

      <SectionCard title="Subject teachers" description={`${assigned} of ${subjectTeachers.length} subjects have a teacher`} className="lg:col-span-2">
        {subjectTeachers.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No subjects have been added to this class yet.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {subjectTeachers.map((s) => (
              <li key={s.subjectId} className="flex items-center gap-3 rounded-xl bg-muted/40 p-2.5 transition-colors hover:bg-muted">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-bold text-primary">{s.subjectCode.slice(0, 3).toUpperCase()}</span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-medium">{s.subjectName}</p>
                  <p className={cn("truncate text-xs", s.teacherName ? "text-muted-foreground" : "text-warning-foreground dark:text-warning")}>{s.teacherName ?? "No teacher assigned"}</p>
                </div>
                {s.teacherName && <PersonPhoto name={s.teacherName} fileId={s.teacherPhotoId} className="size-7" />}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Latest exam" description={latestExam ? latestExam.examName : "No results yet"} className="lg:col-span-2">
        {latestExam ? (
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { label: "Students", value: latestExam.total, icon: <GraduationCap /> },
              { label: "Pass rate", value: `${Math.round((latestExam.passed / Math.max(latestExam.total, 1)) * 100)}%`, icon: <Trophy /> },
              { label: "Average", value: fmtPct(latestExam.avg), icon: <BookOpen /> },
              { label: "Highest", value: fmtPct(latestExam.top), icon: <Trophy /> },
            ].map((k) => (
              <div key={k.label} className="rounded-xl bg-muted/40 p-3 text-center">
                <p className="tabular text-xl font-semibold">{k.value}</p>
                <p className="text-xs text-muted-foreground">{k.label}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">Results show up here after marks are calculated.</p>
        )}
      </SectionCard>

      <SectionCard title="Recent notices" className="lg:col-span-1">
        {notices.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No notices for this section.</p>
        ) : (
          <ul className="space-y-2">
            {notices.slice(0, 3).map((n) => (
              <li key={n.id} className="rounded-xl bg-muted/40 p-2.5">
                <p className="truncate text-sm font-medium">{n.title}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
