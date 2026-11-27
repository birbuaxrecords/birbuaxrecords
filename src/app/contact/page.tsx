import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "@/components/ArrowUpRight";
import { ContactForm } from "@/components/ContactForm";
import { CopyButton } from "@/components/CopyButton";
import { Reveal } from "@/components/Reveal";
import { contact, site } from "@/data/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Send a demo, pitch a collaboration or reach the Birbaux Records team in Addis Ababa.",
};

const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  contact.mapQuery,
)}`;

export default function ContactPage() {
  return (
    <>
      {/* Header: hanging mic over the title */}
      <section className="relative overflow-hidden px-5 pb-16 pt-28 md:px-8 md:pb-24 md:pt-36">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[38%] h-[min(80vw,620px)] w-[min(80vw,620px)] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 40%, transparent 70%)",
          }}
        />
        <Reveal className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">
          <div className="float-mic relative -mb-10 h-[170px] w-[110px] md:-mb-14 md:h-[230px] md:w-[150px]">
            <Image
              src="/images/mic-new.png"
              alt=""
              fill
              priority
              className="object-contain object-top mix-blend-multiply contrast-125"
              sizes="150px"
            />
          </div>
          <p className="relative mb-4 text-[10px] uppercase tracking-[0.34em] text-white/65">
            Contact · <span className="text-white/80">Addis Ababa</span>
          </p>
          <h1 className="intro-hurme relative text-[clamp(2.5rem,7vw,5rem)] font-bold leading-[1.02] tracking-tight">
            Send the signal.{" "}
            <span className="block text-white/45">We are listening.</span>
          </h1>
          <p className="relative mt-6 max-w-md text-ink-muted">
            New voices, lost tapes, untold stories. If you have something to
            share or a bold idea to build, write to us.
          </p>
        </Reveal>
      </section>

      {/* Details and form */}
      <section className="border-t border-line px-5 py-20 md:px-8 md:py-28">
        <div className="mx-auto grid max-w-[1200px] gap-14 md:grid-cols-[0.85fr_1.15fr] md:gap-20">
          <Reveal>
            <ul className="divide-y divide-line border-y border-line">
              <li className="py-7">
                <p className="text-[10px] uppercase tracking-[0.24em] text-ink-muted">
                  01 · Visit
                </p>
                <address className="mt-3 not-italic text-lg leading-snug">
                  {contact.address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
                <a
                  href={mapHref}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-sm text-ink-muted transition hover:text-ink"
                >
                  Open in Maps <ArrowUpRight />
                </a>
              </li>

              <li className="py-7">
                <p className="text-[10px] uppercase tracking-[0.24em] text-ink-muted">
                  02 · Write
                </p>
                <div className="mt-3 space-y-3">
                  {contact.emails.map((email) => (
                    <div
                      key={email}
                      className="flex items-center justify-between gap-4"
                    >
                      <a
                        href={`mailto:${email}`}
                        className="min-w-0 break-all text-base transition hover:text-ink-muted md:text-lg"
                      >
                        {email}
                      </a>
                      <CopyButton value={email} label={email} />
                    </div>
                  ))}
                </div>
              </li>

              <li className="py-7">
                <p className="text-[10px] uppercase tracking-[0.24em] text-ink-muted">
                  03 · Call
                </p>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <a
                    href={`tel:${contact.phone.tel}`}
                    className="text-lg tabular-nums transition hover:text-ink-muted"
                  >
                    {contact.phone.display}
                  </a>
                  <CopyButton value={contact.phone.tel} label="phone number" />
                </div>
              </li>

              <li className="flex gap-6 py-7 text-sm">
                <a
                  href={site.social.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink-muted transition hover:text-ink"
                >
                  Instagram <ArrowUpRight />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <a
                  href={site.social.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink-muted transition hover:text-ink"
                >
                  YouTube <ArrowUpRight />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-xl border border-white/15 bg-bg-elevated p-6 md:p-10">
              <p className="text-[10px] uppercase tracking-[0.24em] text-ink-muted">
                Get in touch
              </p>
              <h2 className="intro-hurme mt-2 text-2xl font-bold tracking-tight md:text-3xl">
                Let&apos;s talk about your project.
              </h2>
              <div className="mt-8">
                <ContactForm />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
