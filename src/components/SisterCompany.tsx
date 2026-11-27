import Image from "next/image";
import { ArrowUpRight } from "@/components/ArrowUpRight";
import { Reveal } from "@/components/Reveal";
import { sisterCompany } from "@/data/site";

/** Disruptor Pictures: sister studio (per disruptorpictures.com) for film and video. */
export function SisterCompany() {
  return (
    <section
      aria-labelledby="sister-company"
      className="border-t border-line px-5 py-24 md:px-8 md:py-32"
    >
      <div className="mx-auto max-w-[1280px]">
        <Reveal className="mb-12 flex flex-col items-center text-center md:mb-16">
          <span
            aria-hidden
            className="mb-5 h-10 w-px bg-gradient-to-b from-transparent via-white/45 to-white/15"
          />
          <p className="mb-3 text-[11px] uppercase tracking-[0.34em] text-white/65">
            Sister company
          </p>
          <h2
            id="sister-company"
            className="intro-hurme text-[clamp(1.9rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight"
          >
            Disruptor Pictures.{" "}
            <span className="text-white/45">Our sister studio for film.</span>
          </h2>
        </Reveal>

        <Reveal delay={0.08}>
          <a
            href={sisterCompany.href}
            target="_blank"
            rel="noreferrer"
            aria-labelledby="sister-company-cta"
            className="group grid overflow-hidden rounded-xl border border-white/15 bg-bg-elevated transition hover:border-white/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:grid-cols-[1.15fr_1fr]"
          >
            {/* Still from the Birbaux video Shir Bila (production credit not yet confirmed, so no caption) */}
            <span className="relative block aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[420px]">
              <Image
                src="/images/solomon-shir-bila.jpg"
                alt=""
                fill
                sizes="(min-width: 768px) 640px, 100vw"
                className="origin-[50%_8%] scale-[1.45] object-cover transition duration-700 ease-out group-hover:scale-[1.5]"
              />
              <span
                aria-hidden
                className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-bg-elevated/90 max-md:bg-gradient-to-b"
              />
            </span>

            <span className="flex flex-col justify-center gap-6 p-6 md:p-10 lg:p-12">
              <Image
                src="/images/disruptor-pictures-logo-white.png"
                alt=""
                width={916}
                height={438}
                className="h-auto w-[150px] md:w-[180px]"
              />
              <span className="intro-hurme text-2xl font-bold leading-tight tracking-tight md:text-3xl">
                {sisterCompany.tagline}
              </span>
              <span className="block leading-relaxed text-ink-muted">
                {sisterCompany.summary}
              </span>
              <span className="flex flex-wrap gap-2">
                {sisterCompany.services.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-white/20 px-3 py-1 text-xs text-ink-muted"
                  >
                    {s}
                  </span>
                ))}
              </span>
              <span
                id="sister-company-cta"
                className="inline-flex w-fit items-center gap-3 rounded-md bg-white px-5 py-3 text-sm font-medium text-black transition group-hover:bg-neutral-200"
              >
                Visit Disruptor Pictures
                <ArrowUpRight className="h-4 w-4" />
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
            </span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
