import { Cake, CalendarDays, GraduationCap, Hash, Phone, User } from "lucide-react";
import { ProfileHero, type HeroFact } from "@/components/shared/profile-hero";
import { StatusBadge } from "@/components/shared/status-badge";
import { ageOn, formatDate } from "@/lib/dates";
import type { getStudentForView } from "./queries";
import { GENDER_LABEL } from "./schemas";

type View = NonNullable<Awaited<ReturnType<typeof getStudentForView>>>;

/** Student banner: who they are, where they sit, and how to reach the family. */
export function StudentHero({ view, today, photoControl }: { view: View; today: string; photoControl?: React.ReactNode }) {
  const { student: s, family: f, enrollment } = view;
  const gender = s.gender ? (GENDER_LABEL[s.gender as keyof typeof GENDER_LABEL] ?? s.gender) : null;
  const phone = "guardianPhone" in f ? f.guardianPhone : null;

  const facts: HeroFact[] = [
    {
      icon: <GraduationCap />,
      label: "Class",
      value: enrollment ? `${enrollment.className} · ${enrollment.sectionName}` : "Not placed",
    },
    { icon: <Hash />, label: "Roll no.", value: enrollment?.rollNo ?? "-" },
    {
      icon: <Cake />,
      label: "Age",
      value: s.dateOfBirth ? `${ageOn(s.dateOfBirth, today)} yrs · ${formatDate(s.dateOfBirth)}` : null,
    },
    { icon: <CalendarDays />, label: "Admitted", value: s.admissionDate ? formatDate(s.admissionDate) : null },
    { icon: <User />, label: "Gender", value: gender ? `${gender}${s.bloodGroup ? ` · ${s.bloodGroup}` : ""}` : null },
    {
      icon: <Phone />,
      label: "Guardian phone",
      value: phone ? (
        <a href={`tel:${phone}`} className="hover:text-primary">
          {phone}
        </a>
      ) : null,
    },
  ];

  return (
    <ProfileHero
      name={s.fullName ?? "Student"}
      photoFileId={s.photoFileId}
      subtitle={<span className="font-mono text-xs">{s.studentCode} · Admission {s.admissionNo}</span>}
      badges={<StatusBadge status={view.archived ? "archived" : (s.status ?? "active")} />}
      facts={facts}
      photoControl={photoControl}
    />
  );
}
