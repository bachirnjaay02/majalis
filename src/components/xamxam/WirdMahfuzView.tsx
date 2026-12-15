"use client";

import { useState } from "react";
import TasbihCounter3D from "@/components/xamxam/TasbihCounter3D";

type WirdItem = {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  audioUrl: string | null;
  repeat: string;
};

type WirdFamily = {
  name: string;
  nameArabic: string;
  items: WirdItem[];
};

const order = ["al-xafiif", "al-kaamil", "al-xaatam"] as const;

export default function WirdMahfuzView({
  data,
}: {
  data: Record<string, WirdFamily>;
}) {
  const [active, setActive] = useState<(typeof order)[number]>("al-xafiif");
  const [activeIndex, setActiveIndex] = useState(0);
  const family = data[active];
  const item = family.items[activeIndex];
  const parsedRepeat = Number.parseInt(item?.repeat ?? "1", 10);
  const repeatTarget = Number.isFinite(parsedRepeat) && parsedRepeat > 0 ? parsedRepeat : 1;

  if (!item) return null;

  function changeFamily(slug: (typeof order)[number]) {
    setActive(slug);
    setActiveIndex(0);
  }

  function changeItem(direction: -1 | 1) {
    setActiveIndex((index) =>
      Math.min(Math.max(index + direction, 0), family.items.length - 1)
    );
  }

  return (
    <section className="mx-auto w-full max-w-[540px] overflow-hidden rounded-[28px] border border-[#f3d27a]/25 bg-[#241d14] p-4 text-[#f3e9d2] shadow-[0_20px_60px_-32px_rgba(60,45,20,0.55)] sm:p-5">
      <div className="flex flex-wrap gap-2">
        {order.map((slug) => {
          const isActive = slug === active;
          const familyOption = data[slug];
          return (
            <button
              key={slug}
              type="button"
              onClick={() => changeFamily(slug)}
              aria-pressed={isActive}
              className={`rounded-full px-3 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
                isActive
                  ? "bg-gradient-to-r from-[#f3d27a] to-[#c9973a] text-[#241d14]"
                  : "border border-white/15 text-white/75 hover:bg-white/[0.08]"
              }`}
            >
              {familyOption.name}{" "}
              <span className="font-[family-name:var(--font-xamxam-arabic)]">
                ({familyOption.nameArabic})
              </span>
            </button>
          );
        })}
      </div>

      <header className="mt-6 flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f3d27a]">
            Wird Maaxuuz
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-xamxam-display)] text-lg font-semibold">
            {family.name}
          </h2>
        </div>
        <p className="text-xs tabular-nums text-[#f3d27a]">
          {activeIndex + 1} / {family.items.length}
        </p>
      </header>

      <article className="min-h-[280px] px-2 py-8 text-center sm:px-4">
        <p dir="rtl" lang="ar" className="font-[family-name:var(--font-xamxam-arabic)] text-2xl leading-[2.2] text-[#fffdf8] sm:text-3xl">
          {item.arabic}
        </p>
        {item.transliteration && (
          <p className="mt-5 text-sm italic leading-relaxed text-[#f3e9d2]/70">
            {item.transliteration}
          </p>
        )}
        {item.translation && (
          <p className="mt-3 text-sm leading-relaxed text-[#f3e9d2]/75">
            {item.translation}
          </p>
        )}
        <p className="mt-5 text-[10px] uppercase tracking-[0.16em] text-[#f3d27a]">
          À réciter {repeatTarget} fois
        </p>
        {item.audioUrl && (
          <audio controls src={item.audioUrl} className="mx-auto mt-4 h-9 max-w-full" />
        )}
      </article>

      <TasbihCounter3D
        key={`${active}-${item.id}`}
        compact
        initialTarget={repeatTarget}
        showTargetSelector={false}
        stopAtTarget
        variant="dark"
      />

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => changeItem(-1)}
          disabled={activeIndex === 0}
          className="rounded-full border border-[#f3d27a]/25 px-4 py-2 text-sm text-[#f3e9d2]/85 transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
        >
          ← Précédent
        </button>
        <button
          type="button"
          onClick={() => changeItem(1)}
          disabled={activeIndex === family.items.length - 1}
          className="rounded-full bg-gradient-to-r from-[#f3d27a] to-[#c9973a] px-4 py-2 text-sm font-semibold text-[#241d14] transition-colors hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant →
        </button>
      </div>
    </section>
  );
}
