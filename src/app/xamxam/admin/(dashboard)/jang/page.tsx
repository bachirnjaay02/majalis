import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createJangLesson, deleteJangLesson } from "../../actions";
import { languageLabels } from "@/lib/xamxam/labels";
import ConfirmDeleteForm from "@/components/xamxam/admin/ConfirmDeleteForm";
import JangLessonFields from "@/components/xamxam/admin/JangLessonFields";
import {
  dangerButtonClass,
  primaryButtonClass,
} from "@/components/xamxam/admin/formStyles";

export default async function AdminJangPage() {
  const lessons = await prisma.xamXamJangLesson.findMany({
    include: { _count: { select: { passages: true } } },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <h1 className="font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f3e9d2]">
        Jàng XamXam
      </h1>
      <p className="mt-1 text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
        Toutes les données affichées dans la section publique Jàng XamXam sont
        ajoutées et validées ici (xassidas, thèmes, passages, traductions,
        explications, mots clés, audios et quiz).
      </p>

      <form
        action={createJangLesson}
        className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#f3d27a]/12 bg-[#241d14]/[0.03] p-5 dark:bg-white/[0.03] sm:grid-cols-2"
      >
        <JangLessonFields />
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButtonClass}>
            Ajouter le xassida Jàng XamXam
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-2">
        {lessons.length === 0 && (
          <p className="text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
            Aucun contenu Jàng XamXam pour le moment.
          </p>
        )}
        {lessons.map((lesson) => (
          <div
            key={lesson.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f3d27a]/10 bg-[#241d14]/[0.02] px-4 py-3 dark:bg-white/[0.02]"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#241d14] dark:text-[#f3e9d2]">
                {lesson.title}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${
                    lesson.published
                      ? "bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-[#241d14]/10 text-[#241d14]/60 dark:bg-white/10 dark:text-[#f3e9d2]/60"
                  }`}
                >
                  {lesson.published ? "publié" : "brouillon"}
                </span>
              </p>
              <p className="text-xs text-[#241d14]/45 dark:text-[#f3e9d2]/45">
                {languageLabels[lesson.language]} · {lesson._count.passages}{" "}
                passage(s)
                {lesson.themes.length > 0
                  ? ` · ${lesson.themes.join(", ")}`
                  : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/xamxam/admin/jang/${lesson.id}`}
                className="rounded-lg border border-[#f3d27a]/20 px-3 py-1.5 text-xs font-medium text-[#241d14] hover:border-[#f3d27a]/40 dark:text-[#f3e9d2]"
              >
                Gérer les passages
              </Link>
              <ConfirmDeleteForm
                action={deleteJangLesson.bind(null, lesson.id)}
                confirmMessage={`Supprimer « ${lesson.title} » et tous ses passages ?`}
              >
                <button className={dangerButtonClass}>Supprimer</button>
              </ConfirmDeleteForm>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
