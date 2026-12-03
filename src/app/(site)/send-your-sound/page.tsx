import type { Metadata } from "next";
import Image from "next/image";
import { DemoForm } from "@/components/DemoForm";
import { Reveal } from "@/components/Reveal";
import { isLocalStorage } from "@/lib/storage";
import type { DemoUploadMode } from "@/lib/submission-types";

export const metadata: Metadata = {
  title: "Send Your Sound",
  description:
    "Got a sound that won't stay quiet? Send your demo to Birbaux Records.",
};

export default function SendYourSoundPage() {
  const uploadMode: DemoUploadMode = isLocalStorage() ? "local" : "blob";
  return (
    <>
      {/* Hero with hanging mic */}
      <section className="relative overflow-hidden px-5 pb-12 pt-28 md:px-8 md:pb-16 md:pt-36">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[40%] h-[min(80vw,640px)] w-[min(80vw,640px)] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 40%, transparent 70%)",
          }}
        />
        <Reveal className="relative mx-auto flex max-w-[960px] flex-col items-center text-center">
          <div className="float-mic relative -mb-10 h-[170px] w-[110px] md:-mb-14 md:h-[230px] md:w-[150px]">
            <Image
              src="/images/mic-new.png"
              alt=""
              fill
              preload
              className="object-contain object-top mix-blend-multiply contrast-125"
              sizes="150px"
            />
          </div>
          <p className="relative mb-4 text-[11px] uppercase tracking-[0.34em] text-white/65">
            Send your sound ·{" "}
            <span className="text-white/90">Open channel</span>
          </p>
          <h1 className="intro-hurme relative text-[clamp(2.5rem,7vw,5.25rem)] font-bold leading-[1.02] tracking-tight">
            Got a sound that won&apos;t stay quiet?{" "}
            <span className="block text-white/45">We want to hear it.</span>
          </h1>
          <p className="relative mt-6 max-w-lg text-ink-muted">
            Birbaux Records is building the future from timeless roots. If your
            music speaks, echoes or burns, share it with us.
          </p>
        </Reveal>
      </section>

      {/* Form */}
      <section className="px-5 pb-24 md:px-8 md:pb-32">
        <Reveal className="mx-auto max-w-[760px]">
          <div className="rounded-xl border border-white/15 bg-bg-elevated p-6 md:p-10">
            <DemoForm uploadMode={uploadMode} />
          </div>
        </Reveal>
      </section>
    </>
  );
}
