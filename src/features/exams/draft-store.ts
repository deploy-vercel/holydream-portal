/**
 * A tiny external store for unsaved marks, read with useSyncExternalStore.
 * Memory is the source of truth for this tab; sessionStorage keeps drafts
 * across a refresh. If storage is blocked, memory still works.
 */

export type Typed = Record<string, string>;

const memory = new Map<string, string>();
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The stored draft as raw text ("" when there is none). Stable between calls, as the store contract needs. */
export function readRaw(key: string): string {
  const cached = memory.get(key);
  if (cached !== undefined) return cached;
  let value = "";
  try { value = sessionStorage.getItem(key) ?? ""; } catch { /* storage unavailable */ }
  memory.set(key, value);
  return value;
}

export function parseDraft(raw: string): Typed {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" ? (value as Typed) : {};
  } catch {
    return {};
  }
}

export function writeDraft(key: string, typed: Typed) {
  const raw = Object.keys(typed).length > 0 ? JSON.stringify(typed) : "";
  memory.set(key, raw);
  try {
    if (raw) sessionStorage.setItem(key, raw);
    else sessionStorage.removeItem(key);
  } catch { /* storage may be full or blocked */ }
  listeners.forEach((l) => l());
}
