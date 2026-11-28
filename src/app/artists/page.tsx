import type { Metadata } from "next";
import { ArtistCard } from "@/components/ArtistSpotlight";
import { Reveal } from "@/components/Reveal";
import { SignalMarquee } from "@/components/SignalMarquee";
import { featuredArtists } from "@/data/artists";

export const metadata: Metadata = {
  title: "Artists",
  description:
    "The artists on Birbaux Records. Open an artist to see their releases and videos.",
};

export default function ArtistsPage() {
  return (
    <>
      {/* Clears the fixed site header */}
      <div aria-hidden className="h-20 md:h-24" />
      <SignalMarquee
        headingLevel="h1"
        ariaLabel="Artists on Birbaux Records"
        eyebrow={
          <>
            Artists ·{" "}
            <span className="tabular-nums text-white/80">
              {String(featuredArtists.length).padStart(2, "0")}
            </span>
          </>
        }
        heading={
          <>
            <span className="text-white">Artists on</span>{" "}
            <span className="text-white/45">Birbaux.</span>
          </>
        }
        caption="Open an artist to see their releases"
      />

      <section
        aria-label="Artist list"
        className="relative overflow-hidden bg-bg px-5 pb-32 pt-8 md:px-8 md:pb-44 md:pt-16"
      >
        <div className="mx-auto grid max-w-[1280px] gap-20 md:grid-cols-2 md:gap-16">
          {featuredArtists.map((artist, i) => (
            <Reveal
              key={artist.slug}
              delay={i * 0.1}
              className={i % 2 ? "md:mt-24" : undefined}
            >
              <ArtistCard artist={artist} index={i} headingLevel="h2" />
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
