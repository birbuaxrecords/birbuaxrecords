# Birbaux Records

Creative Next.js + TypeScript redesign for [birbauxrecords.com](https://birbauxrecords.com/).

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS v4
- Motion
- Brand assets from `birbaux-media-2026-10-08` (SurGraphics, hero video, vault stills)

## Develop

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

- `/` — hero broadcast, archive frequency player, visions, artist, founder, vault, demo CTA
- `/who-we-are` — mission + founder
- `/playlists` — curated vault
- `/contact` — demo / contact form

## Notes

Playlist YouTube links currently point at the Birbaux channel; swap in exact video URLs in `src/data/site.ts` when ready.
