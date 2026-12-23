import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  addJangPassage,
  deleteJangPassage,
  updateJangLesson,
  updateJangPassage,
} from "../../../actions";
import ConfirmDeleteForm from "@/components/xamxam/admin/ConfirmDeleteForm";
import JangLessonFields from "@/components/xamxam/admin/JangLessonFields";
import JangPassageFields from "@/components/xamxam/admin/JangPassageFields";
import {
  dangerButtonClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/xamxam/admin/formStyles";

export default async function AdminJangDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lesson = await prisma.xamXamJangLesson.findUnique({
    where: { id },
    include: {
      passages: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!lesson) notFound();

  const nextOrder =
    lesson.passages.reduce(
      (max, passage) => Math.max(max, passage.order),
      0
    ) + 1;

  return (
    <div>
      <Link
        href="/xamxam/admin/jang"
        className="text-xs font-medium text-[#8a6420] hover:underline dark:text-[#f3d27a]"
      >
        ← Retour à Jàng XamXam
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f3e9d2]">
          {lesson.title}
        </h1>
        {lesson.published && (
          <Link
            href={`/xamxam/jang/${encodeURIComponent(lesson.id)}`}
            target="_blank"
            className={secondaryButtonClass}
          >
            Voir la page publique ↗
          </Link>
        )}
      </div>

      {/* Edit lesson details */}
      <form
        action={updateJangLesson.bind(null, lesson.id)}
        className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#f3d27a]/12 bg-[#241d14]/[0.03] p-5 dark:bg-white/[0.03] sm:grid-cols-2"
      >
        <h2 className="text-sm font-semibold text-[#241d14] dark:text-[#f3e9d2] sm:col-span-2">
          Informations du xassida
        </h2>
        <JangLessonFields lesson={lesson} />
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButtonClass}>
            Enregistrer les modifications
          </button>
        </div>
      </form>

      {/* Add passage */}
      <form
        action={addJangPassage.bind(null, lesson.id)}
        className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-[#f3d27a]/12 bg-[#241d14]/[0.03] p-5 dark:bg-white/[0.03] sm:grid-cols-2"
      >
        <h2 className="text-sm font-semibold text-[#241d14] dark:text-[#f3e9d2] sm:col-span-2">
          Ajouter un passage
        </h2>
        <JangPassageFields defaultOrder={nextOrder} />
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButtonClass}>
            Ajouter le passage
          </button>
        </div>
      </form>

      {/* Existing passages */}
      <div className="mt-8 space-y-3">
        <h2 className="text-sm font-semibold text-[#241d14] dark:text-[#f3e9d2]">
          Passages enregistrés ({lesson.passages.length})
        </h2>

        {lesson.passages.length === 0 && (
          <p className="text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
            Aucun passage ajouté pour le moment.
          </p>
        )}

        {lesson.passages.map((passage) => (
          <details
            key={passage.id}
            className="rounded-xl border border-[#f3d27a]/12 bg-[#241d14]/[0.02] p-4 dark:bg-white/[0.02]"
          >
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#8a6420] dark:text-[#f3d27a]">
                  Passage {passage.order}
                  {passage.audioUrl ? " · Audio" : ""}
                  {passage.quizQuestion ? " · Quiz" : ""}
                </p>
                <p
                  dir="rtl"
                  lang="ar"
                  className="mt-1 truncate font-[family-name:var(--font-xamxam-arabic)] text-base text-[#241d14] dark:text-[#f3e9d2]"
                >
                  {passage.arabic}
                </p>
                {passage.translation && (
                  <p className="truncate text-xs text-[#241d14]/55 dark:text-[#f3e9d2]/55">
                    {passage.translation}
                  </p>
                )}
              </div>
              <span className="shrink-0 text-xs font-medium text-[#8a6420] dark:text-[#f3d27a]">
                Modifier
              </span>
            </summary>

            <form
              action={updateJangPassage.bind(null, lesson.id, passage.id)}
              className="mt-4 grid grid-cols-1 gap-4 border-t border-[#f3d27a]/10 pt-4 sm:grid-cols-2"
            >
              <JangPassageFields passage={passage} />
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <button type="submit" className={primaryButtonClass}>
                  Enregistrer ce passage
                </button>
              </div>
            </form>

            <div className="mt-3 flex justify-end border-t border-[#f3d27a]/10 pt-3">
              <ConfirmDeleteForm
                action={deleteJangPassage.bind(null, lesson.id, passage.id)}
                confirmMessage={`Supprimer le passage ${passage.order} ?`}
              >
                <button className={dangerButtonClass}>
                  Supprimer le passage
                </button>
              </ConfirmDeleteForm>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
