import { CalendarCheck, History, Hourglass, List } from "lucide-react";
import { TabLinks, type TabLinkItem } from "@/components/shared/tab-links";
import type { RawSearchParams } from "@/lib/list-params";
import type { LeaveView } from "./types";

const TABS: { key: LeaveView; label: string; icon: React.ReactNode }[] = [
  { key: "pending", label: "Waiting", icon: <Hourglass /> },
  { key: "active", label: "Current & upcoming", icon: <CalendarCheck /> },
  { key: "history", label: "History", icon: <History /> },
  { key: "all", label: "All", icon: <List /> },
];

/** Tabs whose state lives in the URL (shareable, survives refresh). Other filters are kept when switching tab. */
export function LeaveTabs({ basePath, active, counts, raw }: { basePath: string; active: LeaveView; counts: Record<LeaveView, number>; raw: RawSearchParams }) {
  const keep = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value && !["view", "page"].includes(k)) keep.set(k, value);
  }
  const href = (view: LeaveView) => {
    const next = new URLSearchParams(keep);
    next.set("view", view);
    return `${basePath}?${next.toString()}`;
  };
  const items: TabLinkItem[] = TABS.map((t) => ({ key: t.key, label: t.label, icon: t.icon, href: href(t.key), count: counts[t.key] }));
  return <TabLinks items={items} active={active} label="Leave requests" />;
}
