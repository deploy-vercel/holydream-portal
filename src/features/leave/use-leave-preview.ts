"use client";

import { useEffect, useRef, useState } from "react";
import { previewLeaveQuery, type LeavePreview } from "./query-actions";

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Live feedback while the form is filled in. Debounced, and a newer answer always
 * wins over a slower older one, so quick edits never show a stale count.
 */
export function useLeavePreview(active: boolean, fromDate: string, toDate: string) {
  const [preview, setPreview] = useState<LeavePreview | null>(null);
  const [checking, setChecking] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    if (!active || !ISO_DATE.test(fromDate) || !ISO_DATE.test(toDate) || toDate < fromDate) return;
    const id = ++request.current;
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const next = await previewLeaveQuery({ fromDate, toDate });
        if (id === request.current) setPreview(next);
      } catch {
        if (id === request.current) setPreview(null);
      } finally {
        if (id === request.current) setChecking(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [active, fromDate, toDate]);

  return { preview, checking, clear: () => setPreview(null) };
}
