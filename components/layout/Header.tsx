"use client";

import { Menu, LogOut, User2 } from "lucide-react";
import { signOut } from "next-auth/react";

import { Avatar } from "@/components/ui/avatar";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Header({
  title,
  breadcrumb,
  userName,
  onOpenNav,
}: {
  title: string;
  breadcrumb: string[];
  userName: string;
  onOpenNav: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b bg-[color:color-mix(in_srgb,var(--background)_92%,white_8%)]/95 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 md:px-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" className="md:hidden" onClick={onOpenNav}>
            <Menu className="h-4 w-4" />
          </Button>
          <div>
            <Breadcrumb items={breadcrumb} />
            <h2 className="bg-gradient-to-r from-[var(--foreground)] to-[var(--foreground)]/70 bg-clip-text text-xl font-semibold text-transparent">
              {title}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Dropdown
            trigger={
              <div className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 transition hover:border-[var(--primary)]/40 hover:shadow-sm">
                <Avatar name={userName} />
                <span className="hidden text-sm font-medium md:inline">{userName}</span>
              </div>
            }
          >
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
            >
              <User2 className="h-4 w-4" />
              Perfil
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </Dropdown>
        </div>
      </div>
    </header>
  );
}
