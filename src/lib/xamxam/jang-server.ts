import type { XamXamJangLesson, XamXamJangPassage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildJangSubtitle,
  languageDisplayLabel,
  normalizeJangKeywords,
  type JangPassage,
  type JangXassida,
} from "@/lib/xamxam/jang";

type LessonWithPassages = XamXamJangLesson & {
  passages: XamXamJangPassage[];
};

function toJangXassida(lesson: LessonWithPassages): JangXassida {
  const passages: JangPassage[] = lesson.passages.map((passage, index) => ({
    id: passage.id,
    number: passage.order > 0 ? passage.order : index + 1,
    arabic: passage.arabic,
    transliteration: passage.transliteration,
    translation: passage.translation,
    explanation: passage.explanation,
    keywords: normalizeJangKeywords(passage.keywords),
    audioUrl: passage.audioUrl,
    quizQuestion: passage.quizQuestion,
    quizOptions: passage.quizOptions,
    quizAnswerIndex: passage.quizAnswerIndex,
  }));

  const hasAudio = passages.some((passage) => Boolean(passage.audioUrl?.trim()));
  const hasTranslation = passages.some(
    (passage) => passage.translation.trim().length > 0
  );

  return {
    id: lesson.id,
    title: lesson.title,
    arabicTitle: lesson.arabicTitle,
    subtitle: buildJangSubtitle({
      subtitle: lesson.subtitle,
      hasAudio,
      hasTranslation,
      language: lesson.language,
    }),
    description: lesson.description,
    themes: lesson.themes,
    passageCount: passages.length,
    hasAudio,
    hasTranslation,
    languageLabel: languageDisplayLabel(lesson.language),
    passages,
  };
}

export async function loadJangXassidas(): Promise<JangXassida[]> {
  const lessons = await prisma.xamXamJangLesson.findMany({
    where: { published: true },
    include: {
      passages: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
    },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });

  return lessons.map(toJangXassida);
}

export async function loadJangXassida(id: string): Promise<JangXassida | null> {
  const lesson = await prisma.xamXamJangLesson.findFirst({
    where: { id, published: true },
    include: {
      passages: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
    },
  });

  return lesson ? toJangXassida(lesson) : null;
}
