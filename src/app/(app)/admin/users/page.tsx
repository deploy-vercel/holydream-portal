import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GraduationCap, KeyRound, Presentation, ShieldCheck, UserX, Users } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { CreateAdminDialog } from "@/features/users/create-admin-dialog";
import { listUsers, userCounts, USER_FILTERS } from "@/features/users/queries";
import { PersonPhoto } from "@/components/shared/person-photo";
import { formatDateTime } from "@/lib/dates";
import { requirePermission } from "@/lib/guards";
import { ROLE_LABEL } from "@/lib/home";
import { parseListParams, type RawSearchParams } from "@/lib/list-params";
import type { RoleKey } from "@/lib/permissions";
import { getTimezone } from "@/lib/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Users" };

type Row = Awaited<ReturnType<typeof listUsers>>["rows"][number];

const ROLE_CHIP: Record<string, string> = {
  admin: "bg-primary/10 text-primary",
  teacher: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  student: "bg-info/15 text-info",
};

const statusLabel = (v: string) => v[0].toUpperCase() + v.slice(1);

function columnsFor(timezone: string): Column<Row>[] {
  return [
    {
      key: "name",
      header: "User",
      mobile: "primary",
      cell: (u) => (
        <Link href={`/admin/users/${u.id}`} className="group/user flex items-center gap-3">
          <PersonPhoto name={u.name} fileId={u.photoFileId} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-medium text-primary group-hover/user:underline">{u.name}</span>
            <span className="block truncate font-mono text-xs text-muted-foreground">{u.username}</span>
          </span>
        </Link>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (u) => (
        <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium", ROLE_CHIP[u.role] ?? "bg-muted text-muted-foreground")}>
          {ROLE_LABEL[u.role as RoleKey] ?? u.role}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (u) => (
        <span className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={u.status} />
          {u.mustChangePassword && u.status === "active" && (
            <span title="Has not yet set their own password" className="inline-flex h-6 items-center gap-1 rounded-full bg-warning/25 px-2 text-[11px] font-medium text-warning-foreground dark:text-warning">
              <KeyRound className="size-3" aria-hidden /> Password pending
            </span>
          )}
        </span>
      ),
    },
    { key: "email", header: "Email", cell: (u) => <span className="text-muted-foreground">{u.email ?? "-"}</span> },
    {
      key: "last",
      header: "Last sign-in",
      cell: (u) => (u.lastLoginAt ? <span className="text-muted-foreground">{formatDateTime(u.lastLoginAt, timezone)}</span> : <span className="text-muted-foreground/70 italic">Never signed in</span>),
    },
  ];
}

/**
 * The permission check comes first and the header, button and filters are
 * rendered only after it, so a user without access is never sent any of this page.
 */
async function Content({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  await requirePermission("users.manage");
  const raw = await searchParams;
  const params = parseListParams(raw, USER_FILTERS);
  const [{ rows, total }, counts, timezone] = await Promise.all([listUsers(params), userCounts(), getTimezone()]);
  return (
    <>
      <PageHeader
        title="Users"
        description="Everyone who can sign in. Student and teacher logins are created with their records."
        breadcrumbs={[{ label: "Administration" }, { label: "Users" }]}
        actions={<CreateAdminDialog />}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="All accounts" value={counts.total} hint={`${counts.active} active`} icon={<Users />} />
        <StatCard label="Administrators" value={counts.byRole.admin ?? 0} hint="Full access" icon={<ShieldCheck />} tone="info" />
        <StatCard label="Teachers" value={counts.byRole.teacher ?? 0} hint="Staff logins" icon={<Presentation />} tone="success" />
        <StatCard label="Students" value={counts.byRole.student ?? 0} hint="Student logins" icon={<GraduationCap />} tone="warning" />
        <StatCard
          label="Needs attention"
          value={counts.suspended + counts.mustChangePassword}
          hint={`${counts.suspended} suspended · ${counts.mustChangePassword} password pending`}
          icon={<UserX />}
          tone={counts.suspended > 0 ? "danger" : "default"}
        />
      </div>
      <Suspense fallback={null}>
        <ListToolbar
          placeholder="Search name, username or email"
          filters={[
            { key: "role", label: "Role", options: USER_FILTERS.role.map((v) => ({ value: v, label: ROLE_LABEL[v] })) },
            { key: "status", label: "Status", options: USER_FILTERS.status.map((v) => ({ value: v, label: statusLabel(v) })) },
          ]}
        />
      </Suspense>
      <DataTable
        columns={columnsFor(timezone)}
        rows={rows}
        rowKey={(u) => u.id}
        emptyTitle="No users match"
        emptyDescription="Try a different search or clear the filters."
      />
      <Pagination basePath="/admin/users" searchParams={raw} page={params.page} size={params.size} total={total} />
    </>
  );
}

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}