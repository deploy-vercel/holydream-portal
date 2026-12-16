import { Suspense } from "react";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { AppShell } from "@/components/shell/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { filterNavigation } from "@/config/navigation";
import { catchUpApprovedLeave } from "@/features/leave/catch-up";
import { effectivePermissions } from "@/lib/authorize";
import { getCurrentUser } from "@/lib/current-user";
import { todayIn } from "@/lib/dates";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/home";
import { getCurrentSession, getSchoolName } from "@/lib/school";
import { getTimezone } from "@/lib/settings";

/**
 * Frame for every signed-in page. The check lives here (close to the data) and
 * again in each page and in secureAction, never only in the proxy or the UI.
 * The menu is filtered by the user's effective permissions on the server.
 */
async function Shell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  const [permissions, schoolName, session] = await Promise.all([
    effectivePermissions(user),
    getSchoolName(),
    getCurrentSession(),
  ]);
  const sections = filterNavigation(user.role, (key) => permissions.has(key));

  // Approved leave must show as leave in attendance on every school day it covers. Approval fills in
  // the days up to today; this fills in each later day once it arrives. It runs after the response
  // is sent, so it never slows a page down, and it never throws.
  after(async () => {
    await catchUpApprovedLeave(todayIn(await getTimezone()));
  });

  return (
    <AppShell
      schoolName={schoolName}
      homeHref={ROLE_HOME[user.role]}
      sections={sections}
      user={{ name: user.name, username: user.username, roleLabel: ROLE_LABEL[user.role], photoFileId: user.photoFileId }}
      sessionName={session?.name ?? null}
    >
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="mb-4 h-8 w-48" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
