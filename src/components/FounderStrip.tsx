import Image from "next/image";
import Link from "next/link";
import { founder } from "@/data/site";
import { Reveal } from "@/components/Reveal";

export function FounderStrip({
  showLink = true,
  tightBottom = false,
}: {
  showLink?: boolean;
  /** Less space below, for when the next section brings its own top spacing. */
  tightBottom?: boolean;
}) {
  return (
    <section
      className={`pt-24 md:pt-32 ${tightBottom ? "pb-4 md:pb-8" : "pb-24 md:pb-32"}`}
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 md:grid-cols-[1.05fr_1fr] md:gap-16 md:px-8">
        <Reveal>
          <div className="relative mx-auto aspect-square max-w-[480px]">
            <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_center,#1c1a18_0%,#0b0a09_70%)]" />
            <Image
              src={founder.image}
              alt={founder.name}
              fill
              className="object-contain object-bottom"
              sizes="480px"
            />
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="mb-3 text-xs uppercase tracking-[0.24em] text-gold">
            {founder.role}
          </p>
          <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            {founder.name}
          </h2>
          <div className="mt-6 space-y-4 text-ink-muted">
            {founder.bio.map((p) => (
              <p key={p.slice(0, 24)} className="leading-relaxed">
                {p}
              </p>
            ))}
          </div>
          {showLink ? (
            <Link
              href="/who-we-are"
              className="mt-8 inline-flex text-sm tracking-wide text-ink transition hover:text-ink-muted"
            >
              Who we are →
            </Link>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}
