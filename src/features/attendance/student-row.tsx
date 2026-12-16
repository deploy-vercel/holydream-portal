"use client";

import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PersonPhoto } from "@/components/shared/person-photo";
import { StatusSegmented, type StatusKey } from "./attendance-ui";

/** One student: roll, avatar, one-tap status and an optional remark. */
export function StudentRow({
  name,
  code,
  photoFileId,
  rollNo,
  status,
  options,
  remark,
  remarkOpen,
  changed,
  disabled,
  onStatus,
  onRemark,
  onToggleRemark,
}: {
  name: string;
  code: string;
  photoFileId: string | null;
  rollNo: number | null;
  status: StatusKey;
  options: readonly StatusKey[];
  remark: string;
  remarkOpen: boolean;
  changed: boolean;
  disabled: boolean;
  onStatus: (next: StatusKey) => void;
  onRemark: (next: string) => void;
  onToggleRemark: () => void;
}) {
  return (
    <li className={cn("rounded-2xl border bg-card p-3 transition-colors", changed && "border-warning/50 bg-warning/5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="tabular w-7 shrink-0 text-center text-sm font-medium text-muted-foreground">{rollNo ?? "–"}</span>
          <PersonPhoto name={name} fileId={photoFileId} />
          <div className="min-w-0">
            <p className="truncate font-medium">{name}</p>
            <p className="text-xs text-muted-foreground">{code}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusSegmented label={`Status for ${name}`} value={status} options={options} disabled={disabled} onChange={onStatus} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remark for ${name}`}
            aria-expanded={remarkOpen}
            onClick={onToggleRemark}
          >
            <MessageSquarePlus className={cn(remark && "text-primary")} />
          </Button>
        </div>
      </div>
      {remarkOpen && (
        <Input
          className="mt-2 h-9"
          aria-label={`Remark text for ${name}`}
          placeholder="Remark (optional), e.g. fever, family function"
          maxLength={200}
          value={remark}
          onChange={(e) => onRemark(e.target.value)}
        />
      )}
    </li>
  );
}
