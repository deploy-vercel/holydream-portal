import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  pending: boolean;
  done: boolean;
  label: string;
  pendingLabel: string;
  doneLabel: string;
};

/** Primary call-to-action for auth forms: gradient, shimmer on hover, and clear busy/success states. */
export function SubmitButton({ pending, done, label, pendingLabel, doneLabel }: Props) {
  return (
    <Button
      type="submit"
      disabled={pending || done}
      className="auth-shimmer group/cta relative h-12 w-full overflow-hidden rounded-xl bg-gradient-to-r from-primary via-primary to-indigo-600 text-base font-semibold shadow-lg shadow-primary/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/40 active:translate-y-0 disabled:opacity-90 dark:to-indigo-400"
    >
      {done ? (
        <>
          <CheckCircle2 className="animate-in zoom-in size-5 duration-300" />
          {doneLabel}
        </>
      ) : pending ? (
        <>
          <Loader2 className="size-5 animate-spin" />
          {pendingLabel}
        </>
      ) : (
        <>
          {label}
          <ArrowRight className="size-5 transition-transform duration-300 group-hover/cta:translate-x-1" />
        </>
      )}
    </Button>
  );
}
