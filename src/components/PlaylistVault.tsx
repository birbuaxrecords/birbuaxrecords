import Image from "next/image";
import Link from "next/link";
import { playlists } from "@/data/site";
import { Reveal } from "@/components/Reveal";

type PlaylistVaultProps = {
  limit?: number;
  showHeader?: boolean;
};

export function PlaylistVault({
  limit,
  showHeader = true,
}: PlaylistVaultProps) {
  const items = limit ? playlists.slice(0, limit) : playlists;

  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        {showHeader ? (
          <Reveal>
            <div className="mb-12 flex flex-col gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="mb-3 text-xs uppercase tracking-[0.24em] text-gold">
                  The Vault
                </p>
                <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-6xl">
                  Press play.
                </h2>
              </div>
              <Link
                href="/playlists"
                className="text-sm tracking-wide text-ink-muted transition hover:text-ink"
              >
                Open full vault →
              </Link>
            </div>
          </Reveal>
        ) : null}

        <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
          {items.map((track, i) => (
            <Reveal key={track.id} delay={i * 0.05}>
              <a
                href={track.href}
                target="_blank"
                rel="noreferrer"
                className="group relative block bg-bg p-4 transition hover:bg-bg-elevated md:p-5"
              >
                <div className="relative mb-5 aspect-video overflow-hidden">
                  <Image
                    src={track.image}
                    alt={track.title}
                    fill
                    className="object-cover transition duration-700 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-bg/20 opacity-0 transition group-hover:opacity-100">
                    <span className="flex h-12 w-12 items-center justify-center bg-ink font-display text-sm font-bold text-bg">
                      ▶
                    </span>
                  </div>
                </div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-gold">
                  {track.year}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold leading-tight">
                  <span className="block text-base font-normal text-ink-muted">
                    {track.amharic}
                  </span>
                  {track.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{track.artist}</p>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
