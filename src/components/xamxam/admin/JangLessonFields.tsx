import type { XamXamJangLesson } from "@prisma/client";
import { languageLabels } from "@/lib/xamxam/labels";
import { JANG_THEMES } from "@/lib/xamxam/jang";
import { inputClass, labelClass } from "./formStyles";

export default function JangLessonFields({
  lesson,
}: {
  lesson?: XamXamJangLesson;
}) {
  return (
    <>
      <div>
        <label className={labelClass} htmlFor={lesson ? `title-${lesson.id}` : "title"}>
          Titre du xassida
        </label>
        <input
          id={lesson ? `title-${lesson.id}` : "title"}
          name="title"
          required
          defaultValue={lesson?.title ?? ""}
          placeholder="Matlabul Fawzeyni"
          className={inputClass}
        />
      </div>

      <div>
        <label
          className={labelClass}
          htmlFor={lesson ? `arabicTitle-${lesson.id}` : "arabicTitle"}
        >
          Titre arabe (optionnel)
        </label>
        <input
          id={lesson ? `arabicTitle-${lesson.id}` : "arabicTitle"}
          name="arabicTitle"
          dir="rtl"
          defaultValue={lesson?.arabicTitle ?? ""}
          placeholder="مطلب الفوزين"
          className={inputClass}
        />
      </div>

      <div>
        <label
          className={labelClass}
          htmlFor={lesson ? `subtitle-${lesson.id}` : "subtitle"}
        >
          Sous-titre affiché (optionnel)
        </label>
        <input
          id={lesson ? `subtitle-${lesson.id}` : "subtitle"}
          name="subtitle"
          defaultValue={lesson?.subtitle ?? ""}
          placeholder="Audio · Traduction"
          className={inputClass}
        />
        <p className="mt-1 text-[11px] text-[#241d14]/45 dark:text-[#f3e9d2]/45">
          Laissez vide pour le déduire automatiquement de l’audio et de la langue.
        </p>
      </div>

      <div>
        <label
          className={labelClass}
          htmlFor={lesson ? `language-${lesson.id}` : "language"}
        >
          Langue principale
        </label>
        <select
          id={lesson ? `language-${lesson.id}` : "language"}
          name="language"
          defaultValue={lesson?.language ?? "ARABE"}
          className={inputClass}
        >
          {Object.entries(languageLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          className={labelClass}
          htmlFor={lesson ? `themes-${lesson.id}` : "themes"}
        >
          Thèmes (séparés par des virgules)
        </label>
        <input
          id={lesson ? `themes-${lesson.id}` : "themes"}
          name="themes"
          defaultValue={lesson?.themes.join(", ") ?? ""}
          placeholder={JANG_THEMES.join(", ")}
          className={inputClass}
        />
        <p className="mt-1 text-[11px] text-[#241d14]/45 dark:text-[#f3e9d2]/45">
          Exemples : {JANG_THEMES.join(", ")}.
        </p>
      </div>

      <div>
        <label
          className={labelClass}
          htmlFor={lesson ? `order-${lesson.id}` : "order"}
        >
          Ordre d’affichage
        </label>
        <input
          id={lesson ? `order-${lesson.id}` : "order"}
          name="order"
          type="number"
          min={0}
          defaultValue={lesson?.order ?? 0}
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label
          className={labelClass}
          htmlFor={lesson ? `description-${lesson.id}` : "description"}
        >
          Description (optionnel)
        </label>
        <textarea
          id={lesson ? `description-${lesson.id}` : "description"}
          name="description"
          rows={2}
          defaultValue={lesson?.description ?? ""}
          className={inputClass}
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-[#241d14]/70 dark:text-[#f3e9d2]/70 sm:col-span-2">
        <input
          type="checkbox"
          name="published"
          defaultChecked={lesson ? lesson.published : true}
          className="accent-[#f3d27a]"
        />
        Publier dans Jàng XamXam
      </label>
    </>
  );
}
