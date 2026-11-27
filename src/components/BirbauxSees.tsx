import Image from "next/image";
import { visions } from "@/data/site";
import { Reveal } from "@/components/Reveal";

export function BirbauxSees() {
  return (
    <section className="relative py-24 md:py-32">
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <Reveal>
          <div className="mb-14 max-w-2xl">
            <p className="mb-3 text-xs uppercase tracking-[0.24em] text-gold">
              Birbaux Sees
            </p>
            <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-6xl">
              Through grainy light and golden tones.
            </h2>
            <p className="mt-5 max-w-lg text-ink-muted">
              We catch the sound before it disappears — and make sure the world
              never forgets it.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
          {visions.map((vision, i) => {
            const spans = [
              "md:col-span-7 md:row-span-2",
              "md:col-span-5",
              "md:col-span-5",
              "md:col-span-7",
            ];
            return (
              <Reveal
                key={vision.src}
                delay={i * 0.06}
                className={`${spans[i]} relative min-h-[280px] overflow-hidden md:min-h-[320px]`}
              >
                <Image
                  src={vision.src}
                  alt={vision.alt}
                  fill
                  className="object-cover transition duration-700 hover:scale-[1.03]"
                  sizes="(max-width: 768px) 100vw, 60vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-bg/80 via-transparent to-transparent" />
                <p className="absolute bottom-4 left-4 font-display text-lg font-bold md:bottom-6 md:left-6 md:text-xl">
                  {vision.caption}
                </p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
