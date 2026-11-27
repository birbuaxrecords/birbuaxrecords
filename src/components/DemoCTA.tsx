import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";

export function DemoCTA() {
  return (
    <section className="relative overflow-hidden py-28 md:py-36">
      <Image
        src="/images/cta-bg.jpg"
        alt=""
        fill
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-bg/70" />
      <div className="hero-vignette absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-[900px] px-5 text-center md:px-8">
        <Reveal>
          <p className="mb-4 text-xs uppercase tracking-[0.24em] text-gold">
            Open channel
          </p>
          <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-6xl">
            Be part of something bigger.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-ink-muted">
            We are always listening for new talent ready to be heard beyond the
            room it was made in.
          </p>
          <Link
            href="/send-your-sound"
            className="mt-8 inline-flex items-center bg-ink px-7 py-3.5 text-sm font-semibold tracking-wide text-bg transition hover:bg-ink-muted"
          >
            Send Demo
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
