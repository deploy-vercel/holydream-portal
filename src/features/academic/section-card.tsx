"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, DoorOpen, Pencil, Trash2, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PersonPhoto } from "@/components/shared/person-photo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { deleteSectionAction } from "./actions-classes";
import { ProgressBar } from "./class-bits";
import { classTone, rateTone } from "./class-theme";
import { markedCount, presentRate, type SectionCardData } from "./class-types";

function AttendancePill({ letter, label, value, className }: { letter: string; label: string; value: number; className: string }) {
  return (
    <span title={label} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", className)}>
      <span className="font-semibold">{letter}</span>
      <span className="tabular">{value}</span>
    </span>
  );
}

function SectionHeader({
  section,
  className,
  levelOrder,
  href,
  canManage,
  onEdit,
}: {
  section: SectionCardData;
  className: string;
  levelOrder: number;
  href: string;
  canManage: boolean;
  onEdit: () => void;
}) {
  const tone = classTone(levelOrder);
  return (
    <div className="flex items-center gap-3 p-4 pb-3">
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-bold text-white shadow-md transition-transform duration-300 group-hover/card:rotate-6", tone.gradient)}>
        {section.name.slice(0, 2)}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold">
          <Link href={href} className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring">
            {className} · {section.name}
          </Link>
        </h3>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <DoorOpen className="size-3" aria-hidden />
          {section.room ?? "No room set"}
        </p>
      </div>
      {canManage && (
        <div className="relative z-10 flex items-center">
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit section ${section.name}`}>
            <Pencil className="size-3.5" />
          </Button>
          <ConfirmDialog
            trigger={<Button variant="ghost" size="icon-sm" aria-label={`Delete section ${section.name}`}><Trash2 className="size-3.5 text-destructive" /></Button>}
            title={`Delete section ${section.name}?`}
            description="A section that already has students, attendance or marks cannot be deleted."
            confirmLabel="Delete section"
            destructive
            onConfirm={async () => {
              const r = await deleteSectionAction({ id: section.id });
              if (!r.ok) return r.message;
              toast.success("Section deleted");
            }}
          />
        </div>
      )}
    </div>
  );
}

function TeacherStrip({ section }: { section: SectionCardData }) {
  return (
    <div className="mx-4 flex items-center gap-3 rounded-xl bg-muted/50 p-2.5">
      {section.classTeacherName ? (
        <PersonPhoto name={section.classTeacherName} fileId={section.classTeacherPhotoId} className="size-9" />
      ) : (
        <span className="flex size-9 items-center justify-center rounded-full bg-warning/20 text-warning-foreground dark:text-warning">
          <UserRound className="size-4" aria-hidden />
        </span>
      )}
      <div className="min-w-0 leading-tight">
        <p className="text-[11px] text-muted-foreground">Class teacher</p>
        <p className={cn("truncate text-sm font-medium", !section.classTeacherName && "text-warning-foreground dark:text-warning")}>
          {section.classTeacherName ?? "Not assigned"}
        </p>
      </div>
    </div>
  );
}

export function SectionCard({
  section,
  classId,
  sessionId,
  className,
  levelOrder,
  subjectTotal,
  canManage,
  onEdit,
}: {
  section: SectionCardData;
  classId: string;
  sessionId: string;
  className: string;
  levelOrder: number;
  subjectTotal: number;
  canManage: boolean;
  onEdit: () => void;
}) {
  const tone = classTone(levelOrder);
  const st = section.stats;
  const rate = presentRate(st);
  const rateColor = rateTone(rate);
  const marked = markedCount(st);
  const fill = section.capacity ? Math.round((st.enrolled / section.capacity) * 100) : null;
  const teachersPct = subjectTotal > 0 ? Math.round((section.assignedSubjects / subjectTotal) * 100) : 0;

  return (
    <article className={cn("group/card panel-shadow relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl", tone.hover)}>
      <span aria-hidden className={cn("h-1.5 w-full", tone.bar)} />
      <SectionHeader section={section} className={className} levelOrder={levelOrder} href={`/admin/classes/${classId}/sections/${section.id}?session=${sessionId}`} canManage={canManage} onEdit={onEdit} />
      <TeacherStrip section={section} />

      <div className="space-y-3 p-4">
        <div className="flex items-end justify-between">
          <div className="flex items-center gap-2">
            <span className={cn("flex size-8 items-center justify-center rounded-lg", tone.soft, tone.text)}>
              <Users className="size-4" aria-hidden />
            </span>
            <div className="leading-tight">
              <p className="tabular text-xl font-semibold">
                {st.enrolled}
                {section.capacity ? <span className="text-sm font-normal text-muted-foreground"> / {section.capacity}</span> : null}
              </p>
              <p className="text-[11px] text-muted-foreground">Students enrolled</p>
            </div>
          </div>
          <p className="text-right text-xs text-muted-foreground">
            Boys <span className="tabular font-medium text-foreground">{st.male}</span> · Girls{" "}
            <span className="tabular font-medium text-foreground">{st.female}</span>
          </p>
        </div>
        {fill !== null && <ProgressBar value={fill} fillClass={fill > 100 ? "bg-destructive" : tone.fill} />}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Today&apos;s attendance</span>
            <span className={cn("tabular font-semibold", rateColor.text)}>{rate === null ? "Not marked" : `${rate}%`}</span>
          </div>
          <ProgressBar value={rate ?? 0} fillClass={rateColor.fill} />
          {marked > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              <AttendancePill letter="P" label="Present" value={st.present} className="bg-success/15 text-success" />
              <AttendancePill letter="A" label="Absent" value={st.absent} className="bg-destructive/10 text-destructive" />
              <AttendancePill letter="L" label="Late" value={st.late} className="bg-warning/25 text-warning-foreground dark:text-warning" />
              <AttendancePill letter="V" label="Leave" value={st.leave} className="bg-info/15 text-info" />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-muted-foreground">
              <BookOpen className="size-3" aria-hidden />
              Subject teachers
            </span>
            <span className="tabular font-semibold">{section.assignedSubjects} / {subjectTotal}</span>
          </div>
          <ProgressBar value={teachersPct} fillClass={teachersPct === 100 ? "bg-success" : "bg-warning"} />
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t bg-muted/30 px-4 py-2.5 text-xs font-medium text-primary">
        <span>Open section details</span>
        <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/card:translate-x-1" aria-hidden />
      </div>
    </article>
  );
}
