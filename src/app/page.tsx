import { ArchiveFrequency } from "@/components/ArchiveFrequency";
import { ArtistSpotlight } from "@/components/ArtistSpotlight";
import { DemoCTA } from "@/components/DemoCTA";
import { EmpowerStrip } from "@/components/EmpowerStrip";
import { FounderStrip } from "@/components/FounderStrip";
import { GoldenLegends } from "@/components/GoldenLegends";
import { GondarCourt } from "@/components/GondarCourt";
import { Hero } from "@/components/Hero";
import { OneStep } from "@/components/OneStep";
import { SignalManifesto } from "@/components/SignalManifesto";
import { SignalMarquee } from "@/components/SignalMarquee";
import { SoundPrompt } from "@/components/SoundPrompt";
import { StickyVaultDock } from "@/components/StickyVaultDock";
import { UpcomingStamp } from "@/components/UpcomingStamp";
import { VaultAudioProvider } from "@/components/VaultAudio";

export default function HomePage() {
  return (
    <VaultAudioProvider>
      <Hero />
      <UpcomingStamp />
      <SignalMarquee />
      <GoldenLegends />
      <SignalManifesto />
      <OneStep />
      <ArtistSpotlight />
      <ArchiveFrequency />
      <EmpowerStrip />
      <GondarCourt />
      <FounderStrip />
      <DemoCTA />
      <StickyVaultDock />
      <SoundPrompt />
    </VaultAudioProvider>
  );
}
