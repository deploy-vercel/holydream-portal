"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { GenerateDuesForm } from "./generate-dues-form";

export function GenerateDuesDialog({ sessionId, sessionName, classes, defaultMonth }: { sessionId: string; sessionName: string; classes: { id: string; name: string }[]; defaultMonth: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><CalendarPlus className="size-4" aria-hidden /> Generate monthly fees</Button>
      <FormDialog open={open} onOpenChange={setOpen} title="Generate monthly fees" description={sessionName} icon={<CalendarPlus aria-hidden />} tone="from-amber-500 to-orange-600">
        <GenerateDuesForm key={String(open)} sessionId={sessionId} classes={classes} defaultMonth={defaultMonth} onDone={() => setOpen(false)} />
      </FormDialog>
    </>
  );
}
