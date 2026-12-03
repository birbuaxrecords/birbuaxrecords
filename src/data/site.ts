export const site = {
  name: "Birbaux Records",
  tagline: "Past Unearthed. Future Amplified.",
  description:
    "A visionary music label rooted in Ethiopia — reviving lost sounds, nurturing artists, and crafting audiovisual stories that travel.",
  email: "hello@birbauxrecords.com",
  demoEmail: "demo@birbauxrecords.com",
  social: {
    instagram: "https://www.instagram.com/birbauxrecords/",
    youtube: "https://www.youtube.com/@BirbauxRecords.SewMehonFilms",
  },
} as const;

/** Contact details as published on birbauxrecords.com/contact-us (checked 2026-11-19). */
export const contact = {
  address: ["Bole Brass, behind Yougo City Church", "Addis Ababa, Ethiopia"],
  mapQuery: "Yougo City Church, Bole, Addis Ababa",
  emails: ["hello@birbauxrecords.com", "contact@birbauxrecords.com"],
  phone: { display: "+251 911 261 954", tel: "+251911261954" },
} as const;

/**
 * Sister company, as described on disruptorpictures.com (checked 2026-11-19):
 * an Addis Ababa video production studio founded by Sewmehon Yismaw that
 * names Birbaux Records as its sister company.
 */
export const sisterCompany = {
  name: "Disruptor Pictures",
  href: "https://www.disruptorpictures.com/",
  // Their homepage title line ("Stories That Break Rules, Not Just Screens").
  tagline: "Stories that break rules, not just screens.",
  summary:
    "A creative video production studio in Addis Ababa, also founded by Sewmehon Yismaw. Together with Birbaux, it makes the music videos and performance visuals that carry Ethiopian sound to the screen.",
  services: [
    "Film production",
    "Music videos",
    "Documentaries",
    "Company profiles",
    "TV shows",
  ],
} as const;

export const youtubeChannel = {
  handle: "@BirbauxRecords.SewMehonFilms",
  href: "https://www.youtube.com/@BirbauxRecords.SewMehonFilms",
  label: "Birbaux Records · SewMehon Films",
} as const;

/** Featured cuts from the YouTube channel (all verified on @BirbauxRecords.SewMehonFilms). */
export const youtubeVideos = [
  {
    id: "EsSzsbP_a30",
    title: "Shir Bela",
    amharic: "ሽር ብላ",
    artist: "Solomon Tigabe",
    tag: "New signal",
    note: "Official music video, 2026.",
  },
  {
    id: "O8atVrDWMi4",
    title: "Emet Shewa",
    amharic: "እመት ሸዋ",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Now broadcasting",
    note: "SewMehon Films · Official video, 2025.",
  },
  {
    id: "7Nqt4vRQBFg",
    title: "Amoraw Kamora",
    amharic: "አሞራው ካሞራ",
    artist: "Aschalew Fetene",
    tag: "Vault cut",
    note: "Official video, 2025.",
  },
  {
    id: "pE0HtnFwr9s",
    title: "Tizita Ze Chagni",
    amharic: "ትዝታ ዘ ቻግኒ",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Archive light",
    note: "Official video, 2024.",
  },
  {
    id: "yIomMVOgmsI",
    title: "Aschale · Full Album",
    amharic: "አስቻለ",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Full album",
    note: "The complete Aschale album, 2024.",
  },
  {
    id: "gHnppMpoBgU",
    title: "Abay",
    amharic: "አባይ",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Aschale · Track 6",
    note: "From the album Aschale, 2024.",
  },
  {
    id: "jFVCFm-ibfY",
    title: "Fiyelen Nebir Belat",
    amharic: "ፍየሌን ነብር በላት",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Aschale · Track 4",
    note: "From the album Aschale, 2024.",
  },
  {
    id: "FiOc3ZfFRIg",
    title: "Adwa",
    amharic: "አድዋ",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Aschale · Track 10",
    note: "From the album Aschale, 2024.",
  },
  {
    id: "ML5hDv01a60",
    title: "Emet Shewa · Album",
    amharic: "እመት ሸዋ",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Aschale · Track 5",
    note: "Album version, 2024.",
  },
  {
    id: "qfGNR_fqwD8",
    title: "Enatwa Gonder / Enger Wello",
    amharic: "እናትዋ ጎንደር",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Aschale · Track 14",
    note: "From the album Aschale, 2024.",
  },
  {
    id: "RRqTpYYb7d4",
    title: "Enatwa Gonder",
    amharic: "እናትዋ ጎንደር",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Official video",
    note: "SewMehon Films · Official video, 2023.",
  },
  {
    id: "dSh0jJXCd_E",
    title: "Kasinaw Gojam",
    amharic: "ካሲናው ጎጃም",
    artist: "Aschalew Fetene (Ardi)",
    tag: "Official video",
    note: "SewMehon Films · Official video, 2023.",
  },
] as const;

export const nav = [
  { href: "/", label: "Home" },
  { href: "/who-we-are", label: "Who We Are" },
  { href: "/artists", label: "Artists" },
  { href: "/playlists", label: "Playlists" },
  { href: "/contact", label: "Contact" },
] as const;

