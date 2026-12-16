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
import { toLocalInput } from "@/lib/dates";
import { createNoticeAction, updateNoticeAction } from "./actions";
import { NoticeTargets, type TargetDraft } from "./notice-targets";
import { NOTICE_TYPE_META } from "./notice-meta";
import { NOTICE_TYPES } from "./schemas";
import type { NoticeView, SectionChoice } from "./types";

const typeOf = (v: string | null): (typeof NOTICE_TYPES)[number] => (NOTICE_TYPES as readonly string[]).includes(v ?? "") ? (v as (typeof NOTICE_TYPES)[number]) : "general";

/** Create a notice, or edit an existing one (its status is changed from the board, not here). */
export function NoticeForm({
  existing,
  classes,
  sections,
  timezone,
  onDone,
}: {
  existing: NoticeView | null;
  classes: { id: string; name: string }[];
  sections: SectionChoice[];
  timezone: string;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    body: existing?.body ?? "",
    noticeType: typeOf(existing?.noticeType ?? null),
    isPinned: existing?.isPinned ?? false,
    publishAt: toLocalInput(existing?.publishAt, timezone),
    expiresAt: toLocalInput(existing?.expiresAt, timezone),
  });
  const [targets, setTargets] = useState<TargetDraft[]>(
    existing && existing.targets.length > 0
      ? existing.targets.map((t) => ({ audience: t.audience === "teacher" ? "teacher" : "student", classId: t.classId ?? "", sectionId: t.sectionId ?? "" }))
      : [{ audience: "student", classId: "", sectionId: "" }],
  );

  function submit() {
    setErrors({});
    startTransition(async () => {
      const input = {
        ...form,
        publishAt: form.publishAt || undefined,
        expiresAt: form.expiresAt || undefined,
        targets: targets.map((t) => ({ audience: t.audience, classId: t.classId || undefined, sectionId: t.audience === "student" ? t.sectionId || undefined : undefined })),
      };
      const r = existing ? await updateNoticeAction({ ...input, id: existing.id }) : await createNoticeAction(input);
      if (r.ok) {
        toast.success(existing ? "Notice updated" : "Notice saved as a draft");
        onDone();
        return;
      }
      const next: Record<string, string> = {};
      for (const [field, messages] of Object.entries(r.fieldErrors ?? {})) if (messages[0]) next[field.split(".")[0]] = messages[0];
      setErrors(next);
      toast.error(r.message);
    });
  }

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="space-y-4">
      <FormField id="notice-title" label="Title" required error={errors.title}>
        <Input id="notice-title" value={form.title} maxLength={200} onChange={(e) => set("title", e.target.value)} />
      </FormField>

      <FormField id="notice-type" label="Type" required error={errors.noticeType}>
        <Select value={form.noticeType} onValueChange={(v) => set("noticeType", typeOf(v))}>
          <SelectTrigger id="notice-type" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>{NOTICE_TYPES.map((t) => <SelectItem key={t} value={t}>{NOTICE_TYPE_META[t].label}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>

      <FormField id="notice-body" label="Message" required error={errors.body}>
        <Textarea id="notice-body" value={form.body} rows={5} maxLength={5000} onChange={(e) => set("body", e.target.value)} />
      </FormField>

      <div className="space-y-1.5">
        <Label>Who should see it</Label>
        <NoticeTargets value={targets} onChange={setTargets} classes={classes} sections={sections} />
        {errors.targets && <p role="alert" className="text-sm text-destructive">{errors.targets}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="notice-publish" label="Show from (optional)" error={errors.publishAt} hint="Leave empty to show as soon as it is published.">
          <Input id="notice-publish" type="datetime-local" value={form.publishAt} onChange={(e) => set("publishAt", e.target.value)} />
        </FormField>
        <FormField id="notice-expires" label="Hide after (optional)" error={errors.expiresAt}>
          <Input id="notice-expires" type="datetime-local" value={form.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} />
        </FormField>
      </div>

      <div className="flex items-center gap-2">
        <Switch id="notice-pinned" checked={form.isPinned} onCheckedChange={(v) => set("isPinned", v)} />
        <Label htmlFor="notice-pinned">Pin to the top</Label>
      </div>

      <Button type="button" className="w-full" onClick={submit} disabled={pending || !form.title.trim() || !form.body.trim()}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {existing ? "Save changes" : "Save as draft"}
      </Button>
    </div>
  );
}
