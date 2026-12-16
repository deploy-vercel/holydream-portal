import Link from "next/link";
import { CalendarCheck, DoorOpen, Phone, Trophy, UserRound, Users } from "lucide-react";
import { PersonPhoto } from "@/components/shared/person-photo";
import { cn } from "@/lib/utils";
import { classTone } from "./class-theme";
import { attendanceRate, fmtPct, type SectionInfo } from "./section-types";

function Stat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-3.5 py-3 ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/15">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15 [&_svg]:size-4">{icon}</span>
      <span className="min-w-0 leading-tight">
        <span className="tabular block text-xl font-semibold">{value}</span>
        <span className="block truncate text-xs text-white/75">{label}</span>
      </span>
    </div>
  );
}

/** Banner on top of a section page: who runs it and the numbers that matter. */
export function SectionHero({
  info,
  enrolled,
  male,
  female,
  todayPresent,
  todayMarked,
  avgResult,
  teacherHref,
}: {
  info: SectionInfo;
  enrolled: number;
  male: number;
  female: number;
  todayPresent: number;
  todayMarked: number;
  avgResult: number | null;
  teacherHref: string | null;
}) {
  const tone = classTone(info.levelOrder);
  const rate = todayMarked > 0 ? attendanceRate({ present: todayPresent, absent: todayMarked - todayPresent, late: 0, leave: 0 }) : null;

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
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-3xl font-bold ring-2 ring-white/30 backdrop-blur-sm">
            {info.name.slice(0, 2)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
              {info.className} · Section {info.name}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
              <span>{info.sessionName}</span>
              <span className="inline-flex items-center gap-1.5">
                <DoorOpen className="size-3.5" aria-hidden />
                {info.room ?? "No room set"}
              </span>
              <span>{info.capacity ? `Capacity ${info.capacity}` : "No seat limit"}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-2.5 pr-4 ring-1 ring-white/15 backdrop-blur-sm">
          {info.classTeacherName ? (
            <PersonPhoto name={info.classTeacherName} fileId={info.classTeacherPhotoId} className="size-11 ring-white/40" />
          ) : (
            <span className="flex size-11 items-center justify-center rounded-full bg-white/20"><UserRound className="size-5" aria-hidden /></span>
          )}
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] text-white/70">Class teacher</p>
            {teacherHref && info.classTeacherName ? (
              <Link href={teacherHref} className="block truncate text-sm font-semibold underline-offset-2 hover:underline">{info.classTeacherName}</Link>
            ) : (
              <p className="truncate text-sm font-semibold">{info.classTeacherName ?? "Not assigned"}</p>
            )}
            {info.classTeacherPhone && (
              <a href={`tel:${info.classTeacherPhone}`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-white/80 hover:text-white">
                <Phone className="size-3" aria-hidden /> {info.classTeacherPhone}
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<Users />} value={enrolled} label={`Students · ${male} boys, ${female} girls`} />
        <Stat
          icon={<CalendarCheck />}
          value={rate === null ? "-" : `${rate}%`}
          label={rate === null ? "Attendance not marked today" : `Present today (${todayPresent}/${todayMarked})`}
        />
        <Stat icon={<Trophy />} value={avgResult === null ? "-" : fmtPct(avgResult)} label="Average of latest results" />
        <Stat
          icon={<Users />}
          value={info.capacity ? `${Math.max(info.capacity - enrolled, 0)}` : "Open"}
          label={info.capacity ? "Seats available" : "No seat limit"}
        />
      </div>
    </section>
  );
}
