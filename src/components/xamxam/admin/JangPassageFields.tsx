import type { XamXamJangPassage } from "@prisma/client";
import { formatJangKeywordsText } from "@/lib/xamxam/jang";
import { inputClass, labelClass } from "./formStyles";

export default function JangPassageFields({
  passage,
  defaultOrder = 1,
}: {
  passage?: XamXamJangPassage;
  defaultOrder?: number;
}) {
  const suffix = passage ? `-${passage.id}` : "-new";

  return (
    <>
      <div>
        <label className={labelClass} htmlFor={`order${suffix}`}>
          Numéro du passage
        </label>
        <input
          id={`order${suffix}`}
          name="order"
          type="number"
          min={1}
          required
          defaultValue={passage?.order ?? defaultOrder}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`audioUrl${suffix}`}>
          Lien audio HTTPS (optionnel)
        </label>
        <input
          id={`audioUrl${suffix}`}
          name="audioUrl"
          type="url"
          defaultValue={passage?.audioUrl ?? ""}
          placeholder="https://…"
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`audioFile${suffix}`}>
          Ou importer un fichier audio (MP3, OGG, WAV, M4A — max 10 Mo)
        </label>
        <input
          id={`audioFile${suffix}`}
          name="audioFile"
          type="file"
          accept="audio/mpeg,audio/ogg,audio/wav,audio/x-wav,audio/mp4,.mp3,.ogg,.wav,.m4a"
          className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-[#f3d27a]/20 file:px-3 file:py-1 file:text-xs file:font-medium file:text-[#8a6420] dark:file:text-[#f3d27a]`}
        />
        {passage?.audioUrl && (
          <label className="mt-2 flex items-center gap-2 text-xs text-[#241d14]/60 dark:text-[#f3e9d2]/60">
            <input
              type="checkbox"
              name="clearAudio"
              className="accent-[#f3d27a]"
            />
            Retirer l’audio actuel
          </label>
        )}
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`arabic${suffix}`}>
          Texte arabe du passage
        </label>
        <textarea
          id={`arabic${suffix}`}
          name="arabic"
          dir="rtl"
          lang="ar"
          required
          rows={2}
          defaultValue={passage?.arabic ?? ""}
          placeholder="نص البيت"
          className={`${inputClass} font-[family-name:var(--font-xamxam-arabic)] text-lg`}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`transliteration${suffix}`}>
          Transcription phonétique (optionnel)
        </label>
        <input
          id={`transliteration${suffix}`}
          name="transliteration"
          defaultValue={passage?.transliteration ?? ""}
          placeholder="Bismi llāhi..."
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`translation${suffix}`}>
          Traduction (français / wolof)
        </label>
        <textarea
          id={`translation${suffix}`}
          name="translation"
          rows={2}
          defaultValue={passage?.translation ?? ""}
          placeholder="Traduction validée du verset"
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`explanation${suffix}`}>
          Explication (optionnel)
        </label>
        <textarea
          id={`explanation${suffix}`}
          name="explanation"
          rows={3}
          defaultValue={passage?.explanation ?? ""}
          placeholder="Sens du verset et contexte, relus par un érudit"
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`keywords${suffix}`}>
          Mots clés — un par ligne au format « mot arabe : sens » (optionnel)
        </label>
        <textarea
          id={`keywords${suffix}`}
          name="keywords"
          dir="auto"
          rows={3}
          defaultValue={passage ? formatJangKeywordsText(passage.keywords) : ""}
          placeholder={"الْحَمْدُ : La louange\nالسَّلَامُ : La paix"}
          className={`${inputClass} font-mono text-xs`}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`quizQuestion${suffix}`}>
          Question de quiz personnalisée (optionnel)
        </label>
        <input
          id={`quizQuestion${suffix}`}
          name="quizQuestion"
          defaultValue={passage?.quizQuestion ?? ""}
          placeholder="Laissez vide pour utiliser la traduction du passage"
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor={`quizOptions${suffix}`}>
          Choix du quiz — une réponse par ligne (optionnel)
        </label>
        <textarea
          id={`quizOptions${suffix}`}
          name="quizOptions"
          rows={3}
          defaultValue={passage?.quizOptions?.join("\n") ?? ""}
          placeholder={"Choix 1\nChoix 2\nChoix 3"}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`quizAnswerNumber${suffix}`}>
          Numéro de la bonne réponse (1, 2, 3…)
        </label>
        <input
          id={`quizAnswerNumber${suffix}`}
          name="quizAnswerNumber"
          type="number"
          min={1}
          defaultValue={
            typeof passage?.quizAnswerIndex === "number"
              ? passage.quizAnswerIndex + 1
              : ""
          }
          placeholder="1"
          className={inputClass}
        />
      </div>
    </>
  );
}
