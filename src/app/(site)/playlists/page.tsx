import type { Metadata } from "next";
import { FullCatalog } from "@/components/FullCatalog";
import { SignalMarquee } from "@/components/SignalMarquee";
import { youtubeVideos } from "@/data/site";

export const metadata: Metadata = {
  title: "Playlists",
  description: "Every Birbaux Records release in one list. Press play.",
};

export default function PlaylistsPage() {
  return (
    <>
      {/* Clears the fixed site header */}
      <div aria-hidden className="h-20 md:h-24" />
      <SignalMarquee
        headingLevel="h1"
        ariaLabel="Full catalog"
        eyebrow={
          <>
            Full catalog ·{" "}
            <span className="tabular-nums text-white/80">
              {String(youtubeVideos.length).padStart(2, "0")}
            </span>
          </>
        }
        heading={
          <>
            <span className="text-white">Every release.</span>{" "}
            <span className="text-white/45">One list.</span>
          </>
        }
        caption="Press any track to play it here"
      />
      <FullCatalog showHeader={false} />
    </>
  );
}
