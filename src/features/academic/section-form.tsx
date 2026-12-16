"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createSectionSchema, type CreateSectionInput } from "./schemas";
import { teacherOptionsQuery } from "./query-actions";
import type { ActionResult } from "@/lib/action-result";
import type { listSessions, classOptions } from "./queries";

const NONE = "none";

interface Props {
  existing?: { id: string; sessionId: string; classId: string; name: string; capacity: number | null; classTeacherId: string | null; room: string | null } | null;
  sessions: Awaited<ReturnType<typeof listSessions>>;
  classes: Awaited<ReturnType<typeof classOptions>>;
  /** Pre-selects the session and class and hides those two pickers (used inside a class page). */
  fixed?: { sessionId: string; classId: string; suggestedName?: string };
  onDone: () => void;
  action: (input: CreateSectionInput) => Promise<ActionResult<unknown>>;
}

export function SectionForm({ existing, sessions, classes, fixed, onDone, action }: Props) {
  const [pending, startTransition] = useTransition();
  const [teachers, setTeachers] = useState<{ id: string; name: string }[]>([]);
  const form = useForm<CreateSectionInput>({
    resolver: zodResolver(createSectionSchema),
    defaultValues: existing
      ? { sessionId: existing.sessionId, classId: existing.classId, name: existing.name, capacity: existing.capacity, classTeacherId: existing.classTeacherId ?? "", room: existing.room ?? "" }
      : { sessionId: fixed?.sessionId ?? "", classId: fixed?.classId ?? "", name: fixed?.suggestedName ?? "", capacity: null, classTeacherId: "", room: "" },
  });
  const errors = form.formState.errors;

  useEffect(() => {
    teacherOptionsQuery({}).then(setTeachers).catch(() => toast.error("Could not load teachers."));
  }, []);

  function submit(values: CreateSectionInput) {
    startTransition(async () => {
      const r = await action(values);
      if (r.ok) { toast.success(existing ? "Section updated" : "Section created"); onDone(); }
      else toast.error(r.message);
    });
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
      {!fixed && (
        <>
          <div className="space-y-1.5">
            <Label>Session</Label>
            <Select value={form.watch("sessionId") ?? ""} onValueChange={(v) => form.setValue("sessionId", v ?? "")}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Choose a session" /></SelectTrigger>
              <SelectContent>{sessions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
            {errors.sessionId && <p className="text-xs text-destructive">{errors.sessionId.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={form.watch("classId") ?? ""} onValueChange={(v) => form.setValue("classId", v ?? "")}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Choose a class" /></SelectTrigger>
              <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            {errors.classId && <p className="text-xs text-destructive">{errors.classId.message}</p>}
          </div>
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Section name</Label>
          <Input id="name" {...form.register("name")} placeholder="A" aria-invalid={!!errors.name} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="capacity">Capacity (optional)</Label>
          <Input id="capacity" type="number" placeholder="40" {...form.register("capacity", { setValueAs: (v) => v === "" || v == null ? null : Number(v) })} aria-invalid={!!errors.capacity} />
          {errors.capacity && <p className="text-xs text-destructive">{errors.capacity.message}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Class teacher (optional)</Label>
        <Select value={form.watch("classTeacherId") || NONE} onValueChange={(v) => form.setValue("classTeacherId", !v || v === NONE ? "" : v)}>
          <SelectTrigger className="w-full"><SelectValue placeholder="None" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>No class teacher</SelectItem>
            {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="room">Room (optional)</Label>
        <Input id="room" placeholder="Room 101" {...form.register("room")} />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {existing ? "Save changes" : "Create section"}
      </Button>
    </form>
  );
}
