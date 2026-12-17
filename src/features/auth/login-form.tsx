"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Eye, EyeOff, LockKeyhole, TriangleAlert, UserRound } from "lucide-react";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { loginAction } from "./actions";
import { FIELD_ERROR, FIELD_ICON, FIELD_INPUT, FIELD_LABEL } from "./field-styles";
import { SubmitButton } from "./submit-button";

const formSchema = z.object({
  username: z.string().trim().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
  sharedComputer: z.boolean(),
});
type FormValues = z.infer<typeof formSchema>;

export function LoginForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [show, setShow] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { username: "", password: "", sharedComputer: false },
  });

  const busy = pending || redirecting;

  const onSubmit = (values: FormValues) => {
    setError(null);
    startTransition(async () => {
      const result = await loginAction(values);
      if (!result.ok) {
        setError(result.message);
        setErrorCount((n) => n + 1);
        return;
      }
      setRedirecting(true);
      router.replace(result.data.mustChangePassword ? "/change-password" : "/dashboard");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div key={errorCount} className={cn("space-y-5", errorCount > 0 && "auth-shake")}>
        {error && (
          <Alert variant="destructive" role="alert" className="animate-in fade-in slide-in-from-top-2 duration-300">
            <CircleAlert aria-hidden />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-1.5">
          <div className="relative">
            <Input
              id="username"
              placeholder=" "
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              readOnly={busy}
              aria-invalid={!!errors.username}
              className={FIELD_INPUT}
              {...register("username")}
            />
            <UserRound aria-hidden className={FIELD_ICON} />
            <Label htmlFor="username" className={FIELD_LABEL}>
              Username
            </Label>
          </div>
          {errors.username && (
            <p className={FIELD_ERROR}>
              <CircleAlert className="size-3.5" aria-hidden />
              {errors.username.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="relative">
            <Input
              id="password"
              placeholder=" "
              type={show ? "text" : "password"}
              autoComplete="current-password"
              readOnly={busy}
              aria-invalid={!!errors.password}
              className={cn(FIELD_INPUT, "pr-12")}
              onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
              {...register("password", { onBlur: () => setCapsLock(false) })}
            />
            <LockKeyhole aria-hidden className={FIELD_ICON} />
            <Label htmlFor="password" className={FIELD_LABEL}>
              Password
            </Label>
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-all duration-200 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-90"
              aria-label={show ? "Hide password" : "Show password"}
              aria-pressed={show}
            >
              {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
            </button>
          </div>
          {capsLock && (
            <p
              role="status"
              className="animate-in fade-in slide-in-from-top-1 flex items-center gap-1.5 pl-1 text-sm text-warning duration-200"
            >
              <TriangleAlert className="size-3.5" aria-hidden />
              Caps Lock is on
            </p>
          )}
          {errors.password && (
            <p className={FIELD_ERROR}>
              <CircleAlert className="size-3.5" aria-hidden />
              {errors.password.message}
            </p>
          )}
        </div>
      </div>

      <Controller
        control={control}
        name="sharedComputer"
        render={({ field }) => (
          <label
            htmlFor="shared"
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border border-dashed p-3 transition-all duration-200 hover:border-primary/40 hover:bg-primary/5",
              field.value ? "border-primary/50 bg-primary/5" : "border-border",
            )}
          >
            <Checkbox
              id="shared"
              className="mt-0.5"
              disabled={busy}
              checked={field.value}
              onCheckedChange={(v) => field.onChange(v === true)}
            />
            <span className="space-y-0.5 text-sm leading-snug">
              <span className="block font-medium">This is a shared computer</span>
              <span className="block text-xs text-muted-foreground">Sign out automatically after 8 hours</span>
            </span>
          </label>
        )}
      />

      <SubmitButton
        pending={pending}
        done={redirecting}
        label="Sign in"
        pendingLabel="Signing in"
        doneLabel="Signed in, redirecting"
      />
    </form>
  );
}

