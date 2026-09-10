"use client";

import Link from "next/link";
import { X, Zap } from "lucide-react";
import { usePathname } from "next/navigation";

import { NavBadge, navItems } from "@/components/layout/Sidebar";
import { cn } from "@/lib/utils";

export function MobileNav({
  open,
  onClose,
  role,
  badges = {},
}: {
  open: boolean;
  onClose: () => void;
  role: string;
  badges?: Record<string, number>;
}) {
  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden
      />
      {/* Drawer */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white/96 shadow-2xl backdrop-blur-2xl transition-transform duration-300 md:hidden dark:bg-slate-950/96",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/60 px-4 py-4 dark:border-white/8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[18px] bg-teal-600/12 dark:bg-teal-400/12">
              <Zap className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">orçamento</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-white/45">painel interno</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-white/50 dark:hover:bg-white/8 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-4 py-4">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400 dark:text-white/30">Menu</p>
          <div className="space-y-1.5">
            {navItems
              .filter((item) => !item.roles || item.roles.includes(role))
              .map((item) => (
                <MobileLink key={item.href} href={item.href} label={item.label} badge={badges[item.href]} icon={<item.icon className="h-4.5 w-4.5" />} onClose={onClose} />
              ))}
          </div>
        </nav>
      </div>
    </>
  );
}

function MobileLink({
  href,
  label,
  badge,
  icon,
  onClose,
}: {
  href: string;
  label: string;
  badge?: number;
  icon: React.ReactNode;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-[22px] px-3.5 py-3 text-sm font-medium transition-all",
        active
          ? "bg-teal-600/10 text-slate-950 shadow-[0_14px_28px_-24px_rgba(15,118,110,0.35)] dark:bg-teal-400/10 dark:text-white"
          : "text-slate-500 hover:bg-slate-100/70 hover:text-slate-900 dark:text-white/52 dark:hover:bg-white/6 dark:hover:text-white",
      )}
      onClick={onClose}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl",
          active ? "bg-teal-600/12 dark:bg-teal-400/12" : "bg-transparent",
        )}
      >
        <span className={active ? "text-teal-700 dark:text-teal-300" : "text-slate-400"}>{icon}</span>
      </div>
      <span className="flex-1">{label}</span>
      {badge ? <NavBadge value={badge} /> : null}
      {active ? <div className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-300" /> : null}
    </Link>
  );
}
