import { BookOpenCheck, CalendarCheck, GraduationCap, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { PassCard } from "@/features/auth/pass-card";

const FEATURES = [
  { icon: CalendarCheck, title: "Attendance", text: "Daily marking in a few taps" },
  { icon: BookOpenCheck, title: "Exams & results", text: "Marks, grades and report cards" },
  { icon: Wallet, title: "Fees", text: "Collections and dues at a glance" },
  { icon: ShieldCheck, title: "Secure access", text: "Role-based permissions for everyone" },
];

const ROLES = ["Admin", "Teacher", "Student"];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative grid min-h-svh overflow-hidden lg:grid-cols-[1.05fr_1fr]">
      <aside className="hero-surface relative hidden flex-col justify-between gap-8 overflow-hidden p-10 lg:flex xl:p-14">
        <span aria-hidden className="auth-grid absolute inset-0" />
        <span
          aria-hidden
          className="auth-aurora absolute -top-32 -right-24 size-[28rem] rounded-full bg-fuchsia-400/25 blur-3xl"
        />
        <span
          aria-hidden
          className="auth-aurora absolute -bottom-40 -left-24 size-[30rem] rounded-full bg-sky-400/20 blur-3xl [animation-delay:-8s]"
        />

        <div className="auth-rise relative flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <GraduationCap className="size-6" aria-hidden />
          </span>
          <span className="text-lg font-semibold tracking-tight">School Management System</span>
        </div>

        <div className="relative space-y-8">
          <div className="auth-rise space-y-4 [animation-delay:120ms]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80 ring-1 ring-white/20 backdrop-blur">
              <Sparkles className="size-3.5" aria-hidden />
              One portal for the whole school
            </span>
            <h2 className="max-w-xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-5xl">
              Everything your school needs,{" "}
              <span className="bg-gradient-to-r from-sky-200 via-indigo-200 to-fuchsia-200 bg-clip-text text-transparent">
                in one place.
              </span>
            </h2>
            <p className="max-w-md text-white/70">
              Students, attendance, exams, fees and notices, organised for admins, teachers and students.
            </p>
            <ul className="flex flex-wrap gap-2 pt-1" aria-label="Who can sign in">
              {ROLES.map((r) => (
                <li key={r} className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/80">
                  {r}
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-rise [animation-delay:240ms]">
            <PassCard />
          </div>

          <ul className="grid max-w-xl gap-3 sm:grid-cols-2">
            {FEATURES.map((f, i) => (
              <li
                key={f.title}
                style={{ animationDelay: `${360 + i * 90}ms` }}
                className="auth-rise group flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/15"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <f.icon className="size-4" aria-hidden />
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-medium">{f.title}</span>
                  <span className="block text-xs text-white/65">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-white/55">
          <ShieldCheck className="size-3.5" aria-hidden />
          Secure sign-in. Your data stays private.
        </p>
      </aside>

      <section className="relative flex items-center justify-center overflow-hidden bg-muted/30 p-4 sm:p-8">
        <span
          aria-hidden
          className="auth-aurora pointer-events-none absolute -top-40 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
        />
        <span
          aria-hidden
          className="auth-aurora pointer-events-none absolute -right-32 -bottom-40 size-[26rem] rounded-full bg-fuchsia-400/10 blur-3xl [animation-delay:-6s]"
        />
        <div className="auth-rise relative w-full max-w-md space-y-6">
          <div className="flex flex-col items-center gap-2 text-center lg:hidden">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-white/20">
              <GraduationCap className="size-7" aria-hidden />
            </div>
            <p className="text-xl font-semibold tracking-tight">School Management System</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
