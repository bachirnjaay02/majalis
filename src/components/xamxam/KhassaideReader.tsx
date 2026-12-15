"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { BookVerse } from "@/lib/xamxam/types";

function getSafePdfUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export default function KhassaideReader({
  id,
  title,
  arabicTitle,
  author,
  pdfUrl,
  verses,
}: {
  id: string;
  title: string;
  arabicTitle: string | null;
  author: string;
  pdfUrl: string;
  verses: BookVerse[];
}) {
  const [query, setQuery] = useState("");
  const [arabicSize, setArabicSize] = useState(28);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const safePdfUrl = getSafePdfUrl(pdfUrl);

  const filteredVerses = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return verses.map((verse, index) => ({ verse, index }));
    return verses.flatMap((verse, index) => {
      const matches = [
        verse.arabic,
        verse.transliteration,
        verse.translation,
        String(index + 1),
      ].some((value) => value.toLocaleLowerCase().includes(needle));
      return matches ? [{ verse, index }] : [];
    });
  }, [query, verses]);

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
      <Link
        href="/xamxam/livres"
        className="text-sm font-medium text-[#8a6420] hover:underline dark:text-[#e8c87a]"
      >
        ← Retour aux livres
      </Link>

      <header className="mt-5 text-center">
        {arabicTitle && (
          <p dir="rtl" lang="ar" className="font-[family-name:var(--font-xamxam-arabic)] text-2xl text-[#8a6420] dark:text-[#e8c87a]">
            {arabicTitle}
          </p>
        )}
        <h1 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-3xl font-semibold text-[#241d14] dark:text-[#f4ecd8]">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#241d14]/55 dark:text-[#f4ecd8]/50">
          {author} · {verses.length ? `${verses.length} versets` : "Lecture PDF"}
        </p>
      </header>

      {verses.length === 0 ? (
        <section className="mt-7">
          {safePdfUrl ? (
            <>
              <div className="overflow-hidden rounded-2xl border border-[#8a6420]/20 bg-white dark:border-[#e8c87a]/15 dark:bg-[#171208]">
                <iframe
                  src={`${safePdfUrl}#toolbar=0`}
                  title={`Lecture PDF — ${title}`}
                  className="h-[72vh] min-h-[480px] w-full"
                />
              </div>
              <a
                href={safePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex rounded-full border border-[#8a6420]/25 px-4 py-2 text-sm text-[#241d14] dark:border-[#e8c87a]/20 dark:text-[#f4ecd8]"
              >
                Ouvrir le PDF dans un nouvel onglet
              </a>
            </>
          ) : (
            <p role="alert" className="kx-panel mt-8 rounded-2xl p-5 text-sm text-[#241d14]/65 dark:text-[#f4ecd8]/60">
              Aucun verset n’a été saisi et le lien PDF de ce livre n’est pas valide.
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-[#241d14]/50 dark:text-[#f4ecd8]/45">
            Pour activer la lecture verset par verset, ajoutez les lignes du texte depuis l’espace administration du livre.
          </p>
        </section>
      ) : (
        <>
          <section className="kx-panel mt-7 rounded-2xl p-4 sm:p-5">
            <label className="block text-xs font-medium text-[#241d14]/60 dark:text-[#f4ecd8]/60">
              Rechercher dans les versets
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Arabe, translittération, traduction ou numéro…"
                className="mt-1.5 w-full rounded-xl border border-[#8a6420]/20 bg-transparent px-3 py-2.5 text-sm text-[#241d14] outline-none placeholder:text-[#241d14]/35 dark:border-[#e8c87a]/15 dark:text-[#f4ecd8] dark:placeholder:text-[#f4ecd8]/35"
              />
            </label>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransliteration((value) => !value)}
                  aria-pressed={showTransliteration}
                  className="rounded-full border border-[#8a6420]/20 px-3 py-1.5 text-xs text-[#241d14] dark:border-[#e8c87a]/15 dark:text-[#f4ecd8]"
                >
                  Translittération {showTransliteration ? "✓" : ""}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTranslation((value) => !value)}
                  aria-pressed={showTranslation}
                  className="rounded-full border border-[#8a6420]/20 px-3 py-1.5 text-xs text-[#241d14] dark:border-[#e8c87a]/15 dark:text-[#f4ecd8]"
                >
                  Traduction {showTranslation ? "✓" : ""}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setArabicSize((size) => Math.max(20, size - 2))}
                  aria-label="Réduire la taille du texte arabe"
                  className="h-8 w-8 rounded-lg border border-[#8a6420]/20 text-lg dark:border-[#e8c87a]/15"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setArabicSize((size) => Math.min(42, size + 2))}
                  aria-label="Agrandir la taille du texte arabe"
                  className="h-8 w-8 rounded-lg border border-[#8a6420]/20 text-lg dark:border-[#e8c87a]/15"
                >
                  +
                </button>
              </div>
            </div>
          </section>

          {filteredVerses.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#241d14]/55 dark:text-[#f4ecd8]/50">
              Aucun verset ne correspond à cette recherche.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredVerses.map(({ verse, index }) => (
                <article key={`${id}-${index}`} className="kx-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8a6420]/10 text-xs font-semibold text-[#8a6420] dark:bg-[#e8c87a]/10 dark:text-[#e8c87a]">
                      {index + 1}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#241d14]/40 dark:text-[#f4ecd8]/40">
                      Verset {index + 1}
                    </span>
                  </div>
                  <p
                    dir="rtl"
                    lang="ar"
                    style={{ fontSize: `${arabicSize}px` }}
                    className="mt-3 text-right leading-[2.1] text-[#241d14] dark:text-[#f4ecd8] font-[family-name:var(--font-xamxam-arabic)]"
                  >
                    {verse.arabic}
                  </p>
                  {showTransliteration && verse.transliteration && (
                    <p className="mt-3 border-t border-[#8a6420]/10 pt-3 text-sm italic text-[#241d14]/60 dark:border-[#e8c87a]/10 dark:text-[#f4ecd8]/55">
                      {verse.transliteration}
                    </p>
                  )}
                  {showTranslation && verse.translation && (
                    <p className="mt-2 text-sm leading-relaxed text-[#241d14]/75 dark:text-[#f4ecd8]/70">
                      {verse.translation}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
