import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DemoCTA } from "@/components/DemoCTA";
import { EmpowerStrip } from "@/components/EmpowerStrip";
import { FounderStrip } from "@/components/FounderStrip";
import { Reveal } from "@/components/Reveal";
import { SisterCompany } from "@/components/SisterCompany";
import { youtubeVideos } from "@/data/site";

export const metadata: Metadata = {
  title: "Who We Are",
  description:
    "Birbaux Records is a music label rooted in Ethiopia, reviving lost sounds, nurturing artists and crafting audiovisual stories.",
};

const pillars = [
  {
    word: "Unearth",
    body: "Restore forgotten archives and bring golden-era sound back into the conversation.",
  },
  {
    word: "Nurture",
    body: "Honor the legends and give new voices the room and the craft to grow.",
  },
  {
    word: "Amplify",
    body: "Make music videos and visual stories that carry Ethiopian sound across borders.",
  },
] as const;

const latest = youtubeVideos.slice(0, 4);

export default function WhoWeArePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden px-5 pb-24 pt-36 md:px-8 md:pb-32 md:pt-48">
        <div className="absolute inset-0">
          <Image
            src="/images/atmosphere.jpg"
            alt=""
            fill
            preload
            sizes="100vw"
            className="object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-bg via-bg/75 to-bg" />
        </div>
        <Reveal className="relative z-10 mx-auto flex max-w-[960px] flex-col items-center text-center">
          <span
            aria-hidden
            className="mb-5 h-12 w-px bg-gradient-to-b from-transparent via-white/50 to-white/20"
          />
          <p className="mb-4 text-[10px] uppercase tracking-[0.34em] text-white/65">
            Who we are · <span className="text-white/90">Addis Ababa</span>
          </p>
          <h1 className="intro-hurme text-[clamp(2.5rem,7vw,5.5rem)] font-bold leading-[1.02] tracking-tight">
            We connect raw talent{" "}
            <span className="block text-white/45">to the world.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-ink-muted">
            Birbaux Records is a music label rooted in Ethiopia, reviving lost
            sounds and reimagining the future. We unearth archives, nurture
            artists and craft audiovisual stories that move beyond time, space
            and genre.
          </p>
        </Reveal>
      </section>

      {/* What we do */}
      <section
        aria-label="What we do"
        className="border-y border-line px-5 md:px-8"
      >
        <div className="mx-auto grid max-w-[1280px] md:grid-cols-3">
          {pillars.map((p, i) => (
            <Reveal
              key={p.word}
              delay={i * 0.08}
              className={`group relative py-14 md:px-6 md:py-20 lg:px-10 ${
                i === 0
                  ? "md:pl-0"
                  : "border-t border-line md:border-l md:border-t-0"
              } ${i === pillars.length - 1 ? "md:pr-0" : ""}`}
            >
              <span
                aria-hidden
                className="intro-hurme pointer-events-none absolute right-0 top-2 select-none text-[5rem] md:top-6 md:text-[7rem] font-bold leading-none text-transparent [-webkit-text-stroke:1px_rgba(245,245,245,0.12)] md:right-6"
              >
                0{i + 1}
              </span>
              <h2 className="intro-hurme relative text-4xl font-bold tracking-tight md:text-4xl lg:text-5xl">
                {p.word}
              </h2>
              <span
                aria-hidden
                className="relative mt-5 block h-px w-10 bg-white/40 transition-all duration-500 group-hover:w-24"
              />
              <p className="relative mt-5 max-w-xs leading-relaxed text-ink-muted">
                {p.body}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      <FounderStrip showLink={false} tightBottom />

      <EmpowerStrip />

      {/* Our playlist */}
      <section className="border-t border-line px-5 py-24 md:px-8 md:py-32">
        <div className="mx-auto max-w-[1280px]">
          <Reveal className="mb-12 flex flex-col items-center text-center md:mb-16">
            <span
              aria-hidden
              className="mb-5 h-10 w-px bg-gradient-to-b from-transparent via-white/45 to-white/15"
            />
            <p className="mb-3 text-[10px] uppercase tracking-[0.34em] text-white/65">
              Our playlist
            </p>
            <h2 className="intro-hurme text-[clamp(1.9rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight">
              Latest releases.{" "}
              <span className="text-white/45">Press play.</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {latest.map((v, i) => (
              <Reveal key={v.id} delay={i * 0.06}>
                <a
                  href={`https://www.youtube.com/watch?v=${v.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
                >
                  <span className="relative block aspect-video overflow-hidden border border-line bg-bg-elevated">
                    <Image
                      src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 300px, 45vw"
                      className="object-cover opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
                        <svg
                          viewBox="0 0 10 10"
                          className="ml-0.5 h-3 w-3 fill-black"
                          aria-hidden
                        >
                          <path d="M2 1l7 4-7 4z" />
                        </svg>
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 block truncate font-display text-base font-bold tracking-tight">
                    {v.title}
                  </span>
                  <span className="block truncate text-sm text-ink-muted">
                    {v.artist}
                    <span className="sr-only"> (opens on YouTube)</span>
                  </span>
                </a>
              </Reveal>
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link
              href="/playlists"
              className="inline-flex items-center gap-3 rounded-full border border-ink px-6 py-3 text-sm transition hover:bg-ink hover:text-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            >
              See all {youtubeVideos.length} videos
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <SisterCompany />

      <DemoCTA />
    </>
  );
}
