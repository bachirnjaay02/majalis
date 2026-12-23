"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  readJangProgress,
  writeJangProgress,
  type JangXassida,
} from "@/lib/xamxam/jang";

type StudyTab = "ecouter" | "comprendre" | "memoriser" | "quiz";

const TABS: { id: StudyTab; label: string }[] = [
  { id: "ecouter", label: "Écouter" },
  { id: "comprendre", label: "Comprendre" },
  { id: "memoriser", label: "Mémoriser" },
  { id: "quiz", label: "Quiz" },
];

const SPEEDS = [0.75, 1, 1.25] as const;
const REPEATS = [1, 3, Infinity] as const;

function formatSpeed(speed: number): string {
  return `Vitesse ${String(speed).replace(".", ",")}×`;
}

function formatRepeat(repeat: number): string {
  if (!Number.isFinite(repeat)) return "Répéter ∞";
  return `Répéter ${repeat}×`;
}

export default function JangStudyView({
  xassida,
  initialPassage = 1,
}: {
  xassida: JangXassida;
  initialPassage?: number;
}) {
  const total = xassida.passages.length;
  const safeInitialIndex =
    total > 0 ? Math.min(Math.max(0, initialPassage - 1), total - 1) : 0;

  const [tab, setTab] = useState<StudyTab>("ecouter");
  const [currentIndex, setCurrentIndex] = useState(safeInitialIndex);
  const [completed, setCompleted] = useState<number[]>(() => {
    const progress = readJangProgress();
    return progress.completedByXassida[xassida.id] ?? [];
  });
  const [justCompleted, setJustCompleted] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const repeatCountRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [repeatIndex, setRepeatIndex] = useState(1);

  // Mémoriser tab state
  const [hideArabic, setHideArabic] = useState(false);
  const [hidePhonetic, setHidePhonetic] = useState(true);
  const [hideTranslation, setHideTranslation] = useState(true);

  // Quiz tab state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const passage = xassida.passages[currentIndex] ?? null;
  const speed = SPEEDS[speedIndex];
  const repeatTarget = REPEATS[repeatIndex];

  useEffect(() => {
    if (!passage) return;
    const progress = readJangProgress();
    writeJangProgress({
      ...progress,
      lastXassidaId: xassida.id,
      lastXassidaTitle: xassida.title,
      lastPassageNumber: passage.number,
    });
  }, [passage, xassida.id, xassida.title]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const progressPercent =
    total > 0
      ? Math.min(
          100,
          Math.max(
            ((currentIndex + 1) / total) * 100,
            (completed.length / total) * 100
          )
        )
      : 0;

  const isCurrentLearned = passage ? completed.includes(passage.number) : false;

  const quizData = useMemo(() => {
    if (!passage) return { question: "", options: [] as { key: number; label: string; isCorrect: boolean }[] };

    if (
      passage.quizQuestion?.trim() &&
      passage.quizOptions.length >= 2 &&
      typeof passage.quizAnswerIndex === "number" &&
      passage.quizAnswerIndex >= 0 &&
      passage.quizAnswerIndex < passage.quizOptions.length
    ) {
      return {
        question: passage.quizQuestion.trim(),
        options: passage.quizOptions.map((label, index) => ({
          key: index,
          label,
          isCorrect: index === passage.quizAnswerIndex,
        })),
      };
    }

    if (!passage.translation.trim()) {
      return { question: "", options: [] };
    }

    const pool = xassida.passages.filter(
      (item) =>
        item.number !== passage.number && item.translation.trim().length > 0
    );
    if (pool.length === 0) return { question: "", options: [] };

    const distractors: { key: number; label: string; isCorrect: boolean }[] = [];
    for (let offset = 0; offset < Math.min(3, pool.length); offset += 1) {
      const candidate = pool[(passage.number + offset) % pool.length];
      distractors.push({
        key: candidate.number,
        label: candidate.translation,
        isCorrect: false,
      });
    }

    const options = [
      {
        key: passage.number,
        label: passage.translation,
        isCorrect: true,
      },
      ...distractors,
    ];

    const insertAt = passage.number % options.length;
    const [correct] = options.splice(0, 1);
    options.splice(insertAt, 0, correct);
    return {
      question: "Choisissez la traduction qui correspond à ce passage",
      options,
    };
  }, [passage, xassida.passages]);

  function resetTransientState() {
    setSelectedOption(null);
    setJustCompleted(false);
    setAudioProgress(0);
    setIsPlaying(false);
    repeatCountRef.current = 0;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }

  function goToIndex(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= total) return;
    resetTransientState();
    setCurrentIndex(nextIndex);
  }

  function markLearnedAndAdvance() {
    if (!passage) return;
    const nextCompleted = completed.includes(passage.number)
      ? completed
      : [...completed, passage.number].sort((a, b) => a - b);

    setCompleted(nextCompleted);

    const hasNext = currentIndex + 1 < total;
    const nextIndex = hasNext ? currentIndex + 1 : currentIndex;

    const existing = readJangProgress();
    writeJangProgress({
      ...existing,
      lastXassidaId: xassida.id,
      lastXassidaTitle: xassida.title,
      lastPassageNumber: hasNext ? nextIndex + 1 : passage.number,
      completedByXassida: {
        ...existing.completedByXassida,
        [xassida.id]: nextCompleted,
      },
    });

    if (hasNext) {
      resetTransientState();
      setCurrentIndex(nextIndex);
    } else {
      setJustCompleted(true);
    }
  }

  async function toggleAudio() {
    const audio = audioRef.current;
    if (!audio || !passage?.audioUrl) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      audio.playbackRate = speed;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }

  function handleAudioEnded() {
    repeatCountRef.current += 1;
    if (repeatCountRef.current < repeatTarget && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play();
    } else {
      repeatCountRef.current = 0;
      setIsPlaying(false);
      setAudioProgress(100);
    }
  }

  if (!passage) {
    return (
      <div className="mx-auto max-w-2xl px-5 pb-16 pt-8 md:pt-12">
        <div className="flex items-center gap-4">
          <Link
            href="/xamxam/jang"
            aria-label="Retour à Jàng XamXam"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#8a6420]/30 text-xl text-[#8a6420] transition-colors hover:bg-[#8a6420]/10 dark:border-[#e8c87a]/25 dark:text-[#e8c87a] dark:hover:bg-[#e8c87a]/10"
          >
            ‹
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold text-[#241d14] dark:text-[#f4ecd8]">
              {xassida.title}
            </h1>
            <p className="text-sm text-[#241d14]/60 dark:text-[#f4ecd8]/55">
              Aucun passage structuré pour le moment
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-[#8a6420]/25 bg-white/80 p-6 text-center dark:border-[#e8c87a]/18 dark:bg-[#14130c]/90">
          <p className="text-sm leading-relaxed text-[#241d14]/75 dark:text-[#f4ecd8]/70">
            Aucun passage n’a encore été ajouté pour « {xassida.title} » depuis
            l’espace administrateur.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/xamxam/jang"
              className="rounded-2xl bg-[#e8c87a] px-5 py-2.5 text-sm font-semibold text-[#1a150e] hover:bg-[#f0d592]"
            >
              Retour à Jàng XamXam
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 pb-16 pt-8 md:pt-12">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <Link
            href="/xamxam/jang"
            aria-label="Retour à Jàng XamXam"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#8a6420]/30 text-xl text-[#8a6420] transition-colors hover:bg-[#8a6420]/10 dark:border-[#e8c87a]/25 dark:text-[#e8c87a] dark:hover:bg-[#e8c87a]/10"
          >
            ‹
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-[#241d14] dark:text-[#f4ecd8] md:text-xl">
              {xassida.title}
            </h1>
            <p className="text-sm text-[#241d14]/60 dark:text-[#f4ecd8]/55">
              Passage {passage.number} sur {total}
              {completed.length > 0 && ` · ${completed.length} appris`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => goToIndex(currentIndex - 1)}
            aria-label="Passage précédent"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#8a6420]/25 text-base text-[#241d14]/75 transition-colors hover:border-[#8a6420]/55 disabled:opacity-35 dark:border-[#e8c87a]/20 dark:text-[#f4ecd8]/75 dark:hover:border-[#e8c87a]/50"
          >
            ‹
          </button>
          <button
            type="button"
            disabled={currentIndex >= total - 1}
            onClick={() => goToIndex(currentIndex + 1)}
            aria-label="Passage suivant"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#8a6420]/25 text-base text-[#241d14]/75 transition-colors hover:border-[#8a6420]/55 disabled:opacity-35 dark:border-[#e8c87a]/20 dark:text-[#f4ecd8]/75 dark:hover:border-[#e8c87a]/50"
          >
            ›
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#8a6420]/15 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-[#e8c87a] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Mode tabs */}
      <div
        className="mt-5 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Modes d’apprentissage"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-[#2a7d55] bg-[#103826] text-white"
                  : "border-[#8a6420]/25 bg-transparent text-[#241d14]/80 hover:border-[#8a6420]/55 dark:border-[#e8c87a]/22 dark:text-[#f4ecd8]/85 dark:hover:border-[#e8c87a]/50"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Verse card */}
      <div className="mt-5 rounded-2xl border border-[#8a6420]/25 bg-white/80 px-5 py-8 text-center dark:border-[#e8c87a]/18 dark:bg-[#14130c]/90">
        {tab === "memoriser" && hideArabic ? (
          <p className="text-sm italic text-[#241d14]/50 dark:text-[#f4ecd8]/45">
            Texte arabe masqué — cliquez sur « Arabe » ci-dessous pour révéler.
          </p>
        ) : (
          <p
            dir="rtl"
            lang="ar"
            className="font-[family-name:var(--font-xamxam-arabic)] text-3xl leading-[2] text-[#8a6420] dark:text-[#e8c87a] md:text-4xl"
          >
            {passage.arabic}
          </p>
        )}

        {passage.transliteration && (
          <p className="mt-4 text-sm italic text-[#241d14]/70 dark:text-[#f4ecd8]/75">
            {tab === "memoriser" && hidePhonetic
              ? "Transcription phonétique masquée"
              : passage.transliteration}
          </p>
        )}
      </div>

      {/* Tab-specific content */}
      {(tab === "ecouter" || tab === "comprendre") && (
        <div className="mt-4 space-y-3">
          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/80 px-5 py-4 dark:border-[#e8c87a]/16 dark:bg-[#14130c]/90">
            <h2 className="text-sm font-semibold text-[#8a6420] dark:text-[#e8c87a]">
              Traduction (français / wolof)
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#241d14]/80 dark:text-[#f4ecd8]/80">
              {passage.translation.trim()
                ? passage.translation
                : "Traduction en cours de validation pour ce passage."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/80 px-5 py-4 dark:border-[#e8c87a]/16 dark:bg-[#14130c]/90">
            <h2 className="text-sm font-semibold text-[#8a6420] dark:text-[#e8c87a]">
              Explication
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#241d14]/70 dark:text-[#f4ecd8]/65">
              {passage.explanation?.trim()
                ? passage.explanation
                : "Sens du verset et contexte, en attente de relecture par un érudit."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/80 px-5 py-4 dark:border-[#e8c87a]/16 dark:bg-[#14130c]/90">
            <h2 className="text-sm font-semibold text-[#8a6420] dark:text-[#e8c87a]">
              Mots clés
            </h2>
            {passage.keywords && passage.keywords.length > 0 ? (
              <ul className="mt-2 space-y-1.5 text-sm text-[#241d14]/80 dark:text-[#f4ecd8]/80">
                {passage.keywords.map((keyword) => (
                  <li key={keyword.arabic} className="flex flex-wrap gap-2">
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-[family-name:var(--font-xamxam-arabic)] text-base text-[#8a6420] dark:text-[#e8c87a]"
                    >
                      {keyword.arabic}
                    </span>
                    <span>: {keyword.meaning}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-sm text-[#241d14]/65 dark:text-[#f4ecd8]/60">
                Aucun mot clé annoté pour ce passage pour le moment.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === "memoriser" && (
        <div className="mt-4 space-y-3">
          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/80 px-5 py-4 dark:border-[#e8c87a]/16 dark:bg-[#14130c]/90">
            <h2 className="text-sm font-semibold text-[#8a6420] dark:text-[#e8c87a]">
              Mode mémorisation
            </h2>
            <p className="mt-1 text-xs text-[#241d14]/65 dark:text-[#f4ecd8]/60">
              Masquez puis révélez chaque élément pour réciter ce passage de
              mémoire.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={hideArabic}
                onClick={() => setHideArabic((prev) => !prev)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                  hideArabic
                    ? "border-[#2a7d55] bg-[#103826] text-white"
                    : "border-[#8a6420]/25 text-[#241d14]/80 dark:border-[#e8c87a]/22 dark:text-[#f4ecd8]/80"
                }`}
              >
                {hideArabic ? "Révéler arabe" : "Masquer arabe"}
              </button>
              <button
                type="button"
                aria-pressed={hidePhonetic}
                onClick={() => setHidePhonetic((prev) => !prev)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                  hidePhonetic
                    ? "border-[#2a7d55] bg-[#103826] text-white"
                    : "border-[#8a6420]/25 text-[#241d14]/80 dark:border-[#e8c87a]/22 dark:text-[#f4ecd8]/80"
                }`}
              >
                {hidePhonetic ? "Révéler phonétique" : "Masquer phonétique"}
              </button>
              <button
                type="button"
                aria-pressed={hideTranslation}
                onClick={() => setHideTranslation((prev) => !prev)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                  hideTranslation
                    ? "border-[#2a7d55] bg-[#103826] text-white"
                    : "border-[#8a6420]/25 text-[#241d14]/80 dark:border-[#e8c87a]/22 dark:text-[#f4ecd8]/80"
                }`}
              >
                {hideTranslation
                  ? "Révéler traduction"
                  : "Masquer traduction"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#8a6420]/20 bg-white/80 px-5 py-4 dark:border-[#e8c87a]/16 dark:bg-[#14130c]/90">
            <h3 className="text-sm font-semibold text-[#8a6420] dark:text-[#e8c87a]">
              Traduction
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#241d14]/80 dark:text-[#f4ecd8]/80">
              {hideTranslation
                ? "Cliquez sur « Révéler traduction » pour vérifier votre réponse."
                : passage.translation.trim() ||
                  "Traduction non encore renseignée."}
            </p>
          </div>
        </div>
      )}

      {tab === "quiz" && (
        <div className="mt-4 rounded-2xl border border-[#8a6420]/20 bg-white/80 px-5 py-4 dark:border-[#e8c87a]/16 dark:bg-[#14130c]/90">
          <h2 className="text-sm font-semibold text-[#8a6420] dark:text-[#e8c87a]">
            {quizData.question || "Quiz du passage"}
          </h2>
          {quizData.options.length < 2 ? (
            <p className="mt-2 text-sm text-[#241d14]/65 dark:text-[#f4ecd8]/60">
              Aucun quiz configuré pour ce passage. Ajoutez un quiz dans
              l’espace administrateur (ou au moins deux passages traduits).
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {quizData.options.map((option) => {
                const isSelected = selectedOption === option.key;
                const showCorrect = selectedOption !== null && option.isCorrect;
                const showWrong = isSelected && !option.isCorrect;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setSelectedOption(option.key)}
                    className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                      showCorrect
                        ? "border-[#2a7d55] bg-[#103826]/15 text-[#103826] dark:bg-[#103826] dark:text-white"
                        : showWrong
                          ? "border-amber-600/60 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                          : "border-[#8a6420]/20 text-[#241d14]/85 hover:border-[#8a6420]/50 dark:border-[#e8c87a]/18 dark:text-[#f4ecd8]/85 dark:hover:border-[#e8c87a]/45"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Audio player bar (in Écouter tab, matching mockup) */}
      {tab === "ecouter" && (
        <div className="mt-6 rounded-2xl border border-[#8a6420]/25 bg-white/80 p-4 dark:border-[#e8c87a]/18 dark:bg-[#14130c]/90">
          {passage.audioUrl && (
            <audio
              ref={audioRef}
              src={passage.audioUrl}
              preload="none"
              onTimeUpdate={(event) => {
                const audio = event.currentTarget;
                if (audio.duration > 0) {
                  setAudioProgress((audio.currentTime / audio.duration) * 100);
                }
              }}
              onEnded={handleAudioEnded}
              onPause={() => setIsPlaying(false)}
            />
          )}
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={!passage.audioUrl}
              onClick={toggleAudio}
              aria-label={
                passage.audioUrl
                  ? isPlaying
                    ? "Mettre en pause"
                    : "Écouter le passage"
                  : "Audio bientôt disponible"
              }
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e8c87a] text-lg text-[#1a150e] transition-transform hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPlaying ? "❚❚" : "▶"}
            </button>
            <div className="min-w-0 flex-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#8a6420]/20 dark:bg-[#e8c87a]/20">
                <div
                  className="h-full rounded-full bg-[#e8c87a] transition-all"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>
              {!passage.audioUrl && (
                <p className="mt-1.5 text-[11px] text-[#241d14]/55 dark:text-[#f4ecd8]/50">
                  Audio bientôt disponible pour ce passage.
                </p>
              )}
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setSpeedIndex((prev) => (prev + 1) % SPEEDS.length)}
              className="rounded-full border border-[#8a6420]/25 px-4 py-1.5 text-xs font-medium text-[#241d14]/85 hover:border-[#8a6420]/55 dark:border-[#e8c87a]/22 dark:text-[#f4ecd8]/85 dark:hover:border-[#e8c87a]/50"
            >
              {formatSpeed(speed)}
            </button>
            <button
              type="button"
              onClick={() =>
                setRepeatIndex((prev) => (prev + 1) % REPEATS.length)
              }
              className="rounded-full border border-[#8a6420]/25 px-4 py-1.5 text-xs font-medium text-[#241d14]/85 hover:border-[#8a6420]/55 dark:border-[#e8c87a]/22 dark:text-[#f4ecd8]/85 dark:hover:border-[#e8c87a]/50"
            >
              {formatRepeat(repeatTarget)}
            </button>
          </div>
        </div>
      )}

      {/* Primary bottom CTA */}
      <div className="mt-5">
        {justCompleted ? (
          <Link
            href="/xamxam/jang"
            className="flex w-full items-center justify-center rounded-2xl bg-[#e8c87a] px-6 py-4 text-base font-semibold text-[#1a150e] transition-transform hover:scale-[1.01] hover:bg-[#f0d592]"
          >
            Félicitations ! Retour à Jàng XamXam
          </Link>
        ) : (
          <button
            type="button"
            onClick={markLearnedAndAdvance}
            className="w-full rounded-2xl bg-[#e8c87a] px-6 py-4 text-base font-semibold text-[#1a150e] transition-transform hover:scale-[1.01] hover:bg-[#f0d592]"
          >
            {isCurrentLearned
              ? currentIndex + 1 < total
                ? "Passage suivant"
                : "Passage appris ✓"
              : "J’ai appris ce passage"}
          </button>
        )}
      </div>
    </div>
  );
}
