import type { Metadata } from "next";
import AnimatedSection from "@/components/xamxam/AnimatedSection";
import PrayerQiblaPanel from "@/components/xamxam/PrayerQiblaPanel";

export const metadata: Metadata = {
  title: "Majalis — Prières et Qibla",
};

export default function PrayerTimesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <AnimatedSection>
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
          Au quotidien
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-3xl font-semibold text-[#241d14] dark:text-[#f4ecd8] md:text-4xl">
          Prières &amp; Qibla
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[#241d14]/65 dark:text-[#f4ecd8]/60 md:text-base">
          Consultez les horaires estimés à votre position et trouvez la direction de la Kaaba.
        </p>
      </AnimatedSection>
      <div className="mt-8">
        <PrayerQiblaPanel />
      </div>
    </div>
  );
}
