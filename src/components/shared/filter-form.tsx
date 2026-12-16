import Link from "next/link";
import { Button } from "@/components/ui/button";

export interface FilterField {
  name: string;
  label: string;
  type: "select" | "date" | "month";
  options?: { value: string; label: string }[];
  /** Label of the empty option of a select, e.g. "All classes". Omit for a select that must always have a value. */
  allLabel?: string;
}

const control =
  "h-9 min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors hover:border-ring/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

/**
 * Filters as a plain GET form: the choices land in the URL and need no client
 * JavaScript. `hidden` carries values that must survive a submit (such as the tab).
 */
export function FilterForm({
  fields,
  values,
  hidden = {},
  clearHref,
}: {
  fields: FilterField[];
  values: Record<string, string>;
  hidden?: Record<string, string>;
  clearHref?: string;
}) {
  const active = fields.some((f) => values[f.name]);
  return (
    <form method="get" className="no-print panel-shadow mb-4 flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-end">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
          {f.label}
          {f.type === "select" ? (
            <select name={f.name} defaultValue={values[f.name] ?? ""} className={control}>
              {f.allLabel !== undefined && <option value="">{f.allLabel}</option>}
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : (
            <input type={f.type} name={f.name} defaultValue={values[f.name] ?? ""} className={control} />
          )}
        </label>
      ))}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" className="h-9">
          Apply
        </Button>
        {active && clearHref && (
          <Link href={clearHref} className="inline-flex h-9 items-center px-2 text-sm text-muted-foreground hover:text-foreground">
            Clear
          </Link>
        )}
      </div>
    </form>
  );
}
