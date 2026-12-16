"use client";

import { useRef } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { gradePreview, type ParsedCell } from "./marks-entry";
import type { GradeBand } from "./grading";

export interface SheetRow {
  enrollmentId: string;
  rollNo: number | null;
  fullName: string;
  sectionName: string;
  saved: string;
  editable: boolean;
  locked: boolean;
}

/**
 * One text box per student. Enter or the down arrow moves to the next student,
 * the up arrow goes back, and pasting a column from a spreadsheet fills the rows
 * below. Typing never needs the mouse.
 */
export function MarksSheet({ rows, cells, textOf, fullMarks, bands, disabled, showSection, onType, onPaste }: {
  rows: SheetRow[];
  cells: Map<string, ParsedCell>;
  textOf: (row: SheetRow) => string;
  fullMarks: number;
  bands: GradeBand[];
  disabled: boolean;
  showSection: boolean;
  onType: (row: SheetRow, text: string) => void;
  onPaste: (startIndex: number, text: string) => void;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function focusFrom(index: number, step: 1 | -1) {
    for (let i = index + step; i >= 0 && i < rows.length; i += step) {
      const el = inputs.current[i];
      if (el && !el.disabled) { el.focus(); el.select(); return; }
    }
  }

  return (
    <div className="panel-shadow overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
          <tr>
            <th className="w-14 px-3 py-2 font-medium">Roll</th>
            <th className="px-3 py-2 font-medium">Student</th>
            <th className="w-36 px-3 py-2 font-medium">Marks / {fullMarks}</th>
            <th className="w-20 px-3 py-2 font-medium">Grade</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const cell = cells.get(row.enrollmentId) as ParsedCell;
            const text = textOf(row);
            const changed = text.trim() !== row.saved.trim();
            const grade = gradePreview(cell, fullMarks, bands);
            const readOnly = !row.editable || disabled || row.locked;
            return (
              <tr key={row.enrollmentId} className={cn("border-t transition-colors", changed && "bg-primary/5", cell.error && "bg-destructive/5")}>
                <td className="tabular px-3 py-1.5 text-muted-foreground">{row.rollNo ?? "-"}</td>
                <td className="px-3 py-1.5">
                  <span className="font-medium">{row.fullName}</span>
                  {showSection && <span className="ml-1.5 text-xs text-muted-foreground">({row.sectionName})</span>}
                </td>
                <td className="px-3 py-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={(el) => { inputs.current[i] = el; }}
                      value={text}
                      disabled={readOnly}
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Marks for ${row.fullName}`}
                      aria-invalid={cell.error ? true : undefined}
                      aria-describedby={cell.error ? `err-${row.enrollmentId}` : undefined}
                      placeholder="-"
                      className={cn(
                        "tabular h-8 w-24 rounded-lg border border-input bg-background px-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted/50 disabled:opacity-70 dark:bg-input/30",
                        cell.error && "border-destructive focus-visible:ring-destructive/30",
                        (cell.status === "absent" || cell.status === "exempt") && !cell.error && "font-semibold uppercase",
                      )}
                      onChange={(e) => onType(row, e.target.value)}
                      onFocus={(e) => e.currentTarget.select()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); focusFrom(i, 1); }
                        else if (e.key === "ArrowUp") { e.preventDefault(); focusFrom(i, -1); }
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData("text");
                        // A single value pastes normally; several lines fill the rows below.
                        if (/[\r\n]/.test(pasted.trim())) { e.preventDefault(); onPaste(i, pasted); }
                      }}
                    />
                    {row.locked && <Lock className="size-3.5 text-muted-foreground" aria-label="Locked" />}
                  </div>
                  {cell.error && <p id={`err-${row.enrollmentId}`} role="alert" className="mt-0.5 text-[11px] text-destructive">{cell.error}</p>}
                </td>
                <td className="px-3 py-1.5">
                  {grade ? (
                    <span className={cn("inline-flex min-w-8 items-center justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold", grade.isFail ? "bg-destructive/10 text-destructive" : "bg-success/15 text-success")}>{grade.label}</span>
                  ) : cell.status === "absent" ? (
                    <span className="text-xs font-medium text-warning-foreground dark:text-warning">Absent</span>
                  ) : cell.status === "exempt" ? (
                    <span className="text-xs text-muted-foreground">Exempt</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">-</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
