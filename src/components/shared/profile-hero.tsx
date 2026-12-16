import { PersonPhoto } from "@/components/shared/person-photo";
import { cn } from "@/lib/utils";

export interface HeroFact {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}

/**
 * Banner at the top of a person's profile: photo, name, key badges and the
 * handful of facts people look for first. Server component, no client JS.
 */
export function ProfileHero({
  name,
  photoFileId,
  subtitle,
  badges,
  facts,
  photoControl,
  className,
}: {
  name: string;
  photoFileId: string | null | undefined;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  facts?: HeroFact[];
  /** e.g. the "Change photo" button, shown under the photo. */
  photoControl?: React.ReactNode;
  className?: string;
}) {
  const shown = (facts ?? []).filter((f) => f.value !== null && f.value !== undefined && f.value !== "");
  return (
    <section className={cn("panel-shadow mb-5 overflow-hidden rounded-2xl border bg-card animate-in fade-in duration-500", className)}>
      <div aria-hidden className="hero-surface h-20 sm:h-24" />
      <div className="px-4 pb-5 sm:px-6">
        <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
          <div className="flex shrink-0 flex-col items-start gap-2">
            <PersonPhoto name={name} fileId={photoFileId} large className="size-24 ring-4 ring-card sm:size-28" />
            {photoControl}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5 sm:pb-1">
            <h2 className="text-balance text-xl font-semibold tracking-tight sm:text-2xl">{name}</h2>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            {badges && <div className="flex flex-wrap items-center gap-2 pt-0.5">{badges}</div>}
          </div>
        </div>
        {shown.length > 0 && (
          <dl className="mt-5 grid gap-x-6 gap-y-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((f) => (
              <div key={f.label} className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary [&_svg]:size-4">{f.icon}</span>
                <div className="min-w-0">
                  <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">{f.label}</dt>
                  <dd className="truncate text-sm font-medium">{f.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
