import { GraduationCap } from "lucide-react";

const STATS = [
  { k: "Results", v: "A+" },
  { k: "Fees", v: "Paid" },
  { k: "Notices", v: "3 new" },
];

/** Decorative "campus pass" shown beside the sign-in form. Purely visual, no real data. */
export function PassCard() {
  return (
    <div aria-hidden className="float-slow relative w-full max-w-sm select-none">
      <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-3xl border border-white/10 bg-white/5" />
      <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-white/20 via-white/10 to-white/5 p-5 shadow-2xl shadow-black/30 backdrop-blur-md">
        <span className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-fuchsia-300/20 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium tracking-widest text-white/70 uppercase">
            <GraduationCap className="size-4" />
            Campus pass
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-medium text-emerald-200 ring-1 ring-emerald-300/30">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-300" />
            Active
          </span>
        </div>

        <div className="relative mt-5 flex items-center gap-4">
          <svg viewBox="0 0 96 96" className="size-20 shrink-0 -rotate-90">
            <defs>
              <linearGradient id="pass-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a5b4fc" />
                <stop offset="100%" stopColor="#f0abfc" />
              </linearGradient>
            </defs>
            <circle cx="48" cy="48" r="42" fill="none" stroke="white" strokeOpacity="0.15" strokeWidth="6" />
            <circle
              cx="48"
              cy="48"
              r="42"
              fill="none"
              stroke="url(#pass-ring)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="264"
              strokeDashoffset="26"
              className="auth-ring"
            />
          </svg>
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-white/60">Attendance this term</p>
            <p className="tabular text-3xl font-semibold tracking-tight">90%</p>
            <p className="text-xs text-emerald-200/90">On track</p>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-3 gap-2">
          {STATS.map((s) => (
            <div key={s.k} className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/10">
              <p className="text-[10px] tracking-wide text-white/55 uppercase">{s.k}</p>
              <p className="text-sm font-semibold">{s.v}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
