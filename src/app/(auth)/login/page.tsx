import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/features/auth/login-form";
import { getCurrentUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Sign in" };

/** Signed-in users go straight to their dashboard. Runs at request time. */
async function RedirectIfSignedIn() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/dashboard");
  return null;
}

function FormSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-xl" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="auth-glass relative overflow-hidden rounded-3xl p-6 sm:p-9">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500"
      />
      <header className="mb-7 space-y-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-lg shadow-primary/30">
          <KeyRound className="size-5" aria-hidden />
        </span>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">Welcome back</p>
          <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Use the username given to you by the school office.
          </p>
        </div>
      </header>

      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>

      <p className="mt-6 rounded-xl bg-muted/60 px-4 py-3 text-center text-xs text-muted-foreground">
        Forgot your password? Ask the school office to reset it.
      </p>
    </div>
  );
}
