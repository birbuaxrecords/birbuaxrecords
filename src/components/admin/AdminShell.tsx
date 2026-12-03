"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccountIcon,
  CloseIcon,
  DemoIcon,
  MenuIcon,
  MessageIcon,
  OverviewIcon,
  UsersIcon,
} from "@/components/admin/icons";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { focusRing } from "@/components/admin/ui";
import type { AdminRole } from "@/lib/admin-types";

export type ShellUser = { name: string; email: string; role: AdminRole };
export type ShellCounts = {
  demoNew: number;
  contactNew: number;
  truncated: boolean;
} | null;

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
  badge?: number;
  ownerOnly?: boolean;
};

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

function Mark() {
  return (
    <span className="flex items-center gap-3">
      <Image
        src="/brand/birbaux-logo-mark.svg"
        alt=""
        width={30}
        height={30}
        className="h-[30px] w-[30px]"
      />
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight">Birbaux</span>
        <span className="block text-xs text-ink-muted">Admin</span>
      </span>
    </span>
  );
}

export function AdminShell({
  user,
  counts,
  children,
}: {
  user: ShellUser;
  counts: ShellCounts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) menuButton.current?.focus();
  }, []);

  // Close the drawer when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== "Tab" || !drawer.current) return;
      const items = Array.from(
        drawer.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && active === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && active === lastEl) {
        e.preventDefault();
        firstEl.focus();
      } else if (!drawer.current.contains(active)) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: <OverviewIcon />, exact: true },
    {
      href: "/admin/demos",
      label: "Demos",
      icon: <DemoIcon />,
      badge: counts?.demoNew,
    },
    {
      href: "/admin/messages",
      label: "Messages",
      icon: <MessageIcon />,
      badge: counts?.contactNew,
    },
    { href: "/admin/users", label: "Users", icon: <UsersIcon />, ownerOnly: true },
    { href: "/admin/account", label: "Account", icon: <AccountIcon /> },
  ];

  return (
    <div className="min-h-screen md:grid md:grid-cols-[17rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/12 bg-bg/95 px-4 py-2 backdrop-blur md:hidden">
        <Link href="/admin" className={`rounded-md ${focusRing}`}>
          <Mark />
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpen(true)}
          className={`inline-flex h-11 items-center gap-2 rounded-md border border-white/25 px-3.5 text-sm font-medium ${focusRing}`}
        >
          <MenuIcon />
          Menu
        </button>
      </header>

      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => close(true)}
          className="fixed inset-0 z-40 bg-black/70 md:hidden"
        />
      ) : null}

      <aside
        id="admin-sidebar"
        ref={drawer}
        aria-label="Admin"
        className={`fixed inset-y-0 left-0 z-50 flex w-[17rem] max-w-[85vw] flex-col border-r border-white/12 bg-bg px-4 pb-4 pt-5 transition-[transform,visibility] duration-200 motion-reduce:transition-none md:sticky md:top-0 md:h-screen md:max-w-none md:translate-x-0 md:visible ${
          open ? "translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between px-1">
          <Link href="/admin" className={`rounded-md ${focusRing}`}>
            <Mark />
          </Link>
          <button
            ref={closeButton}
            type="button"
            onClick={() => close(true)}
            aria-label="Close menu"
            className={`inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/25 md:hidden ${focusRing}`}
          >
            <CloseIcon />
          </button>
        </div>

        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto">
          <ul className="space-y-1">
            {items
              .filter((i) => !i.ownerOnly || user.role === "owner")
              .map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                const badge = item.badge ?? 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition ${focusRing} ${
                        active
                          ? "bg-white/10 font-semibold text-ink before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-white"
                          : "text-ink-muted hover:bg-white/[0.05] hover:text-ink"
                      }`}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {badge > 0 ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-black">
                          {badge}
                          {counts?.truncated ? "+" : ""}
                          <span className="sr-only"> new</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </nav>

        <div className="mt-4 border-t border-white/12 pt-4">
          <p className="truncate px-1 text-sm font-semibold" title={user.email}>
            {user.name}
          </p>
          <p className="mb-3 px-1 text-xs capitalize text-ink-muted">
            {user.role}
          </p>
          <SignOutButton />
        </div>
      </aside>

      <main id="admin-main" className="min-w-0">
        <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-8 sm:px-8 md:pt-12">
          {children}
        </div>
      </main>
    </div>
  );
}
