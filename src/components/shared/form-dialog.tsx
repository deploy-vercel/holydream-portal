"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Standard create/edit popup: a coloured header with an icon tile, a scrollable
 * body and generous spacing. Use it for every form that opens in a dialog.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  icon,
  tone = "from-primary to-primary/70",
  size = "md",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  /** Tailwind gradient stops for the header, e.g. "from-sky-500 to-blue-600". */
  tone?: string;
  size?: "md" | "lg";
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "max-h-[90svh] gap-0 overflow-hidden p-0 sm:max-w-md",
          size === "lg" && "sm:max-w-lg",
        )}
      >
        <div className={cn("relative overflow-hidden bg-gradient-to-br px-5 py-4 text-white", tone)}>
          <span aria-hidden className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-white/15 blur-xl" />
          <DialogClose
            render={<Button variant="ghost" size="icon-sm" className="absolute top-3 right-3 z-10 text-white hover:bg-white/20 hover:text-white" />}
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogClose>
          <div className="relative flex items-center gap-3 pr-8">
            {icon && (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm [&_svg]:size-5">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <DialogTitle className="truncate text-base font-semibold text-white">{title}</DialogTitle>
              {description && <DialogDescription className="mt-0.5 text-xs text-white/80">{description}</DialogDescription>}
            </div>
          </div>
        </div>
        <div className="max-h-[calc(90svh-5.5rem)] overflow-y-auto p-5">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
