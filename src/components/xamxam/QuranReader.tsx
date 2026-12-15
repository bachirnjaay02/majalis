"use client";

import { useEffect, useState } from "react";

type Surah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
};

type Ayah = { numberInSurah: number; text: string };
type SurahText = { arabic: Ayah[]; french: Ayah[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSurah(value: unknown): value is Surah {
  return (
    isRecord(value) &&
    typeof value.number === "number" &&
    typeof value.name === "string" &&
    typeof value.englishName === "string" &&
    typeof value.englishNameTranslation === "string" &&
    typeof value.numberOfAyahs === "number" &&
    typeof value.revelationType === "string"
  );
}

function isSurahListResponse(value: unknown): value is { code: number; data: Surah[] } {
  return (
    isRecord(value) &&
    value.code === 200 &&
    Array.isArray(value.data) &&
    value.data.every(isSurah)
  );
}

function isAyahList(value: unknown): value is Ayah[] {
  return (
    Array.isArray(value) &&
    value.every(
      (ayah) =>
        isRecord(ayah) &&
        typeof ayah.numberInSurah === "number" &&
        typeof ayah.text === "string"
    )
  );
}

function isSurahTextResponse(
  value: unknown
): value is { code: number; data: { ayahs: Ayah[] } } {
  return (
    isRecord(value) &&
    value.code === 200 &&
    isRecord(value.data) &&
    isAyahList(value.data.ayahs)
  );
}

export default function QuranReader() {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedNumber, setSelectedNumber] = useState(1);
  const [text, setText] = useState<SurahText | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingText, setLoadingText] = useState(false);
  const [error, setError] = useState("");
  const [arabicSize, setArabicSize] = useState(30);

  useEffect(() => {
    const controller = new AbortController();
    async function loadSurahs() {
      try {
        const response = await fetch("https://api.alquran.cloud/v1/surah", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Le service du Coran est indisponible.");
        const payload: unknown = await response.json();
        if (!isSurahListResponse(payload)) {
          throw new Error("La liste des sourates reçue est invalide.");
        }
        setSurahs(payload.data);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Impossible de charger les sourates."
        );
      } finally {
        if (!controller.signal.aborted) setLoadingList(false);
      }
    }

    void loadSurahs();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (surahs.length === 0) return;

    const controller = new AbortController();
    async function loadSurahText() {
      setLoadingText(true);
      setError("");
      setText(null);
      try {
        const [arabicResponse, frenchResponse] = await Promise.all([
          fetch(
            `https://api.alquran.cloud/v1/surah/${selectedNumber}/quran-uthmani`,
            { signal: controller.signal }
          ),
          fetch(
            `https://api.alquran.cloud/v1/surah/${selectedNumber}/fr.hamidullah`,
            { signal: controller.signal }
          ),
        ]);
        if (!arabicResponse.ok || !frenchResponse.ok) {
          throw new Error("Impossible de charger cette sourate.");
        }
        const [arabicPayload, frenchPayload]: [unknown, unknown] =
          await Promise.all([arabicResponse.json(), frenchResponse.json()]);
        if (
          !isSurahTextResponse(arabicPayload) ||
          !isSurahTextResponse(frenchPayload)
        ) {
          throw new Error("Le texte reçu depuis le service du Coran est invalide.");
        }
        if (
          arabicPayload.data.ayahs.length !== frenchPayload.data.ayahs.length
        ) {
          throw new Error("La traduction de cette sourate est incomplète.");
        }
        setText({
          arabic: arabicPayload.data.ayahs,
          french: frenchPayload.data.ayahs,
        });
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Impossible de charger le texte de la sourate."
        );
      } finally {
        if (!controller.signal.aborted) setLoadingText(false);
      }
    }

    void loadSurahText();
    return () => controller.abort();
  }, [selectedNumber, surahs.length]);

  const selectedSurah = surahs.find((surah) => surah.number === selectedNumber);

  return (
    <div className="mx-auto max-w-4xl">
      <section className="kx-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <label className="min-w-0 flex-1 text-xs font-medium text-[#241d14]/60 dark:text-[#f4ecd8]/60">
            Sourate
            <select
              value={selectedNumber}
              onChange={(event) => setSelectedNumber(Number(event.target.value))}
              disabled={loadingList || surahs.length === 0}
              className="mt-1.5 w-full rounded-xl border border-[#8a6420]/20 bg-[#faf6ec] px-3 py-2.5 text-sm text-[#241d14] outline-none dark:border-[#e8c87a]/15 dark:bg-[#171208] dark:text-[#f4ecd8]"
            >
              {loadingList && <option>Chargement…</option>}
              {surahs.map((surah) => (
                <option key={surah.number} value={surah.number}>
                  {surah.number}. {surah.englishName} — {surah.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <button
              type="button"
              onClick={() => setArabicSize((size) => Math.max(22, size - 2))}
              aria-label="Réduire la taille du texte arabe"
              className="h-10 w-10 rounded-xl border border-[#8a6420]/20 text-lg text-[#241d14] dark:border-[#e8c87a]/15 dark:text-[#f4ecd8]"
            >
              −
            </button>
            <span className="text-xs text-[#241d14]/50 dark:text-[#f4ecd8]/45">
              Texte arabe
            </span>
            <button
              type="button"
              onClick={() => setArabicSize((size) => Math.min(42, size + 2))}
              aria-label="Agrandir la taille du texte arabe"
              className="h-10 w-10 rounded-xl border border-[#8a6420]/20 text-lg text-[#241d14] dark:border-[#e8c87a]/15 dark:text-[#f4ecd8]"
            >
              +
            </button>
          </div>
        </div>

        {selectedSurah && (
          <div className="mt-5 rounded-2xl bg-[#8a6420]/5 px-4 py-4 text-center dark:bg-[#e8c87a]/5">
            <p dir="rtl" lang="ar" className="font-[family-name:var(--font-xamxam-arabic)] text-2xl text-[#8a6420] dark:text-[#e8c87a]">
              {selectedSurah.name}
            </p>
            <p className="mt-1 text-sm font-medium text-[#241d14] dark:text-[#f4ecd8]">
              {selectedSurah.englishName} · {selectedSurah.englishNameTranslation}
            </p>
            <p className="mt-1 text-[11px] text-[#241d14]/50 dark:text-[#f4ecd8]/45">
              {selectedSurah.numberOfAyahs} versets · {selectedSurah.revelationType === "Meccan" ? "Mecquoise" : "Médinoise"}
            </p>
          </div>
        )}
      </section>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {loadingText && (
        <p role="status" className="mt-8 text-center text-sm text-[#241d14]/55 dark:text-[#f4ecd8]/50">
          Chargement des versets…
        </p>
      )}

      {text && (
        <div className="mt-5 space-y-3">
          {text.arabic.map((ayah, index) => {
            const translation = text.french[index];
            if (!translation) {
              throw new Error(`La traduction du verset ${ayah.numberInSurah} est manquante.`);
            }

            return (
              <article
                key={`${selectedNumber}-${ayah.numberInSurah}`}
                className="kx-panel rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8a6420]/10 text-xs font-semibold text-[#8a6420] dark:bg-[#e8c87a]/10 dark:text-[#e8c87a]">
                    {ayah.numberInSurah}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#241d14]/40 dark:text-[#f4ecd8]/40">
                    Verset {index + 1}
                  </span>
                </div>
                <p
                  dir="rtl"
                  lang="ar"
                  style={{ fontSize: `${arabicSize}px` }}
                  className="mt-4 text-right leading-[2.1] text-[#241d14] dark:text-[#f4ecd8] font-[family-name:var(--font-xamxam-arabic)]"
                >
                  {ayah.text}
                </p>
                <p className="mt-3 border-t border-[#8a6420]/10 pt-3 text-sm leading-relaxed text-[#241d14]/70 dark:border-[#e8c87a]/10 dark:text-[#f4ecd8]/65">
                  {translation.text}
                </p>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-6 text-center text-[11px] text-[#241d14]/40 dark:text-[#f4ecd8]/40">
        Texte arabe fourni par AlQuran Cloud · traduction française de Muhammad Hamidullah.
      </p>
    </div>
  );
}
