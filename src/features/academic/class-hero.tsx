import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, Layers, UserCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { classTone } from "./class-theme";
import { markedCount, presentRate, type ClassDetail } from "./class-types";

interface HeroClass {
  name: string;
  code: string;
  levelOrder: number;
  isActive: boolean;
  promotesToName: string | null;
  promotesToId: string | null;
}

function HeroStat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-3.5 py-3 ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/15">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15 [&_svg]:size-4.5">{icon}</span>
      <span className="min-w-0 leading-tight">
        <span className="tabular block text-xl font-semibold">{value}</span>
        <span className="block truncate text-xs text-white/75">{label}</span>
      </span>
    </div>
  );
}

/** Colourful banner on top of a class page with the numbers that matter most. */
export function ClassHero({
  cls,
  sessionName,
  sessionId,
  detail,
}: {
  cls: HeroClass;
  sessionName: string;
  sessionId: string;
  detail: ClassDetail;
}) {
  const tone = classTone(cls.levelOrder);
  const totals = detail.sections.reduce(
    (acc, s) => ({
      enrolled: acc.enrolled + s.stats.enrolled,
      present: acc.present + s.stats.present,
      absent: acc.absent + s.stats.absent,
      late: acc.late + s.stats.late,
      leave: acc.leave + s.stats.leave,
    }),
    { enrolled: 0, present: 0, absent: 0, late: 0, leave: 0 },
  );
  const rate = presentRate(totals);
  const teacherIds = new Set<string>();
  for (const s of detail.sections) if (s.classTeacherId) teacherIds.add(s.classTeacherId);
  for (const sub of detail.subjects) for (const t of Object.values(sub.teachers)) teacherIds.add(t.teacherId);

  return (
    <section
      className={cn(
        "relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-xl animate-in fade-in zoom-in-95 duration-500 sm:p-6",
        tone.gradient,
      )}
    >
      <span aria-hidden className="float-slow pointer-events-none absolute -top-16 -right-10 size-64 rounded-full bg-white/15 blur-2xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 size-56 rounded-full bg-black/10 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl font-bold ring-2 ring-white/30 backdrop-blur-sm">
            {cls.code.slice(0, 3)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{cls.name}</h2>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">{cls.isActive ? "Active" : "Inactive"}</span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" aria-hidden />{sessionName}</span>
              <span>Level {cls.levelOrder}</span>
              {cls.promotesToId ? (
                <Link href={`/admin/classes/${cls.promotesToId}?session=${sessionId}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
                  Promotes to {cls.promotesToName} <ArrowRight className="size-3" aria-hidden />
                </Link>
              ) : (
                <span>Final class</span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <HeroStat icon={<Users />} value={totals.enrolled} label="Students" />
        <HeroStat icon={<Layers />} value={detail.sections.length} label="Sections" />
        <HeroStat icon={<BookOpen />} value={detail.subjects.length} label="Subjects" />
        <HeroStat icon={<UserCheck />} value={teacherIds.size} label="Teachers" />
        <HeroStat
          icon={<CalendarDays />}
          value={rate === null ? "-" : `${rate}%`}
          label={rate === null ? "Not marked today" : `Present today (${totals.present + totals.late}/${markedCount(totals)})`}
        />
      </div>
    </section>
  );
}
