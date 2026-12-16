"use client";

import { useState } from "react";
import { BookOpen, Layers, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SectionDialog, SubjectDialog } from "./class-dialogs";
import type { ClassDetail, ClassSubjectCardData, SectionCardData } from "./class-types";
import type { classOptions, listSessions } from "./queries";
import { SectionCard } from "./section-card";
import { SubjectCard } from "./subject-card";

interface Props {
  classId: string;
  className: string;
  levelOrder: number;
  sessionId: string;
  detail: ClassDetail;
  sessions: Awaited<ReturnType<typeof listSessions>>;
  classes: Awaited<ReturnType<typeof classOptions>>;
  teachers: { id: string; name: string }[];
  canManageSections: boolean;
  canManageSubjects: boolean;
  canAssign: boolean;
}

const ITEM = "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500";

export function ClassDetailView({ classId, className, levelOrder, sessionId, detail, sessions, classes, teachers, canManageSections, canManageSubjects, canAssign }: Props) {
  const [sectionOpen, setSectionOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<SectionCardData | null>(null);
  const [subjectOpen, setSubjectOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<ClassSubjectCardData | null>(null);

  const nextSort = detail.subjects.reduce((max, s) => Math.max(max, s.sortOrder), 0) + 1;

  function newSection() { setEditingSection(null); setSectionOpen(true); }
  function newSubject() { setEditingSubject(null); setSubjectOpen(true); }

  return (
    <>
      <Tabs defaultValue="sections" className="gap-5">
        <TabsList className="h-auto w-full justify-start gap-1 rounded-xl p-1 sm:w-fit">
          <TabsTrigger value="sections" className="h-9 flex-none gap-2 px-4">
            <Layers aria-hidden /> Sections
            <span className="tabular rounded-full bg-muted px-1.5 text-[11px]">{detail.sections.length}</span>
          </TabsTrigger>
          <TabsTrigger value="subjects" className="h-9 flex-none gap-2 px-4">
            <BookOpen aria-hidden /> Subjects &amp; teachers
            <span className="tabular rounded-full bg-muted px-1.5 text-[11px]">{detail.subjects.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sections" className="space-y-4">
          {canManageSections && detail.sections.length > 0 && (
            <div className="flex justify-end">
              <Button onClick={newSection}><Plus className="size-4" /> New section</Button>
            </div>
          )}
          {detail.sections.length === 0 ? (
            <EmptyState
              icon={<Layers aria-hidden />}
              title="No sections yet"
              description={`Create the first section of ${className} to start enrolling students.`}
              action={canManageSections ? <Button onClick={newSection}><Plus className="size-4" /> New section</Button> : undefined}
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {detail.sections.map((s, i) => (
                <li key={s.id} style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }} className={ITEM}>
                  <SectionCard
                    section={s}
                    classId={classId}
                    sessionId={sessionId}
                    className={className}
                    levelOrder={levelOrder}
                    subjectTotal={detail.subjects.length}
                    canManage={canManageSections}
                    onEdit={() => { setEditingSection(s); setSectionOpen(true); }}
                  />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="subjects" className="space-y-4">
          {canManageSubjects && detail.subjects.length > 0 && (
            <div className="flex justify-end">
              <Button onClick={newSubject}><Plus className="size-4" /> Add subject</Button>
            </div>
          )}
          {detail.subjects.length === 0 ? (
            <EmptyState
              icon={<BookOpen aria-hidden />}
              title="No subjects yet"
              description={`Add the subjects taught in ${className}, then choose a teacher for each section.`}
              action={canManageSubjects ? <Button onClick={newSubject}><Plus className="size-4" /> Add subject</Button> : undefined}
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {detail.subjects.map((sub, i) => (
                <li key={sub.id} style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }} className={ITEM}>
                  <SubjectCard
                    subject={sub}
                    sections={detail.sections}
                    sessionId={sessionId}
                    levelOrder={levelOrder}
                    teachers={teachers}
                    canEdit={canManageSubjects}
                    canAssign={canAssign}
                    onEdit={() => { setEditingSubject(sub); setSubjectOpen(true); }}
                  />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <SectionDialog
        open={sectionOpen}
        onOpenChange={(v) => { setSectionOpen(v); if (!v) setEditingSection(null); }}
        editing={editingSection}
        classId={classId}
        className={className}
        levelOrder={levelOrder}
        sessionId={sessionId}
        sessions={sessions}
        classes={classes}
        existingNames={detail.sections.map((s) => s.name)}
      />
      <SubjectDialog
        open={subjectOpen}
        onOpenChange={(v) => { setSubjectOpen(v); if (!v) setEditingSubject(null); }}
        editing={editingSubject}
        classId={classId}
        className={className}
        levelOrder={levelOrder}
        sessionId={sessionId}
        sessions={sessions}
        classes={classes}
        takenSubjectIds={detail.subjects.map((s) => s.subjectId)}
        nextSortOrder={nextSort}
      />
    </>
  );
}
