import type { XamXamLanguage } from "@prisma/client";

export const JANG_THEMES = [
  "Tawhid",
  "Prière",
  "Adab",
  "Soufisme",
  "Ramadan",
] as const;

export type JangKeyword = {
  arabic: string;
  meaning: string;
};

export type JangPassage = {
  id: string;
  number: number;
  arabic: string;
  transliteration: string;
  translation: string;
  explanation?: string | null;
  keywords: JangKeyword[];
  audioUrl?: string | null;
  quizQuestion?: string | null;
  quizOptions: string[];
  quizAnswerIndex?: number | null;
};

export type JangXassida = {
  id: string;
  title: string;
  arabicTitle: string | null;
  subtitle: string;
  description: string | null;
  themes: string[];
  passageCount: number;
  hasAudio: boolean;
  hasTranslation: boolean;
  languageLabel: string;
  passages: JangPassage[];
};

export const JANG_PROGRESS_KEY = "majalis-jang-progress";

export type JangProgress = {
  lastXassidaId: string;
  lastXassidaTitle: string;
  lastPassageNumber: number;
  completedByXassida: Record<string, number[]>;
};

export function emptyJangProgress(): JangProgress {
  return {
    lastXassidaId: "",
    lastXassidaTitle: "",
    lastPassageNumber: 1,
    completedByXassida: {},
  };
}

export function readJangProgress(): JangProgress {
  if (typeof window === "undefined") return emptyJangProgress();
  try {
    const raw = window.localStorage.getItem(JANG_PROGRESS_KEY);
    if (!raw) return emptyJangProgress();
    const parsed = JSON.parse(raw) as Partial<JangProgress>;
    return {
      lastXassidaId:
        typeof parsed.lastXassidaId === "string" ? parsed.lastXassidaId : "",
      lastXassidaTitle:
        typeof parsed.lastXassidaTitle === "string"
          ? parsed.lastXassidaTitle
          : "",
      lastPassageNumber:
        typeof parsed.lastPassageNumber === "number" &&
        Number.isFinite(parsed.lastPassageNumber) &&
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
    return emptyJangProgress();
  }
}

export function writeJangProgress(progress: JangProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(JANG_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Storage unavailable (private mode, quota exceeded).
  }
}

export function languageDisplayLabel(language: XamXamLanguage): string {
  if (language === "WOLOF") return "Wolof";
  if (language === "FRANCAIS") return "Français";
  return "Arabe";
}

export function buildJangSubtitle({
  subtitle,
  hasAudio,
  hasTranslation,
  language,
}: {
  subtitle?: string | null;
  hasAudio: boolean;
  hasTranslation: boolean;
  language: XamXamLanguage;
}): string {
  if (subtitle?.trim()) return subtitle.trim();
  if (hasAudio && hasTranslation) return "Audio · Traduction";
  if (hasAudio) return `Audio · ${languageDisplayLabel(language)}`;
  if (language === "WOLOF") return "Wolof · Français";
  if (language === "FRANCAIS") return "Français";
  return hasTranslation ? "Arabe · Français" : "Arabe";
}

export function normalizeJangKeywords(raw: unknown): JangKeyword[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (
        typeof entry === "object" &&
        entry !== null &&
        "arabic" in entry &&
        "meaning" in entry &&
        typeof entry.arabic === "string" &&
        typeof entry.meaning === "string" &&
        entry.arabic.trim() &&
        entry.meaning.trim()
      ) {
        return {
          arabic: entry.arabic.trim(),
          meaning: entry.meaning.trim(),
        };
      }
      return null;
    })
    .filter((item): item is JangKeyword => item !== null);
}

export function formatJangKeywordsText(raw: unknown): string {
  return normalizeJangKeywords(raw)
    .map((item) => `${item.arabic} : ${item.meaning}`)
    .join("\n");
}

export function parseJangKeywordsText(value: string): JangKeyword[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.includes(":")
        ? ":"
        : line.includes("|")
          ? "|"
          : null;
      if (!separator) return null;
      const [arabic, ...rest] = line.split(separator);
      const meaning = rest.join(separator).trim();
      if (!arabic.trim() || !meaning) return null;
      return { arabic: arabic.trim(), meaning };
    })
    .filter((item): item is JangKeyword => item !== null);
}
