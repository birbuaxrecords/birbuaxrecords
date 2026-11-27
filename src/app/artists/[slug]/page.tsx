import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FullCatalog } from "@/components/FullCatalog";
import { Reveal } from "@/components/Reveal";
import { SignalMarquee } from "@/components/SignalMarquee";
import {
  featuredArtists,
  getFeaturedArtist,
  videosFor,
} from "@/data/artists";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return featuredArtists.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const artist = getFeaturedArtist(slug);
  if (!artist) return { title: "Artist not found" };
  const name = `${artist.first} ${artist.last}`;
  return {
    title: name,
    description: `Official videos and releases by ${name} on Birbaux Records.`,
  };
}

export default async function ArtistPage({ params }: Props) {
  const { slug } = await params;
  const artist = getFeaturedArtist(slug);
  if (!artist) notFound();

  const name = `${artist.first} ${artist.last}`;
  const videoCount = videosFor(artist).length;

  return (
    <>
      {/* Clears the fixed site header */}
      <div aria-hidden className="h-20 md:h-24" />
      <SignalMarquee
        headingLevel="h1"
        ariaLabel={name}
        eyebrow={
          <>
            Featured artist ·{" "}
            <span className="tabular-nums text-white/80">
              {String(videoCount).padStart(2, "0")}
            </span>{" "}
            {videoCount === 1 ? "video" : "videos"}
          </>
        }
        heading={
          <>
            <span className="text-white">{artist.first}</span>{" "}
            <span className="text-white/45">{artist.last}</span>
          </>
        }
        caption={
          <>
            Featured release: {artist.release}{" "}
            <span lang="am">{artist.amharic}</span>
          </>
        }
      />

      <section
        aria-label={`Images of ${name}`}
        className="bg-bg pb-24 md:pb-32"
      >
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <ul className="grid gap-3 md:grid-cols-6 md:gap-4">
            {artist.images.map((img, i) => (
              <li
                key={img.src}
                className={
                  i === 0
                    ? "md:col-span-6"
                    : artist.images.length > 2
                      ? "md:col-span-3"
                      : "md:col-span-6"
                }
              >
                <Reveal>
                  <div
                    className={`relative w-full overflow-hidden border border-white/10 bg-bg-elevated ${
                      i === 0 ? "aspect-video md:aspect-[21/9]" : "aspect-video"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      sizes={
                        i === 0
                          ? "(min-width: 1280px) 1216px, 92vw"
                          : "(min-width: 1280px) 600px, (min-width: 768px) 46vw, 92vw"
                      }
                      className={img.className}
                    />
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FullCatalog showHeader={false} artist={artist.catalogName} />

      <div className="flex justify-center pb-24 md:pb-32">
        <Link
          href="/#featured-artists"
          className="text-xs uppercase tracking-[0.24em] text-ink-muted transition hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          ← Back to featured artists
        </Link>
      </div>
    </>
  );
}
