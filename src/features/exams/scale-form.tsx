"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { createGradingScaleAction } from "./actions";
import { BandRows, BandSummary } from "./band-rows";
import { BandStrip } from "./band-strip";
import { SCALE_PRESETS, validateBands, type BandInput } from "./grading-bands";

const isNumber = (v: string) => v.trim() !== "" && !Number.isNaN(Number(v));

/** Create a grading scale. Start from a preset, edit the bands, and see problems and the result as you type. */
export function ScaleForm({ hasDefault, onDone }: { hasDefault: boolean; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(!hasDefault);
  const [maxGradePoint, setMaxGradePoint] = useState(SCALE_PRESETS[0].maxGradePoint);
  const [bands, setBands] = useState<BandInput[]>(SCALE_PRESETS[0].bands.map((b) => ({ ...b })));
  const [nameError, setNameError] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  const issues = useMemo(() => validateBands(bands), [bands]);
  const patch = (i: number, p: Partial<BandInput>) => setBands((all) => all.map((b, idx) => (idx === i ? { ...b, ...p } : b)));

  function applyPreset(key: string) {
    const preset = SCALE_PRESETS.find((p) => p.key === key);
    if (!preset) return;
    setBands(preset.bands.map((b) => ({ ...b })));
    setMaxGradePoint(preset.maxGradePoint);
  }

  function submit() {
    setShowErrors(true);
    if (!name.trim()) { setNameError("Enter a name"); return; }
    setNameError("");
    if (issues.length > 0) { toast.error("Fix the highlighted grade bands first."); return; }
    startTransition(async () => {
      const r = await createGradingScaleAction({
        name, description: description.trim() || undefined, isDefault, maxGradePoint,
        grades: bands.map((b, i) => ({ ...b, sortOrder: i })),
      });
      if (!r.ok) {
        if (r.fieldErrors?.name) setNameError(r.fieldErrors.name[0]);
        toast.error(r.fieldErrors?.grades?.[0] ?? r.message);
        return;
      }
      toast.success("Grading scale created");
      onDone();
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="text-sm font-medium">Start from</p>
        <div className="flex flex-wrap gap-2">
          {SCALE_PRESETS.map((p) => (
            <button key={p.key} type="button" onClick={() => applyPreset(p.key)} className="rounded-xl border px-3 py-1.5 text-left text-xs transition-colors hover:border-primary/50 hover:bg-primary/5">
              <span className="block text-sm font-medium">{p.label}</span>
              <span className="text-muted-foreground">{p.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <FormField id="gs-name" label="Name" required error={nameError}>
          <Input id="gs-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="e.g. Secondary GPA 5.0" />
        </FormField>
        <FormField id="gs-max" label="Top GPA" required>
          <Input id="gs-max" inputMode="decimal" className="tabular" value={maxGradePoint} onChange={(e) => setMaxGradePoint(e.target.value)} />
        </FormField>
      </div>
      <FormField id="gs-desc" label="Description (optional)">
        <Input id="gs-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
      </FormField>
      <label className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
        <span><span className="block font-medium">Use as the default scale</span><span className="block text-xs text-muted-foreground">Chosen first when adding classes to an exam.</span></span>
        <Switch checked={isDefault} onCheckedChange={setIsDefault} />
      </label>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Grade bands</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setBands((b) => [...b, { gradeLabel: "", minPercent: "", maxPercent: "", gradePoint: "", isFail: false }])}><Plus aria-hidden /> Add band</Button>
        </div>
        <BandStrip bands={bands.filter((b) => isNumber(b.minPercent) && isNumber(b.maxPercent)).map((b) => ({ ...b, gradePoint: b.gradePoint || null }))} />
        <BandRows bands={bands} issues={issues} showErrors={showErrors} onChange={patch} onRemove={(i) => setBands((all) => all.filter((_, idx) => idx !== i))} />
        <BandSummary issues={issues} />
      </div>

      <Button onClick={submit} disabled={pending} className="h-9 w-full">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Create scale
      </Button>
    </div>
  );
}
