"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createEventAction, updateEventAction } from "./actions2";
import { EVENT_TYPES, type CreateEventInput } from "./schemas";
import type { listSessions } from "@/features/academic/queries";

const TYPE_LABEL: Record<string, string> = { holiday: "Holiday", exam: "Exam", event: "Event", closure: "Closure", meeting: "Meeting" };

export function EventForm({ sessions, existing, defaultSessionId = "", onDone }: { sessions: Awaited<ReturnType<typeof listSessions>>; existing?: { id: string; sessionId: string; title: string; eventType: string; startDate: string; endDate: string; description: string | null; isSchoolClosed: boolean } | null; defaultSessionId?: string; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<CreateEventInput>(existing ? { sessionId: existing.sessionId, title: existing.title, eventType: existing.eventType as typeof EVENT_TYPES[number], startDate: existing.startDate, endDate: existing.endDate, description: existing.description ?? "", isSchoolClosed: existing.isSchoolClosed } : { sessionId: defaultSessionId, title: "", eventType: "holiday", startDate: "", endDate: "", description: "", isSchoolClosed: false });

  function submit() {
    setErrors({});
    startTransition(async () => {
      const r = existing ? await updateEventAction({ ...form, id: existing.id }) : await createEventAction(form);
      if (r.ok) { toast.success(existing ? "Event updated" : "Event created"); onDone(); return; }
      const next: Record<string, string> = {};
      for (const [field, messages] of Object.entries(r.fieldErrors ?? {})) if (messages[0]) next[field] = messages[0];
      setErrors(next);
      toast.error(r.message);
    });
  }

  return (
    <div className="space-y-3">
      <FormField id="event-session" label="Session" required error={errors.sessionId}>
        <Select value={form.sessionId} onValueChange={(v) => setForm((f) => ({ ...f, sessionId: v ?? "" }))}>
          <SelectTrigger id="event-session" className="w-full"><SelectValue placeholder="Choose a session" /></SelectTrigger>
          <SelectContent>{sessions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}{s.isCurrent ? " (current)" : ""}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <FormField id="event-title" label="Title" required error={errors.title}>
        <Input id="event-title" value={form.title} maxLength={200} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </FormField>
      <FormField id="event-type" label="Type" required error={errors.eventType}>
        <Select value={form.eventType} onValueChange={(v) => setForm((f) => ({ ...f, eventType: (v ?? "holiday") as typeof EVENT_TYPES[number] }))}>
          <SelectTrigger id="event-type" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>{EVENT_TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABEL[t]}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="event-start" label="Starts" required error={errors.startDate}>
          <Input id="event-start" type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate && f.endDate >= e.target.value ? f.endDate : e.target.value }))} />
        </FormField>
        <FormField id="event-end" label="Ends" required error={errors.endDate}>
          <Input id="event-end" type="date" min={form.startDate || undefined} value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} />
        </FormField>
      </div>
      <FormField id="event-desc" label="Description (optional)" error={errors.description}>
        <Textarea id="event-desc" value={form.description} maxLength={1000} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} />
      </FormField>
      <div className="flex items-center gap-2">
        <Switch id="event-closed" checked={form.isSchoolClosed} onCheckedChange={(v) => setForm((f) => ({ ...f, isSchoolClosed: v }))} />
        <Label htmlFor="event-closed">School is closed on these days</Label>
      </div>
      <Button onClick={submit} disabled={pending || !form.sessionId || !form.title.trim() || !form.startDate || !form.endDate} className="w-full">{pending && <Loader2 className="size-4 animate-spin" />} {existing ? "Save changes" : "Create event"}</Button>
    </div>
  );
}
