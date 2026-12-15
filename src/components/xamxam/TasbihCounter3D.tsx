"use client";

import { useState } from "react";

const BEAD_COUNT = 33;
const TARGETS = [33, 99, 100, 1000] as const;

export default function TasbihCounter3D({
  compact = false,
  initialTarget = 33,
  showTargetSelector = true,
  stopAtTarget = false,
  variant = "light",
}: {
  compact?: boolean;
  initialTarget?: number;
  showTargetSelector?: boolean;
  stopAtTarget?: boolean;
  variant?: "light" | "dark";
}) {
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState<number>(initialTarget);
  const phase = count % BEAD_COUNT;
  const reachedTarget = count > 0 && count % target === 0;
  const isComplete = stopAtTarget && count >= target;
  const targets = Array.from(new Set([...TARGETS, initialTarget])).sort((a, b) => a - b);
  const isDark = variant === "dark";

  function countBead() {
    if (isComplete) return;
    setCount((value) => (stopAtTarget ? Math.min(value + 1, target) : value + 1));
    if ("vibrate" in navigator) navigator.vibrate?.(12);
  }

  return (
    <section
      className={`${compact ? "mt-0" : "mt-8"} rounded-2xl border p-5 shadow-sm ${
        isDark
          ? "border-[#f3d27a]/20 bg-[#241d14] text-[#f3e9d2]"
          : "border-[#f3d27a]/20 bg-gradient-to-br from-white to-[#fffaf0] text-[#241d14] dark:border-[#e8c87a]/20 dark:from-[#2b2116] dark:to-[#1b1710] dark:text-[#f3e9d2]"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className={`text-[10px] font-semibold uppercase tracking-[0.25em] ${isDark ? "text-[#f3d27a]" : "text-[#8a6420] dark:text-[#f3d27a]"}`}>
            Tasbih
          </p>
          <h2 className={`mt-1 font-[family-name:var(--font-xamxam-display)] text-xl font-semibold ${isDark ? "text-[#f3e9d2]" : "text-[#241d14] dark:text-[#f3e9d2]"}`}>
            Chapelet 3D
          </h2>
        </div>
        {showTargetSelector && (
          <label className={`text-xs font-medium ${isDark ? "text-[#f3e9d2]" : "text-[#565c64] dark:text-[#f3e9d2]"}`}>
            Objectif
            <select
              value={target}
              onChange={(event) => setTarget(Number(event.target.value))}
              className="ml-2 rounded-lg border border-[#d4d8de] bg-white px-2 py-1.5 text-sm text-[#25282d] dark:border-[#e8c87a]/25 dark:bg-[#241d14] dark:text-[#f3e9d2]"
            >
              {targets.map((value) => (
                <option key={value} value={value} className="text-[#241d14]">
                  {value}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div
        role="group"
        aria-label="Chapelet de 33 perles"
        className="relative mx-auto mt-3 h-[345px] w-full max-w-[360px] [perspective:900px]"
      >
        <div className="absolute inset-x-0 top-0 h-[285px]">
          <div
            aria-hidden="true"
            className={`absolute inset-[17%_7%] rounded-[50%] border-[6px] shadow-[inset_0_8px_16px_rgba(36,29,20,0.08),0_10px_20px_rgba(36,29,20,0.10)] [transform:rotateX(24deg)] ${isDark ? "border-[#f3d27a]/25" : "border-[#d7dbe0] dark:border-[#e8c87a]/20"}`}
          />
          {Array.from({ length: BEAD_COUNT }, (_, index) => {
            const angle = ((index + phase) / BEAD_COUNT) * Math.PI * 2;
            const x = Number((50 + Math.cos(angle) * 42).toFixed(2));
            const y = Number((50 + Math.sin(angle) * 36).toFixed(2));
            const depth = (Math.sin(angle) + 1) / 2;
            const scale = Number((0.72 + depth * 0.34).toFixed(3));
            const isActiveBead = index === phase;

            return (
              <button
                key={index}
                type="button"
                onClick={countBead}
                disabled={isComplete}
                aria-label={`Toucher la perle ${index + 1} pour compter une récitation`}
                aria-pressed={isActiveBead}
                className="absolute h-[22px] w-[22px] touch-manipulation rounded-full transition-[left,top,transform,box-shadow] duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7b828c] disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  zIndex: Math.round(depth * 30),
                  transform: `translate(-50%, -50%) scale(${scale.toFixed(3)})`,
                  background: isActiveBead
                    ? "radial-gradient(circle at 30% 25%, #ffffff 0%, #ffffff 42%, #cbd0d7 78%, #8e959f 100%)"
                    : "radial-gradient(circle at 30% 25%, #ffffff 0%, #f5f6f7 38%, #cbd0d7 76%, #979ea8 100%)",
                  boxShadow: `inset -2px -3px 4px rgba(56,62,70,.36), inset 2px 2px 3px rgba(255,255,255,.95), 0 ${Math.round(3 + depth * 5)}px 7px rgba(36,29,20,.25)`,
                }}
              />
            );
          })}
          <div className={`pointer-events-none absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-4 text-center shadow-inner ${isDark ? "border-[#f3d27a]/45 bg-[#3a2f1e] text-[#f3e9d2]" : "border-[#f3d27a]/45 bg-[#fff9e8] text-[#241d14] dark:border-[#f3d27a]/30 dark:bg-[#30271b] dark:text-[#f3e9d2]"}`}>
            <span aria-live="polite" className="block font-[family-name:var(--font-xamxam-display)] text-4xl font-semibold tabular-nums">
              {count}
            </span>
            <span className={`text-xs ${isDark ? "text-[#f3d27a]" : "text-[#8a6420] dark:text-[#f3d27a]"}`}>
              / {target}
            </span>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[69%] top-[69%] z-40 flex -rotate-[24deg] flex-col items-center"
        >
          <span className="h-3 w-3 rounded-full bg-gradient-to-br from-white to-[#aeb4bd] shadow-[0_2px_4px_rgba(36,29,20,.25)]" />
          <span className="h-2 w-1.5 bg-gradient-to-r from-[#9ea5ae] via-white to-[#b4bac2]" />
          <span className="relative flex h-12 w-12 justify-center">
            {Array.from({ length: 11 }, (_, index) => (
              <span
                key={index}
                className="absolute top-0 h-11 w-[2px] origin-top rounded-full bg-gradient-to-b from-[#d6dae0] via-white to-[#a9afb8]"
                style={{
                  left: `${48 + (index - 5) * 4}%`,
                  transform: `rotate(${(index - 5) * 4}deg)`,
                }}
              />
            ))}
          </span>
        </div>
      </div>

      <p className={`mx-auto max-w-sm text-center text-xs ${isDark ? "text-[#f3e9d2]/70" : "text-[#666d76] dark:text-[#f3e9d2]/70"}`}>
        Touchez une perle ou « +1 » : le chapelet avance vers la droite.
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className={`min-h-5 text-sm font-medium ${isDark ? "text-[#f3e9d2]/80" : "text-[#565c64] dark:text-[#f3e9d2]/80"}`}>
          {reachedTarget
            ? "Objectif atteint — Masha Allah."
            : `Objectif : ${target} ${target === 1 ? "récitation" : "récitations"}`}
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setCount(0)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${isDark ? "border-[#f3d27a]/30 text-[#f3e9d2] hover:border-[#f3d27a]/60" : "border-[#d4d8de] text-[#565c64] hover:border-[#aeb4bd] dark:border-[#e8c87a]/20 dark:text-[#f3e9d2] dark:hover:border-[#e8c87a]/40"}`}
          >
            Réinitialiser
          </button>
          <button
            type="button"
            onClick={countBead}
            disabled={isComplete}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${isDark ? "bg-gradient-to-r from-[#f3d27a] to-[#c9973a] text-[#241d14] hover:brightness-105" : "bg-gradient-to-r from-[#f3d27a] to-[#c9973a] text-[#241d14] hover:brightness-105"}`}
          >
            + 1
          </button>
        </div>
      </div>
    </section>
  );
}
