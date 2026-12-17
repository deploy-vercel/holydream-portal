import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangePasswordForm } from "@/features/auth/change-password-form";
import { getCurrentUser } from "@/lib/current-user";
import { MIN_LENGTH } from "@/lib/password-policy";

export const metadata: Metadata = { title: "Change password" };

async function ChangePasswordContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const minLength = user.role === "student" ? MIN_LENGTH.student : MIN_LENGTH.staff;
  return (
    <>
      <p className="text-sm text-balance text-muted-foreground">
        {user.mustChangePassword
          ? "Choose a new password before you continue."
          : "Choose a new password. Other devices will be signed out."}
      </p>
      <div className="mt-6">
        <ChangePasswordForm minLength={minLength} />
      </div>
    </>
  );
}

export default function ChangePasswordPage() {
  return (
    <div className="auth-glass relative overflow-hidden rounded-3xl p-6 sm:p-9">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500"
      />
      <header className="mb-2 space-y-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-lg shadow-primary/30">
          <ShieldCheck className="size-5" aria-hidden />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight">Change password</h1>
      </header>
      <Suspense
        fallback={
          <div className="mt-6 space-y-5" aria-hidden>
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        }
      >
        <ChangePasswordContent />
      </Suspense>
    </div>
  );
}
