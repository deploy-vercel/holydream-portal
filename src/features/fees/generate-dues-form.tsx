"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateDuesAction } from "./actions";

const ALL = "all";

/** Bill a month: creates one fee item per student per fee head that applies to their class. */
export function GenerateDuesForm({
  sessionId,
  classes,
  defaultMonth,
  onDone,
}: {
  sessionId: string;
  classes: { id: string; name: string }[];
  /** YYYY-MM of the current month. */
  defaultMonth: string;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [classId, setClassId] = useState(ALL);
  const [month, setMonth] = useState(defaultMonth);

  function submit() {
    setErrors({});
    startTransition(async () => {
      const r = await generateDuesAction({
        sessionId,
        classId: classId === ALL ? undefined : classId,
        periodMonth: `${month}-01`,
      });
      if (r.ok) {
        toast.success(r.data.count === 0 ? "Nothing new to bill: every fee item already exists for that month." : `Created ${r.data.count} fee items.`);
        onDone();
        return;
      }
      const next: Record<string, string> = {};
      for (const [field, messages] of Object.entries(r.fieldErrors ?? {})) if (messages[0]) next[field] = messages[0];
      setErrors(next);
      toast.error(r.message);
    });
  }

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-info/10 p-3 text-xs text-info">
        Creates a fee item for every active student, using the amounts in the fee structures. Items that already exist are skipped, so running this twice is safe.
      </p>
      <FormField id="dues-month" label="Month to bill" required error={errors.periodMonth}>
        <Input id="dues-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </FormField>
      <FormField id="dues-class" label="Class" error={errors.classId}>
        <Select value={classId} onValueChange={(v) => setClassId(v ?? ALL)}>
          <SelectTrigger id="dues-class" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All classes</SelectItem>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FormField>
      {errors.sessionId && <p role="alert" className="text-sm text-destructive">{errors.sessionId}</p>}
      <Button type="button" className="w-full" onClick={submit} disabled={pending || !month}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Generate fee items
      </Button>
    </div>
  );
}
