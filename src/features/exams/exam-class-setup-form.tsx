"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { setupExamClassesAction } from "./actions";
import { plural } from "./exam-meta";
import type { listGradingScales } from "./queries";
import type { classOptions } from "@/features/academic/queries";

/** Adds several classes to an exam in one go. Classes already in the exam are shown but not selectable. */
export function ExamClassSetupForm({ classes, scales, examinationId, existingClassIds = [], onDone }: { classes: Awaited<ReturnType<typeof classOptions>>; scales: Awaited<ReturnType<typeof listGradingScales>>; examinationId: string; existingClassIds?: string[]; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const taken = new Set(existingClassIds);
  const available = classes.filter((c) => !taken.has(c.id));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [scaleId, setScaleId] = useState(scales.find((s) => s.isDefault)?.id ?? scales[0]?.id ?? "");
  const [passPercent, setPassPercent] = useState("");
  const [approval, setApproval] = useState(false);
  const [error, setError] = useState("");

  const allPicked = available.length > 0 && picked.size === available.length;
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  function submit() {
    if (picked.size === 0) { setError("Choose at least one class"); return; }
    if (!scaleId) { setError("Choose a grading scale. Create one first if the list is empty."); return; }
    if (passPercent.trim() && (!/^\d{1,3}(\.\d{1,2})?$/.test(passPercent.trim()) || Number(passPercent) > 100)) { setError("Overall pass percent must be a number up to 100"); return; }
    setError("");
    startTransition(async () => {
      const r = await setupExamClassesAction({ examinationId, classIds: [...picked], gradingScaleId: scaleId, overallPassPercent: passPercent.trim() || undefined, requireApproval: approval });
      if (!r.ok) { setError(r.message); toast.error(r.message); return; }
      toast.success(`${plural(r.data.added, "class", "classes")} added`);
      if (r.data.withoutSubjects > 0) toast.warning(`${plural(r.data.withoutSubjects, "class", "classes")} have no subjects set up for this session yet. Add subjects before opening marks entry.`);
      onDone();
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Classes <span className="font-normal text-muted-foreground">({picked.size} selected)</span></p>
          {available.length > 1 && (
            <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setPicked(allPicked ? new Set() : new Set(available.map((c) => c.id)))}>
              {allPicked ? "Clear all" : "Select all"}
            </button>
          )}
        </div>
        <div className="grid max-h-56 gap-1.5 overflow-y-auto rounded-xl border p-2 sm:grid-cols-2">
          {classes.map((c) => {
            const isTaken = taken.has(c.id);
            return (
              <label key={c.id} className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm", isTaken ? "opacity-50" : "cursor-pointer hover:bg-muted/60")}>
                <Checkbox checked={isTaken || picked.has(c.id)} disabled={isTaken} onCheckedChange={() => toggle(c.id)} />
                <span className="truncate">{c.name}</span>
                {isTaken && <span className="ml-auto text-[11px] text-muted-foreground">Added</span>}
              </label>
            );
          })}
          {classes.length === 0 && <p className="p-2 text-sm text-muted-foreground">No active classes. Create classes first.</p>}
        </div>
      </div>
      <FormField id="ec-scale" label="Grading scale" required>
        <Select value={scaleId} onValueChange={(v) => setScaleId(v ?? "")}>
          <SelectTrigger id="ec-scale" className="w-full"><SelectValue placeholder="Choose a scale" /></SelectTrigger>
          <SelectContent>{scales.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}{s.isDefault ? " (default)" : ""}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <FormField id="ec-pass" label="Overall pass percent (optional)" hint="A student below this total percentage fails even if every subject passes. Blank uses 33%.">
        <Input id="ec-pass" inputMode="decimal" className="tabular w-32" value={passPercent} onChange={(e) => setPassPercent(e.target.value)} placeholder="33" />
      </FormField>
      <label className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
        <span><span className="block font-medium">Require approval of marks</span><span className="block text-xs text-muted-foreground">Marks must be approved before results are calculated.</span></span>
        <Switch checked={approval} onCheckedChange={setApproval} />
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button onClick={submit} disabled={pending || available.length === 0} className="h-9 w-full">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Add {picked.size > 0 ? plural(picked.size, "class", "classes") : "classes"}
      </Button>
    </div>
  );
}
