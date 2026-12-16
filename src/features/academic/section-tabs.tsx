"use client";

import { Bell, CalendarCheck, CalendarClock, LayoutDashboard, Trophy, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface SectionTabPanels {
  overview: React.ReactNode;
  students: React.ReactNode;
  timetable: React.ReactNode;
  results: React.ReactNode;
  attendance: React.ReactNode;
  notices: React.ReactNode;
}

export interface SectionTabCounts {
  students: number;
  timetable: number;
  results: number;
  notices: number;
}

/** Tab shell for the section page. Panels are rendered on the server and passed in. */
export function SectionTabs({ panels, counts }: { panels: SectionTabPanels; counts: SectionTabCounts }) {
  const items = [
    { value: "overview", label: "Overview", icon: <LayoutDashboard aria-hidden />, count: null as number | null },
    { value: "students", label: "Students", icon: <Users aria-hidden />, count: counts.students },
    { value: "timetable", label: "Timetable", icon: <CalendarClock aria-hidden />, count: counts.timetable },
    { value: "results", label: "Results", icon: <Trophy aria-hidden />, count: counts.results },
    { value: "attendance", label: "Attendance", icon: <CalendarCheck aria-hidden />, count: null },
    { value: "notices", label: "Notices", icon: <Bell aria-hidden />, count: counts.notices },
  ];
  return (
    <Tabs defaultValue="overview" className="gap-5">
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <TabsList className="h-auto w-max justify-start gap-1 rounded-xl p-1">
          {items.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="h-9 flex-none gap-2 px-3.5">
              {t.icon} {t.label}
              {t.count !== null && <span className="tabular rounded-full bg-muted px-1.5 text-[11px]">{t.count}</span>}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {items.map((t) => (
        <TabsContent key={t.value} value={t.value} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
          {panels[t.value as keyof SectionTabPanels]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
