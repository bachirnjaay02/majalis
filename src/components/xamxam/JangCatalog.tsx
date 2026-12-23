"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  JANG_PROGRESS_KEY,
  readJangProgress,
  type JangProgress,
  type JangXassida,
} from "@/lib/xamxam/jang";

type ViewMode = "xassida" | "theme";

function subscribeToProgress(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getProgressSnapshot(): string {
  try {
    return window.localStorage.getItem(JANG_PROGRESS_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function JangCatalog({
  xassidas,
}: {
  xassidas: JangXassida[];
}) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<ViewMode>("xassida");
  const [activeTheme, setActiveTheme] = useState<string | null>(null);

  const progressRaw = useSyncExternalStore(
    subscribeToProgress,
    getProgressSnapshot,
    () => ""
  );

  const progress: JangProgress = useMemo(() => {
    if (!progressRaw) return readJangProgress();
    try {
      const parsed = JSON.parse(progressRaw) as Partial<JangProgress>;
      return {
        lastXassidaId:
          typeof parsed.lastXassidaId === "string" ? parsed.lastXassidaId : "",
        lastXassidaTitle:
          typeof parsed.lastXassidaTitle === "string"
            ? parsed.lastXassidaTitle
            : "",
        lastPassageNumber:
          typeof parsed.lastPassageNumber === "number" &&
          parsed.lastPassageNumber >= 1
            ? Math.floor(parsed.lastPassageNumber)
            : 1,
        completedByXassida:
          parsed.completedByXassida &&
          typeof parsed.completedByXassida === "object"
            ? parsed.completedByXassida
            : {},
      };
    } catch {
      return readJangProgress();
    }
  }, [progressRaw]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return xassidas.filter((item) => {
      if (activeTheme && !item.themes.includes(activeTheme)) return false;
      if (!normalized) return true;
      const haystack = [
        item.title,
        item.arabicTitle,
        item.subtitle,
        item.languageLabel,
        ...item.themes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [xassidas, query, activeTheme]);

  const availableThemes = useMemo(() => {
    const set = new Set<string>();
    for (const item of xassidas) {
      for (const theme of item.themes) {
        if (theme.trim()) set.add(theme.trim());
      }
    }
    return Array.from(set);
  }, [xassidas]);

  const groupedByTheme = useMemo(() => {
    const map = new Map<string, JangXassida[]>();
    for (const theme of availableThemes) {
      const items = filtered.filter((item) => item.themes.includes(theme));
      if (items.length > 0) map.set(theme, items);
    }
    const uncategorized = filtered.filter((item) => item.themes.length === 0);
    if (uncategorized.length > 0) map.set("Autres xassidas", uncategorized);
    return Array.from(map.entries());
  }, [availableThemes, filtered]);

  const resumeTarget = useMemo(() => {
    if (progress.lastXassidaId) {
      const existing = xassidas.find(
        (item) => item.id === progress.lastXassidaId
      );
      if (existing) {
        return {
          id: existing.id,
          title: existing.title,
          passage: Math.min(
            Math.max(1, progress.lastPassageNumber),
            Math.max(1, existing.passageCount)
          ),
        };
      }
    }
    const first =
      xassidas.find((item) => item.passageCount > 0) ?? xassidas[0] ?? null;
    if (!first) return null;
    return {
      id: first.id,
      title: first.title,
      passage: 1,
    };
  }, [progress, xassidas]);

  function renderCard(item: JangXassida) {
    const completedCount = progress.completedByXassida[item.id]?.length ?? 0;
    return (
      <Link
        key={item.id}
        href={`/xamxam/jang/${encodeURIComponent(item.id)}`}
        className="group flex items-center justify-between gap-4 rounded-2xl border border-[#8a6420]/25 bg-white/80 px-5 py-4 transition-colors hover:border-[#8a6420]/55 hover:bg-[#8a6420]/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a6420] dark:border-[#e8c87a]/18 dark:bg-[#14130c]/90 dark:hover:border-[#e8c87a]/45 dark:hover:bg-[#1d1b10] dark:focus-visible:outline-[#e8c87a]"
      >
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-[#241d14] dark:text-[#f4ecd8]">
            {item.title}
          </h2>
          <p className="mt-0.5 text-sm text-[#241d14]/60 dark:text-[#f4ecd8]/55">
            {item.subtitle}
            {item.passageCount > 0 && (
              <span className="ml-2 text-xs text-[#8a6420] dark:text-[#e8c87a]/80">
                ·{" "}
                {completedCount > 0
                  ? `${completedCount}/${item.passageCount} appris`
                  : `${item.passageCount} passages`}
              </span>
            )}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="shrink-0 text-xl font-light text-[#8a6420] transition-transform group-hover:translate-x-0.5 dark:text-[#e8c87a]"
        >
          ›
        </span>
      </Link>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 pb-16 pt-8 md:pt-12">
      <div className="mb-4">
        <Link
          href="/xamxam/livres"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8a6420] hover:underline dark:text-[#e8c87a]"
        >
          <span aria-hidden="true">←</span>
          Retour aux xassidas
        </Link>
      </div>

      <h1 className="font-[family-name:var(--font-xamxam-display)] text-4xl font-semibold tracking-tight text-[#8a6420] dark:text-[#e8c87a] md:text-5xl">
        Jàng XamXam
      </h1>
      <p className="mt-2.5 text-base text-[#241d14]/70 dark:text-[#f4ecd8]/70">
        Chercher le savoir, un passage à la fois.
      </p>

      <div className="mt-6">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher un xassida ou un thème"
          aria-label="Chercher un xassida ou un thème"
          className="w-full rounded-2xl border border-[#8a6420]/25 bg-white/80 px-4 py-3.5 text-sm text-[#241d14] outline-none placeholder:text-[#241d14]/45 focus:border-[#8a6420]/60 dark:border-[#e8c87a]/20 dark:bg-[#14130c]/90 dark:text-[#f4ecd8] dark:placeholder:text-[#f4ecd8]/40 dark:focus:border-[#e8c87a]/50"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5" role="tablist" aria-label="Mode d’affichage">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "xassida"}
          onClick={() => setMode("xassida")}
          className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
            mode === "xassida"
              ? "bg-[#9e8034] text-white dark:bg-[#9e8034] dark:text-[#fdfaf2]"
              : "border border-[#8a6420]/30 bg-transparent text-[#241d14]/80 hover:border-[#8a6420]/60 dark:border-[#e8c87a]/25 dark:text-[#f4ecd8]/80 dark:hover:border-[#e8c87a]/50"
          }`}
        >
          Par xassida
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "theme"}
          onClick={() => setMode("theme")}
          className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
            mode === "theme"
              ? "bg-[#9e8034] text-white dark:bg-[#9e8034] dark:text-[#fdfaf2]"
              : "border border-[#8a6420]/30 bg-transparent text-[#241d14]/80 hover:border-[#8a6420]/60 dark:border-[#e8c87a]/25 dark:text-[#f4ecd8]/80 dark:hover:border-[#e8c87a]/50"
          }`}
        >
          Par thème
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {xassidas.length === 0 ? (
          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/60 p-6 text-center text-sm text-[#241d14]/65 dark:border-[#e8c87a]/15 dark:bg-[#14130c]/70 dark:text-[#f4ecd8]/60">
            Bientôt disponible : la liste complète des Terrei Xam Xam
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/60 p-6 text-center text-sm text-[#241d14]/60 dark:border-[#e8c87a]/15 dark:bg-[#14130c]/70 dark:text-[#f4ecd8]/55">
            Aucun xassida ne correspond à votre recherche.
          </div>
        ) : mode === "xassida" ? (
          filtered.map((item) => renderCard(item))
        ) : (
          <div className="space-y-6">
            {groupedByTheme.map(([themeName, items]) => (
              <section key={themeName} className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8a6420] dark:text-[#e8c87a]">
                  {themeName}
                </h2>
                <div className="space-y-3">
                  {items.map((item) => renderCard(item))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {availableThemes.length > 0 && (
        <section className="mt-8" aria-labelledby="jang-themes-title">
          <h2
            id="jang-themes-title"
            className="text-sm font-semibold text-[#241d14] dark:text-[#f4ecd8]"
          >
            Thèmes
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {availableThemes.map((theme) => {
              const active = activeTheme === theme;
              return (
                <button
                  key={theme}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTheme(active ? null : theme)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "border-[#8a6420] bg-[#8a6420]/15 text-[#8a6420] dark:border-[#e8c87a] dark:bg-[#e8c87a]/15 dark:text-[#e8c87a]"
                      : "border-[#8a6420]/25 bg-white/60 text-[#241d14]/80 hover:border-[#8a6420]/55 dark:border-[#e8c87a]/22 dark:bg-transparent dark:text-[#f4ecd8]/85 dark:hover:border-[#e8c87a]/50"
                  }`}
                >
                  {theme}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {resumeTarget && (
        <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-[#1d5b3e]/30 bg-[#103826] px-5 py-4 text-[#f4ecd8] shadow-lg dark:border-[#2a7d55]/35 dark:bg-[#103826]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#d5e8dc]/80">
              {progress.lastXassidaId ? "Reprendre" : "Commencer"}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-white">
              {resumeTarget.title}, passage {resumeTarget.passage}
            </p>
          </div>
          <Link
            href={`/xamxam/jang/${encodeURIComponent(resumeTarget.id)}?passage=${resumeTarget.passage}`}
            className="shrink-0 rounded-2xl bg-[#e8c87a] px-5 py-2.5 text-sm font-semibold text-[#1a150e] transition-transform hover:scale-[1.02] hover:bg-[#f0d592]"
          >
            Continuer
          </Link>
        </div>
      )}
    </div>
  );
}
