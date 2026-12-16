"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Keyboard, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveMarksAction } from "./actions2";
import { cellText } from "./marks-entry";
import { MarksSheet, type SheetRow } from "./marks-sheet";
import { MarksStats } from "./marks-stats";
import { plural } from "./exam-meta";
import { useMarksDraft } from "./use-marks-draft";
import type { GradeBand } from "./grading";

export interface EntryRow extends SheetRow {
  /** Status and value as stored, used to rebuild the saved text. */
  status: string;
  marks: string | null;
}

/** Entry for one subject. Mounted once per subject (keyed), so each keeps its own draft. */
export function SubjectEntry({ examClassId, examSubjectId, fullMarks, bands, rows, isOpen, showSection }: { examClassId: string; examSubjectId: string; fullMarks: number; bands: GradeBand[]; rows: EntryRow[]; isOpen: boolean; showSection: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // What this browser just saved, shown until the refreshed server data arrives. It only applies to
  // the exact `rows` it was made for, so newer server data is never hidden behind it.
  const [justSaved, setJustSaved] = useState<{ base: EntryRow[]; text: Record<string, string> } | null>(null);

  const sheetRows: SheetRow[] = useMemo(() => {
    const overlay = justSaved && justSaved.base === rows ? justSaved.text : {};
    return rows.map((r) => ({ ...r, saved: overlay[r.enrollmentId] ?? cellText(r.status, r.marks) }));
  }, [rows, justSaved]);
  const draft = useMarksDraft({ storageKey: `marks-draft:${examClassId}:${examSubjectId}`, students: sheetRows, fullMarks, bands });
  const canEdit = isOpen && sheetRows.some((r) => r.editable && !r.locked);

  // Warn before leaving the page with typed but unsaved marks.
  useEffect(() => {
    if (!draft.hasChanges) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft.hasChanges]);

  function save() {
    if (!draft.hasChanges || pending) return;
    if (draft.invalidCount > 0) { toast.error(`Fix ${plural(draft.invalidCount, "mark")} highlighted in red before saving.`); return; }
    const ids = new Set(draft.changedIds);
    const records = sheetRows.filter((r) => ids.has(r.enrollmentId)).map((r) => {
      const c = draft.cells.get(r.enrollmentId)!;
      return { enrollmentId: r.enrollmentId, markStatus: c.status, marksObtained: c.marks ?? undefined };
    });
    startTransition(async () => {
      const res = await saveMarksAction({ examSubjectId, records });
      if (!res.ok) { toast.error(res.message); return; }
      setJustSaved((prev) => ({
        base: rows,
        text: { ...(prev && prev.base === rows ? prev.text : {}), ...Object.fromEntries(sheetRows.filter((r) => ids.has(r.enrollmentId)).map((r) => [r.enrollmentId, draft.textOf(r)])) },
      }));
      draft.clearSaved([...ids]);
      toast.success(`Saved ${plural(res.data.count, "mark")}`);
      if (res.data.locked > 0) toast.warning(`${plural(res.data.locked, "locked mark")} were left unchanged.`);
      router.refresh();
    });
  }

  // Ctrl+S / Cmd+S saves without reaching for the mouse.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const blanks = sheetRows.filter((r) => r.editable && !r.locked && draft.textOf(r).trim() === "").length;

  return (
    <div className="space-y-4">
      <MarksStats stats={draft.stats} fullMarks={fullMarks} />

      {canEdit && (
        <p className="no-print flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <Keyboard className="size-3.5" aria-hidden />
          <span>Type marks, press <kbd className="rounded border bg-muted px-1">Enter</kbd> for the next student.</span>
          <span><kbd className="rounded border bg-muted px-1">A</kbd> absent</span>
          <span><kbd className="rounded border bg-muted px-1">E</kbd> exempt</span>
          <span>Paste a column from Excel to fill many rows.</span>
        </p>
      )}

      <MarksSheet
        rows={sheetRows}
        cells={draft.cells}
        textOf={draft.textOf}
        fullMarks={fullMarks}
        bands={bands}
        disabled={!isOpen}
        showSection={showSection}
        onType={(row, text) => draft.setText(row, text)}
        onPaste={(start, text) => {
          const n = draft.paste(sheetRows, start, text);
          toast.message(`Pasted ${plural(n, "value")}. Review, then save.`);
        }}
      />

      {canEdit && (
        <div className="no-print sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-2xl border bg-background/85 p-3 shadow-lg shadow-primary/5 backdrop-blur-md">
          <p className="mr-auto text-sm" aria-live="polite">
            {draft.hasChanges ? <><span className="font-semibold">{plural(draft.changedIds.length, "change")}</span> not saved yet</> : <span className="text-muted-foreground">All changes saved</span>}
          </p>
          {blanks > 0 && (
            <Button variant="ghost" size="sm" onClick={() => draft.fillBlank(sheetRows, "A")}><Ban aria-hidden /> Mark {blanks} blank as absent</Button>
          )}
          <Button variant="outline" size="sm" disabled={!draft.hasChanges || pending} onClick={draft.discard}><RotateCcw aria-hidden /> Discard</Button>
          <Button size="sm" disabled={!draft.hasChanges || pending} onClick={save}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />} Save{draft.hasChanges ? ` ${draft.changedIds.length}` : ""}
          </Button>
        </div>
      )}
    </div>
  );
}
