"use client";

import Link from "next/link";
import { LogOut, User } from "lucide-react";
import { PersonPhoto } from "@/components/shared/person-photo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutAction } from "@/features/auth/sign-out";

export function ProfileMenu({
  name,
  username,
  roleLabel,
  photoFileId,
}: {
  name: string;
  username: string;
  roleLabel: string;
  photoFileId: string | null;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open profile menu"
        className="flex min-h-11 items-center gap-2 rounded-lg px-1.5 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-9"
      >
        <PersonPhoto name={name} fileId={photoFileId} className="size-8 ring-0" />
        <span className="hidden max-w-32 truncate text-left text-sm leading-tight font-medium lg:block">
          {name}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-0.5">
            <span className="block truncate text-sm font-medium text-foreground">{name}</span>
            <span className="block truncate">
              {username} · {roleLabel}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account" />}>
          <User aria-hidden /> My account
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={() => void signOutAction()}>
          <LogOut aria-hidden /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