/** Golden-era carousel — full set from the live site, in broadcast order. */
export const legends = [
  {
    id: "tilahun",
    name: "Tilahun Gessesse",
    amharic: "ጥላሁን ገሠሠ",
    image: "/images/legends/tilahun-gessesse.jpg",
    signal: "The voice of a nation",
  },
  {
    id: "asenakech",
    name: "Asenakech Werku",
    amharic: "አስናቀች ወርቁ",
    image: "/images/legends/asenakech-werku.jpg",
    signal: "Krar & crown",
  },
  {
    id: "neway",
    name: "Neway Debebe",
    amharic: "ነዋይ ደበበ",
    image: "/images/legends/neway-debebe.jpg",
    signal: "Damena Sentaki",
  },
  {
    id: "aster",
    name: "Aster Aweke",
    amharic: "አስቴር አወቀ",
    image: "/images/legends/aster-aweke.jpg",
    signal: "Sebebu",
  },
  {
    id: "muluken",
    name: "Muluken Melesse",
    amharic: "ሙሉቀን መለሰ",
    image: "/images/legends/muluken-melesse.jpg",
    signal: "Archive cut",
  },
  {
    id: "tsehaye",
    name: "Tsehaye Yohannes",
    amharic: "ጸሐዬ ዮሐንስ",
    image: "/images/legends/tsehaye-yohannes.jpg",
    signal: "Live wire",
  },
] as const;

export const frequencies = [
  {
    id: "aster",
    artist: "Aster Aweke",
    title: "Sebebu",
    era: "Golden Signal",
    note: "Voice that crossed borders before the internet did.",
    audio: "/audio/aster.m4a",
    image: "/images/legends/aster-aweke.jpg",
  },
  {
    id: "neway",
    artist: "Neway Debebe",
    title: "Damena Sentaki",
    era: "Archive Channel",
    note: "A frequency Ethiopia never stopped humming.",
    audio: "/audio/neway.m4a",
    image: "/images/legends/neway-debebe.jpg",
  },
  {
    id: "aschalew",
    artist: "Aschalew Fetene",
    title: "Live Cut",
    era: "Now Broadcasting",
    note: "The present tense of the Birbaux vault.",
    audio: "/audio/aschalew.mp3",
    image: "/images/aschalew-cover.jpg",
  },
] as const;

export const visions = [
  {
    src: "/images/legend-1.jpg",
    caption: "Choir light through stone.",
    alt: "Ethiopian ensemble performing in warm hall light",
  },
  {
    src: "/images/legend-2.jpg",
    caption: "Ornament as memory.",
    alt: "Woman in traditional magenta dress seated among woven baskets",
  },
  {
    src: "/images/legend-3.jpg",
    caption: "Brothers of the forest.",
    alt: "Group of men in traditional skins standing in woodland",
  },
  {
    src: "/images/legend-4.jpg",
    caption: "Hands around one plate.",
    alt: "Family sharing an Ethiopian meal from above",
  },
] as const;

export const playlists = [
  {
    id: "enatwa",
    title: "Enatwa Gonder",
    amharic: "እናትዋ ጎንደር",
    artist: "Aschalew Fetene (Ardi)",
    year: "2023",
    image: "/images/playlist-1.jpg",
    href: "https://www.youtube.com/watch?v=RRqTpYYb7d4",
  },
  {
    id: "kasinaw",
    title: "Kasinaw Gojam",
    amharic: "ካሲናው ጎጃም",
    artist: "Aschalew Fetene (Ardi)",
    year: "2023",
    image: "/images/playlist-2.jpg",
    href: "https://www.youtube.com/watch?v=dSh0jJXCd_E",
  },
  {
    id: "amora",
    title: "Amoraw Kamora",
    amharic: "አሞራው ካሞራ",
    artist: "Aschalew Fetene",
    year: "2025",
    image: "/images/playlist-3.jpg",
    href: "https://www.youtube.com/watch?v=7Nqt4vRQBFg",
  },
  {
    id: "emet",
    title: "Emet Shewa",
    amharic: "እመት ሸዋ",
    artist: "Aschalew Fetene (Ardi)",
    year: "2025",
    image: "/images/playlist-4.jpg",
    href: "https://www.youtube.com/watch?v=O8atVrDWMi4",
  },
  {
    id: "tizita",
    title: "Tizita Ze Chagni",
    amharic: "ትዝታ ዘ ቻግኒ",
    artist: "Aschalew Fetene (Ardi)",
    year: "2024",
    image: "/images/playlist-5.jpg",
    href: "https://www.youtube.com/watch?v=pE0HtnFwr9s",
  },
] as const;

export const founder = {
  name: "Sewmehon Yismaw",
  role: "Founder · Filmmaker · Creative Director",
  image: "/images/founder.png",
  bio: [
    "Sewmehon Yismaw is a filmmaker and creative director building Birbaux Records from a deep reverence for Ethiopia's musical past and a sharp eye on what comes next.",
    "Through restoration, artist development, and genre-defying visuals, his work bridges generations: archives reawakened, new voices amplified, stories made to travel.",
  ],
} as const;
