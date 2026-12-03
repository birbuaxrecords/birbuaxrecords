import { youtubeVideos } from "@/data/site";

type ArtistImage = {
  src: string;
  alt: string;
  /** Extra object-fit / crop classes for this image. */
  className?: string;
};

/**
 * Featured artists shown on the homepage spotlight, each with its own page at
 * /artists/[slug]. Videos come from the catalog data in site.ts, and images are
 * the artist's files in /public/images, so nothing on the page is invented.
 */
export const featuredArtists = [
  {
    slug: "solomon-tigabe",
    first: "Solomon",
    last: "Tigabe",
    /** Name as it appears in the catalog data. */
    catalogName: "Solomon Tigabe",
    src: "/images/solomon-shir-bila.jpg",
    // The still carries a baked-in title strip, so it is scaled up and anchored
    // to the top to keep only the scene.
    imgClass: "object-cover origin-[50%_12%] scale-[1.5]",
    release: "Shir Bela",
    amharic: "ሽር ብላ",
    meta: "New signal, 2026",
    images: [
      {
        src: "/images/solomon-1.jpg",
        alt: "Cast in white traditional dress seated on layered rugs in a hall hung with red, yellow and blue drapes",
        className: "object-cover object-[50%_55%]",
      },
      {
        src: "/images/solomon-4.jpg",
        alt: "A man in a blue cape seated on a raised platform of patterned rugs, a woman in a red cape resting against him",
        className: "object-cover",
      },
      {
        src: "/images/solomon-2.jpg",
        alt: "A woman smiling as she combs another woman's hair, with the cast seated behind them",
        className: "object-cover",
      },
      {
        src: "/images/solomon-3.jpg",
        alt: "Close-up of a woman with a thin headband looking up and smiling",
        className: "object-cover",
      },
      {
        src: "/images/solomon-shir-bila.jpg",
        alt: "Still from the Shir Bela music video",
        className: "object-cover origin-[50%_12%] scale-[1.5]",
      },
    ] satisfies ArtistImage[],
  },
  {
    slug: "aschalew-fetene",
    first: "Aschalew",
    last: "Fetene",
    catalogName: "Aschalew Fetene",
    src: "/images/aschalew-portrait.jpg",
    imgClass: "object-cover object-[50%_35%]",
    release: "Emet Shewa",
    amharic: "እመት ሸዋ",
    meta: "Now broadcasting",
    images: [
      {
        src: "/images/aschalew-hero.jpg",
        alt: "Aschalew Fetene singing into a vintage microphone with musicians behind him",
        className: "object-cover object-[50%_30%]",
      },
      {
        src: "/images/aschalew-portrait.jpg",
        alt: "Aschalew Fetene",
        className: "object-cover object-[50%_35%]",
      },
      {
        src: "/images/aschalew-alt.jpg",
        alt: "Aschalew Fetene singing in a sepia film still",
        className: "object-cover object-[50%_30%]",
      },
      {
        src: "/images/aschalew-cover.jpg",
        alt: "Black and white film still of guests at a table and a musician seated on the right",
        className: "object-cover",
      },
      {
        src: "/images/playlist-1.jpg",
        alt: "Still from the Enatwa Gonder video",
        className: "object-cover",
      },
      {
        src: "/images/playlist-2.jpg",
        alt: "Still from the Kasinaw Gojam video",
        className: "object-cover",
      },
      {
        src: "/images/playlist-3.jpg",
        alt: "Still from the Amoraw Kamora video",
        className: "object-cover",
      },
      {
        src: "/images/playlist-4.jpg",
        alt: "Still from the Emet Shewa video",
        className: "object-cover",
      },
      {
        src: "/images/playlist-5.jpg",
        alt: "Still from the Tizita Ze Chagni video",
        className: "object-cover",
      },
    ] satisfies ArtistImage[],
  },
] as const;

export type FeaturedArtist = (typeof featuredArtists)[number];

/** "Aschalew Fetene (Ardi)" and "Aschalew Fetene" are the same artist. */
const baseName = (artist: string) => artist.replace(/\s*\(.*\)\s*$/, "");

export function getFeaturedArtist(slug: string) {
  return featuredArtists.find((a) => a.slug === slug);
}

/** Every catalog video for one artist. */
export function videosFor(artist: FeaturedArtist) {
  return youtubeVideos.filter((v) => baseName(v.artist) === artist.catalogName);
}
