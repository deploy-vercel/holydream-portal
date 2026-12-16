import { Briefcase, Cake, CalendarDays, GraduationCap, Mail, Phone } from "lucide-react";
import { ProfileHero, type HeroFact } from "@/components/shared/profile-hero";
import { StatusBadge } from "@/components/shared/status-badge";
import { ageOn, formatDate, tenureLabel } from "@/lib/dates";
import type { getTeacherForView } from "./queries";
import { EMPLOYMENT_LABEL, type EmploymentStatus } from "./schemas";

type View = NonNullable<Awaited<ReturnType<typeof getTeacherForView>>>;

/** Teacher banner: role, status, length of service and how to reach them. */
export function TeacherHero({ view, today, photoControl }: { view: View; today: string; photoControl?: React.ReactNode }) {
  const t = view.teacher;
  const status = (t.employmentStatus ?? "active") as EmploymentStatus;
  const until = t.leavingDate && t.leavingDate < today ? t.leavingDate : today;

  const facts: HeroFact[] = [
    { icon: <Briefcase />, label: "Designation", value: t.designation },
    { icon: <GraduationCap />, label: "Qualification", value: t.qualification },
    {
      icon: <CalendarDays />,
      label: "Joined",
      value: t.joiningDate ? `${formatDate(t.joiningDate)} · ${tenureLabel(t.joiningDate, until)}` : null,
    },
    { icon: <Cake />, label: "Age", value: t.dateOfBirth ? `${ageOn(t.dateOfBirth, today)} yrs` : null },
    {
      icon: <Phone />,
      label: "Phone",
      value: t.phone ? (
        <a href={`tel:${t.phone}`} className="hover:text-primary">
          {t.phone}
        </a>
      ) : null,
    },
    {
      icon: <Mail />,
      label: "Email",
      value: t.email ? (
        <a href={`mailto:${t.email}`} className="hover:text-primary">
          {t.email}
        </a>
      ) : null,
    },
  ];

  return (
    <ProfileHero
      name={t.fullName ?? "Teacher"}
      photoFileId={t.photoFileId}
      subtitle={<span className="font-mono text-xs">{t.employeeId}</span>}
      badges={
        view.archived ? (
          <StatusBadge status="archived" />
        ) : status === "active" ? (
          <StatusBadge status="active" />
        ) : (
          <span className="inline-flex h-6 items-center rounded-full bg-warning/25 px-2.5 text-xs font-medium text-warning-foreground dark:text-warning">
            {EMPLOYMENT_LABEL[status] ?? status}
          </span>
        )
      }
      facts={facts}
      photoControl={photoControl}
    />
  );
}
