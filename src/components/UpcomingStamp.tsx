import Image from "next/image";
import { Reveal } from "@/components/Reveal";

/** Round postmark: text on a circle, turns slowly (still for reduced motion). */
function Postmark() {
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden
      className="postmark-spin h-full w-full text-white"
    >
      <defs>
        <path
          id="postmark-circle"
          d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"
        />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      <text
        fill="currentColor"
        fontSize="9.4"
        fontWeight="600"
      >
        <textPath
          href="#postmark-circle"
          textLength="272"
          lengthAdjust="spacing"
        >
          COMING SOON · BIRBAUX RECORDS ·
        </textPath>
      </text>
    </svg>
  );
}

/** Teaser for an upcoming release, set as a postage stamp. */
export function UpcomingStamp() {
  return (
    <section
      id="upcoming"
      aria-labelledby="upcoming-title"
      className="relative overflow-hidden border-b border-line bg-bg px-5 py-24 md:px-8 md:py-36"
    >
      {/* Warm light behind the stamp, picked from the artwork */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[min(120vw,900px)] w-[min(120vw,900px)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 md:left-[68%]"
        style={{
          background:
            "radial-gradient(circle, rgba(190,60,30,0.55) 0%, rgba(120,30,20,0.25) 38%, transparent 68%)",
        }}
      />

      <div className="relative mx-auto grid max-w-[1180px] items-center gap-14 md:grid-cols-[1fr_minmax(0,420px)] md:gap-20">
        <Reveal className="order-2 text-center md:order-1 md:text-left">
          <p className="mb-4 text-[10px] font-light uppercase tracking-[0.34em] text-white/50">
            Upcoming signal
          </p>
          <h2
            id="upcoming-title"
            className="text-[clamp(2.4rem,6vw,4.75rem)] font-extrabold leading-[1] tracking-tight text-white"
          >
            A new voice
            <br />
            <span className="text-white/45">is on its way.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-ink-muted md:mx-0">
            Mäteb, an upcoming release from Birbaux Records. Stamped, sealed and
            arriving soon.
          </p>
          <p className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/25 px-5 py-2.5 text-[11px] uppercase tracking-[0.28em] text-white/80">
            <span
              aria-hidden
              className="h-1.5 w-1.5 rounded-full bg-white motion-safe:animate-pulse"
            />
            Coming soon
          </p>
        </Reveal>

        <Reveal delay={0.1} className="order-1 md:order-2">
          <div className="group relative mx-auto w-[min(78vw,380px)] md:w-full">
            <div className="rotate-[-2.5deg] motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:rotate-0">
              <Image
                src="/images/mateb-stamp.webp"
                alt="Mäteb poster styled as a postage stamp: a singer in a red turban and patterned jacket poses over an ornate red carpet among woven baskets, with Harar Beer, Birbaux Records, a films studio and Disruptor Pictures logos and a 21+ mark below"
                width={1100}
                height={1467}
                sizes="(min-width: 768px) 420px, 78vw"
                className="h-auto w-full shadow-[0_30px_80px_rgba(0,0,0,0.8)]"
              />
            </div>
            <div className="pointer-events-none absolute -bottom-8 -left-6 h-24 w-24 rounded-full bg-black/70 shadow-[0_8px_30px_rgba(0,0,0,0.6)] md:-left-10 md:h-28 md:w-28">
              <Postmark />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
