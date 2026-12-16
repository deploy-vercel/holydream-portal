import Link from "next/link";
import { cn } from "@/lib/utils";

export interface TabLinkItem {
  key: string;
  label: string;
  href: string;
  icon?: React.ReactNode;
  count?: number | null;
}

/**
 * Tabs whose state lives in the URL, so a view can be shared, bookmarked and
 * survives a refresh. Server-rendered: no client JavaScript needed.
 */
export function TabLinks({ items, active, label }: { items: TabLinkItem[]; active: string; label: string }) {
  return (
    <nav aria-label={label} className="no-print -mx-1 mb-5 overflow-x-auto px-1 pb-1">
      <ul className="inline-flex w-max gap-1 rounded-xl bg-muted p-1">
        {items.map((item) => {
          const on = item.key === active;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-all [&_svg]:size-4",
                  on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.icon}
                {item.label}
                {item.count != null && <span className="tabular rounded-full bg-muted px-1.5 text-[11px]">{item.count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
