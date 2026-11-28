"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { contact, nav, site } from "@/data/site";

const iconRing =
  "flex h-10 w-10 items-center justify-center rounded-full border border-white/80 text-white transition hover:bg-white hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const socials = [
  {
    label: "Instagram",
    href: site.social.instagram,
    external: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        aria-hidden
      >
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "YouTube",
    href: site.social.youtube,
    external: true,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="currentColor"
        aria-hidden
      >
        <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2 28 28 0 0 0 2 12a28 28 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.8ZM10 15.1V8.9l5.2 3.1L10 15.1Z" />
      </svg>
    ),
  },
  {
    label: "Email",
    href: `mailto:${contact.emails[0]}`,
    external: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="currentColor"
        aria-hidden
      >
        <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v.4l-9 5.6-9-5.6v-.4Zm0 2.8V17.5A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5V9.3l-8.5 5.3a1 1 0 0 1-1 0L3 9.3Z" />
      </svg>
    ),
  },
] as const;

function SocialIcons() {
  return (
    <>
      {socials.map((s) => (
        <a
          key={s.label}
          href={s.href}
          aria-label={s.label}
          {...(s.external ? { target: "_blank", rel: "noreferrer" } : {})}
          className={iconRing}
        >
          {s.icon}
        </a>
      ))}
    </>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      if (hero) {
        // Stay transparent while the hero is still on screen
        setScrolled(hero.getBoundingClientRect().bottom <= 8);
      } else {
        setScrolled(window.scrollY > 24);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Close the mobile menu when the route changes (state adjusted during render).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
        scrolled || open
          ? "bg-[color-mix(in_oklab,var(--bg)_88%,transparent)] backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-4 md:px-8">
        <Link href="/" className="relative z-10 block w-[120px] md:w-[136px]">
          <Image
            src="/images/logo-white.png"
            alt={site.name}
            width={2857}
            height={834}
            className="h-auto w-full"
            priority
          />
        </Link>

        <nav className="hidden items-center gap-8 md:flex lg:gap-14">
          {nav.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`text-[15px] font-light italic tracking-[0.02em] transition-colors ${
                  active ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <SocialIcons />
          <Link
            href="/send-your-sound"
            className="ml-2 inline-flex items-center rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200"
          >
            Send Demo
          </Link>
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-label="Menu"
          onClick={() => setOpen((v) => !v)}
          className="relative z-10 flex h-11 w-11 items-center justify-center rounded-sm border border-white/60 bg-black/55 backdrop-blur-sm transition-colors active:bg-white/15 md:hidden"
        >
          <span className="sr-only">Menu</span>
          <span aria-hidden className="flex w-5 flex-col gap-[5px]">
            <span
              className={`h-0.5 w-full rounded-full bg-white transition ${open ? "translate-y-[7px] rotate-45" : ""}`}
            />
            <span
              className={`h-0.5 w-full rounded-full bg-white transition ${open ? "opacity-0" : ""}`}
            />
            <span
              className={`h-0.5 w-full rounded-full bg-white transition ${open ? "-translate-y-[7px] -rotate-45" : ""}`}
            />
          </span>
        </button>
      </div>

      {open ? (
        <div className="border-t border-line bg-bg px-5 py-8 md:hidden">
          <nav className="flex flex-col gap-3">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="py-1 text-xl font-medium tracking-tight text-white/90"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-4 flex items-center gap-3">
              <SocialIcons />
            </div>
            <Link
              href="/send-your-sound"
              className="inline-flex w-fit items-center rounded-md bg-white px-5 py-3 text-sm font-medium text-black"
            >
              Send Demo
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
