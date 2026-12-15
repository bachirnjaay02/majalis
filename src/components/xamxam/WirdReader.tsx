"use client";

import { useState } from "react";
import type { XamXamWird } from "@prisma/client";
import WirdCard from "@/components/xamxam/WirdCard";

export default function WirdReader({ wirds }: { wirds: XamXamWird[] }) {
  const [selectedId, setSelectedId] = useState(wirds[0]?.id ?? "");
  const selected = wirds.find((wird) => wird.id === selectedId) ?? wirds[0];

  if (!selected) return null;

  return (
    <section className="mx-auto w-full max-w-[540px] overflow-hidden rounded-[28px] border border-[#f3d27a]/25 bg-white shadow-[0_20px_60px_-32px_rgba(60,45,20,0.3)] dark:border-[#e8c87a]/15 dark:bg-[#1b1710]">
      <header className="bg-[#241d14] px-5 pb-5 pt-6 text-[#f3e9d2]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f3d27a]">
          Wird
        </p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold">
            Dhikr quotidien
          </h2>
          <span aria-hidden="true" className="text-xl text-[#f3d27a]">۞</span>
        </div>
        <div
          aria-label="Choisir un Wird"
          className="kx-scrollbar-none -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {wirds.map((wird) => {
            const active = wird.id === selected.id;
            return (
              <button
                key={wird.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(wird.id)}
                className={`min-w-[118px] shrink-0 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-[#f3d27a]/60 bg-[#f3d27a]/15 text-[#f3e9d2]"
                    : "border-white/10 bg-white/[0.04] text-[#f3e9d2]/75 hover:bg-white/[0.08]"
                }`}
              >
                <span className="block truncate text-xs font-semibold">{wird.title}</span>
                <span className="mt-1 block truncate text-[10px] text-[#f3d27a]/75">
                  {wird.moment || "Dhikr"}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="p-3 sm:p-4">
        <WirdCard key={selected.id} wird={selected} />
      </div>
    </section>
  );
}
