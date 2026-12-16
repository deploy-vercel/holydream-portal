"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PersonPhoto } from "@/components/shared/person-photo";
import { Button } from "@/components/ui/button";
import { buildFormData } from "@/lib/form-data";
import { PHOTO_MAX_BYTES } from "@/features/students/schemas";
import { uploadOwnPhotoAction } from "./actions";

/**
 * The picture on "My account" with a change button. After a successful upload the
 * server has already refreshed the whole app tree, so the sidebar, the top menu and
 * every list that shows this person pick up the new picture; router.refresh() makes
 * this page itself show it straight away.
 */
export function OwnPhoto({ name, fileId, canChange }: { name: string; fileId: string | null; canChange: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > PHOTO_MAX_BYTES) {
      setError("The photo is too large (4 MB at most).");
      return;
    }
    startTransition(async () => {
      const result = await uploadOwnPhotoAction(buildFormData({}, file));
      if (input.current) input.current.value = "";
      if (!result.ok) {
        setError(result.fieldErrors?.file?.[0] ?? result.message);
        return;
      }
      toast.success("Photo updated everywhere");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-4">
      <PersonPhoto name={name} fileId={fileId} large />
      {canChange ? (
        <div className="space-y-1">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="own-photo" aria-label="Choose a photo" onChange={(e) => pick(e.target.files?.[0])} />
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => input.current?.click()}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Camera aria-hidden />}
            {fileId ? "Change photo" : "Add photo"}
          </Button>
          <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 4 MB.</p>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      ) : (
        <p className="max-w-xs text-xs text-muted-foreground">Your photo is kept by the school office. Ask them if it needs changing.</p>
      )}
    </div>
  );
}
