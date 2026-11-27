"use client";

import Image from "next/image";
import Link from "next/link";
import { site, sisterCompany } from "@/data/site";

const footerNav = [
  { href: "/who-we-are", label: "Who We Are" },
  { href: "/playlists", label: "Our Playlist" },
  { href: "/contact", label: "Contact" },
] as const;

/**
 * Footer lockup matched to the design frame:
 * logo ≈ 14% of viewport, bar ≈ 87% wide, 12px radius, slim height.
 */
export function SiteFooter() {
  return (
    <footer className="relative z-10 bg-black">
      <div className="relative mx-auto flex w-full flex-col items-center px-[6.25%] pb-12 pt-14 md:pb-14 md:pt-16 lg:pt-[74px]">
        <Link
          href="/"
          className="mb-12 block w-[42vw] max-w-[286px] md:mb-[74px] md:w-[14vw]"
        >
          <Image
            src="/images/logo-white.png"
            alt={site.name}
            width={2857}
            height={834}
            className="h-auto w-full"
            priority
          />
        </Link>

        <a
          href={sisterCompany.href}
          target="_blank"
          rel="noreferrer"
          className="mb-10 flex flex-wrap items-center justify-center gap-4 text-[11px] uppercase tracking-[0.24em] text-white/60 transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:mb-12"
        >
          <span>Sister company</span>
          <span aria-hidden className="h-px w-6 bg-white/30" />
          <Image
            src="/images/disruptor-pictures-logo-white.png"
            alt={sisterCompany.name}
            width={916}
            height={438}
            className="h-auto w-[84px] md:w-[96px]"
          />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>

        <div className="relative w-full">
          <div className="grid w-full grid-cols-1 items-center gap-1 rounded-[12px] border border-[#333333] px-5 py-5 text-center text-[11px] font-bold leading-none text-white sm:grid-cols-[1fr_auto_1fr] sm:gap-6 sm:px-8 sm:py-[15px] sm:text-left md:px-10 md:py-[18px] md:text-[12px] lg:text-[13px]">
            <a
              href="https://buildupaddis.com"
              target="_blank"
              rel="noreferrer"
              className="order-2 justify-self-center whitespace-nowrap py-1.5 text-[14px] transition-opacity sm:order-none hover:opacity-60 sm:justify-self-start sm:py-0 sm:text-[inherit]"
            >
              Powered By BuildUp Addis
            </a>

            <nav className="order-1 flex flex-col sm:order-none items-center justify-center sm:flex-row sm:gap-6 md:gap-9 lg:gap-10">
              {footerNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap py-1.5 text-[14px] transition-opacity hover:opacity-60 sm:py-0 sm:text-[inherit]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <span className="order-3 justify-self-center whitespace-nowrap py-1.5 sm:order-none text-[14px] text-white/60 sm:justify-self-end sm:py-0 sm:text-[inherit] sm:text-white">
              ©Birbaux Records
            </span>
          </div>

          <button
            type="button"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="absolute -bottom-8 right-0 flex h-5 w-5 items-center justify-center text-white transition-opacity hover:opacity-60 md:-bottom-9 md:right-0"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden
            >
              <path
                d="M12 20V4M4 12l8-8 8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}
