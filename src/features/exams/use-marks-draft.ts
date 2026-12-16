"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseDraft, readRaw, subscribe, writeDraft, type Typed } from "./draft-store";
import { columnStats, parseMarkCell, splitPaste, type ColumnStats, type ParsedCell } from "./marks-entry";
import type { GradeBand } from "./grading";

export interface DraftStudent {
  enrollmentId: string;
  /** Saved text for this subject, e.g. "85", "A", "E" or "". */
  saved: string;
  editable: boolean;
}

/**
 * The unsaved state of one subject column.
 * Only cells that differ from what is saved count as changes, so "Save" sends
 * just those rows. Drafts survive a refresh or an accidental navigation.
 */
export function useMarksDraft({ storageKey, students, fullMarks, bands }: { storageKey: string; students: DraftStudent[]; fullMarks: number; bands: GradeBand[] }) {
  // The server has no draft, so the hydration render matches it and the real draft appears right after.
  const raw = useSyncExternalStore(subscribe, () => readRaw(storageKey), () => "");
  const typed = useMemo(() => parseDraft(raw), [raw]);

  const update = useCallback((change: (current: Typed) => Typed) => writeDraft(storageKey, change(parseDraft(readRaw(storageKey)))), [storageKey]);

  const textOf = useCallback((s: DraftStudent) => typed[s.enrollmentId] ?? s.saved, [typed]);

  const cells = useMemo(() => {
    const map = new Map<string, ParsedCell>();
    for (const s of students) map.set(s.enrollmentId, parseMarkCell(textOf(s), fullMarks));
    return map;
  }, [students, textOf, fullMarks]);

  const setText = useCallback((student: DraftStudent, text: string) => {
    update((current) => {
      const next = { ...current };
      // Typing back what is already saved removes the change.
      if (text.trim() === student.saved.trim()) delete next[student.enrollmentId];
      else next[student.enrollmentId] = text;
      return next;
    });
  }, [update]);

  /** Fills consecutive editable students from `startIndex` with the pasted lines. Returns how many were filled. */
  const paste = useCallback((rows: DraftStudent[], startIndex: number, text: string) => {
    const targets = splitPaste(text)
      .map((line, i) => ({ line, student: rows[startIndex + i] }))
      .filter((t) => t.student && t.student.editable);
    update((current) => {
      const next = { ...current };
      for (const { line, student } of targets) {
        if (line.trim() === student.saved.trim()) delete next[student.enrollmentId];
        else next[student.enrollmentId] = line;
      }
      return next;
    });
    return targets.length;
  }, [update]);

  /** Sets every editable blank cell to the same value, such as marking all blanks absent. */
  const fillBlank = useCallback((rows: DraftStudent[], value: string) => {
    update((current) => {
      const next = { ...current };
      for (const s of rows) {
        if (!s.editable) continue;
        if ((current[s.enrollmentId] ?? s.saved).trim() === "") next[s.enrollmentId] = value;
      }
      return next;
    });
  }, [update]);

  const discard = useCallback(() => update(() => ({})), [update]);

  /** After a successful save the typed text becomes the saved text, so drop it. */
  const clearSaved = useCallback((ids: string[]) => update((current) => {
    const next = { ...current };
    for (const id of ids) delete next[id];
    return next;
  }), [update]);

  // A typed value that equals what is saved (for example after a restored draft) is not a change.
  const changedIds = useMemo(
    () => students.filter((s) => s.editable && typed[s.enrollmentId] !== undefined && typed[s.enrollmentId].trim() !== s.saved.trim()).map((s) => s.enrollmentId),
    [students, typed],
  );
  const invalidCount = useMemo(() => changedIds.filter((id) => cells.get(id)?.error).length, [changedIds, cells]);

  const stats: ColumnStats = useMemo(() => columnStats(students.map((s) => cells.get(s.enrollmentId) as ParsedCell), fullMarks, bands), [students, cells, fullMarks, bands]);

  return { textOf, cells, setText, paste, fillBlank, discard, clearSaved, changedIds, invalidCount, stats, hasChanges: changedIds.length > 0 };
}
