"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createClassSchema, type CreateClassInput } from "./schemas";
import type { ActionResult } from "@/lib/action-result";

const NONE = "none";

interface Props {
  existing?: { id: string; name: string; code: string; levelOrder: number; promotesToClassId: string | null; isActive: boolean } | null;
  /** Other classes a student can be promoted into. */
  classes: { id: string; name: string }[];
  /** Sort order suggested for a brand-new class. */
  nextLevelOrder?: number;
  onDone: () => void;
  action: (input: CreateClassInput) => Promise<ActionResult<unknown>>;
}

export function ClassForm({ existing, classes, nextLevelOrder = 1, onDone, action }: Props) {
  const [pending, startTransition] = useTransition();
  const form = useForm<CreateClassInput>({
    resolver: zodResolver(createClassSchema),
    defaultValues: existing ? { name: existing.name, code: existing.code, levelOrder: existing.levelOrder, promotesToClassId: existing.promotesToClassId ?? "", isActive: existing.isActive } : { name: "", code: "", levelOrder: nextLevelOrder, promotesToClassId: "", isActive: true },
  });
  const errors = form.formState.errors;
  const promotes = form.watch("promotesToClassId") || NONE;

  function submit(values: CreateClassInput) {
    startTransition(async () => {
      const r = await action(values);
      if (r.ok) { toast.success(existing ? "Class updated" : "Class created"); onDone(); }
      else toast.error(r.message);
    });
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...form.register("name")} placeholder="Class 1" aria-invalid={!!errors.name} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="code">Short code</Label>
          <Input id="code" {...form.register("code")} placeholder="C1" aria-invalid={!!errors.code} />
          {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="levelOrder">Sort order</Label>
        <Input id="levelOrder" type="number" {...form.register("levelOrder", { valueAsNumber: true })} aria-invalid={!!errors.levelOrder} />
        <p className="text-xs text-muted-foreground">Lower numbers come first. Each class needs its own number.</p>
        {errors.levelOrder && <p className="text-xs text-destructive">{errors.levelOrder.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Promotes to</Label>
        <Select value={promotes} onValueChange={(v) => form.setValue("promotesToClassId", !v || v === NONE ? "" : v)}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Choose the next class" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Final class (no promotion)</SelectItem>
            {classes.filter((c) => c.id !== existing?.id).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Used by the year-end rollover.</p>
      </div>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">
        <Switch id="isActive" checked={form.watch("isActive")} onCheckedChange={(v) => form.setValue("isActive", v)} />
        <Label htmlFor="isActive">Active class</Label>
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {existing ? "Save changes" : "Create class"}
      </Button>
    </form>
  );
}
