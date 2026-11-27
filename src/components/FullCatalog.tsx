"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { Reveal } from "@/components/Reveal";
import {
  YoutubeLightbox,
  type LightboxVideo,
} from "@/components/YoutubeLightbox";
import { youtubeChannel, youtubeVideos } from "@/data/site";

/** "Aschalew Fetene (Ardi)" and "Aschalew Fetene" are the same artist. */
const baseName = (artist: string) => artist.replace(/\s*\(.*\)\s*$/, "");

const artistNames = Array.from(
  new Set(youtubeVideos.map((v) => baseName(v.artist))),
);

export function FullCatalog({
  showHeader = true,
  artist,
}: {
  showHeader?: boolean;
  /** Lock the list to one artist (catalog name) and hide the artist filter. */
  artist?: string;
}) {
  const [filter, setFilter] = useState<string>("All");
  const [video, setVideo] = useState<LightboxVideo | null>(null);
  const close = useCallback(() => setVideo(null), []);
  const active = artist ?? filter;

  const list = useMemo(
    () =>
      active === "All"
        ? youtubeVideos
        : youtubeVideos.filter((v) => baseName(v.artist) === active),
    [active],
  );

  return (
    <section
      aria-label={artist ? `Videos by ${artist}` : "All releases"}
      className={`bg-bg pb-24 md:pb-36 ${
        showHeader ? "border-t border-line pt-24 md:pt-36" : "pt-0"
      }`}
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <Reveal
          className={`mb-12 flex flex-col items-center text-center md:mb-16 ${
            artist && !showHeader ? "hidden" : ""
          }`}
        >
          {showHeader ? (
            <>
              <span
                aria-hidden
                className="mb-5 h-10 w-px bg-gradient-to-b from-transparent via-white/45 to-white/15"
              />
              <p className="mb-3 text-[10px] font-light uppercase tracking-[0.34em] text-white/45">
                Full catalog ·{" "}
                <span className="tabular-nums text-white/80">
                  {String(youtubeVideos.length).padStart(2, "0")}
                </span>
              </p>
              <h2 className="intro-hurme text-[clamp(1.9rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-white">
                Every release. <span className="text-white/45">One list.</span>
              </h2>
            </>
          ) : null}

          <div
            role="group"
            aria-label="Filter by artist"
            className={`flex-wrap justify-center gap-2 ${
              artist ? "hidden" : "flex"
            } ${showHeader ? "mt-8" : ""}`}
          >
            {["All", ...artistNames].map((name) => {
              const active = filter === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(name)}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    active
                      ? "border-ink bg-ink text-bg"
                      : "border-line text-ink-muted hover:border-ink-muted hover:text-ink"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </Reveal>

        <ol className="border-t border-line">
          {list.map((v, i) => (
            <li key={v.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => setVideo(v)}
                className="group grid w-full grid-cols-[2rem_6rem_1fr_auto] items-center gap-4 py-4 text-left transition hover:bg-white/[0.03] focus-visible:bg-white/[0.05] focus-visible:outline-none md:grid-cols-[3rem_8rem_1.4fr_1fr_auto] md:gap-6 md:px-3"
              >
                <span className="text-xs tabular-nums tracking-[0.2em] text-ink-muted transition group-hover:text-ink">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <span className="relative aspect-video overflow-hidden bg-bg-elevated">
                  <Image
                    src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                    alt=""
                    fill
                    sizes="128px"
                    className="object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                    <svg
                      viewBox="0 0 10 10"
                      className="h-3 w-3 fill-white"
                      aria-hidden
                    >
                      <path d="M2 1l7 4-7 4z" />
                    </svg>
                  </span>
                </span>

                <span className="min-w-0">
                  <span className="block truncate font-display text-base font-bold tracking-tight md:text-xl">
                    {v.title}
                  </span>
                  <span className="mt-1 block truncate text-sm text-ink-muted">
                    {v.amharic}
                    <span className="md:hidden"> · {baseName(v.artist)}</span>
                  </span>
                </span>

                <span className="hidden min-w-0 md:block">
                  <span className="block truncate text-sm text-ink">
                    {v.artist}
                  </span>
                  <span className="mt-1 block truncate text-xs text-ink-muted">
                    {v.note}
                  </span>
                </span>

                <span className="hidden whitespace-nowrap rounded-full border border-line px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-ink-muted sm:inline-block">
                  {v.tag}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex justify-center">
          <a
            href={youtubeChannel.href}
            target="_blank"
            rel="noreferrer"
            className="text-xs uppercase tracking-[0.24em] text-ink-muted transition hover:text-ink"
          >
            More on {youtubeChannel.label} →
          </a>
        </div>
      </div>

      <YoutubeLightbox video={video} onClose={close} />
    </section>
  );
}
