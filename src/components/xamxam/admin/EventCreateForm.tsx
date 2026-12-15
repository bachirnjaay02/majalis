"use client";

import { upload } from "@vercel/blob/client";
import Link from "next/link";
import {
  startTransition,
  useActionState,
  useState,
  type FormEvent,
} from "react";
import {
  createXamXamEvent,
  updateXamXamEvent,
} from "@/app/xamxam/admin/actions";
import EventImage from "@/components/xamxam/EventImage";
import type { IslamicEvent } from "@/lib/xamxam/calendar";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/xamxam/admin/formStyles";

type EventActionState = {
  status: "idle" | "success" | "warning" | "error";
  message: string;
};

const initialState: EventActionState = { status: "idle", message: "" };

export default function EventCreateForm({ event }: { event?: IslamicEvent }) {
  const action = event
    ? updateXamXamEvent.bind(null, event.id)
    : createXamXamEvent;
  const [state, formAction, pending] = useActionState(
    action,
    initialState
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError("");

    const formData = new FormData(event.currentTarget);
    const image = formData.get("image");
    formData.delete("image");

    if (image instanceof File && image.size > 0) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/avif",
      ];
      if (!allowedTypes.includes(image.type)) {
        setUploadError("Choisis une image JPEG, PNG, WebP ou AVIF.");
        return;
      }
      if (image.size > 5 * 1024 * 1024) {
        setUploadError("L’image ne doit pas dépasser 5 Mo.");
        return;
      }

      setUploading(true);
      try {
        const extensionByType: Record<string, string> = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
          "image/avif": "avif",
        };
        const blob = await upload(
          `xamxam/events/event-image.${extensionByType[image.type]}`,
          image,
          {
            access: "public",
            contentType: image.type,
            handleUploadUrl: "/api/xamxam/events/upload",
          }
        );
        formData.set("imageUrl", blob.url);
        formData.delete("removeImage");
      } catch (error) {
        setUploadError(
          error instanceof Error
            ? error.message
            : "Le téléversement de l’image a échoué."
        );
        return;
      } finally {
        setUploading(false);
      }
    }

    startTransition(() => formAction(formData));
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#f3d27a]/12 bg-[#241d14]/[0.03] p-5 dark:bg-white/[0.03] sm:grid-cols-2"
    >
      <input type="hidden" name="imageUrl" value={event?.imageUrl ?? ""} readOnly />
      <div>
        <label className={labelClass} htmlFor="title">
          Nom de l’événement
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={160}
          defaultValue={event?.title}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="arabicTitle">
          Nom en arabe (optionnel)
        </label>
        <input
          id="arabicTitle"
          name="arabicTitle"
          maxLength={160}
          defaultValue={event?.arabicTitle}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="type">
          Catégorie
        </label>
        <select
          id="type"
          name="type"
          required
          className={inputClass}
          defaultValue={event?.type ?? "evenement"}
        >
          <option value="magal">Magal</option>
          <option value="ramadan">Ramadan</option>
          <option value="evenement">Événement</option>
        </select>
      </div>
      <div>
        <label className={labelClass} htmlFor="date">
          Date grégorienne
        </label>
        <input
          id="date"
          name="date"
          type="date"
          required
          defaultValue={event?.date}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="hijri">
          Date hégirienne (optionnelle)
        </label>
        <input
          id="hijri"
          name="hijri"
          maxLength={80}
          defaultValue={event?.hijri}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="location">
          Lieu
        </label>
        <input
          id="location"
          name="location"
          required
          maxLength={160}
          defaultValue={event?.location}
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor="image">
          {event ? "Remplacer l’image (optionnel)" : "Image de l’événement (optionnelle)"}
        </label>
        {event?.imageUrl && (
          <div className="mb-3 flex items-center gap-3">
            <EventImage
              imageUrl={event.imageUrl}
              alt={`Image actuelle de ${event.title}`}
              className="h-28 w-20 rounded-lg border border-[#8a6420]/15 bg-white/70 p-1 object-contain dark:border-[#e8c87a]/15 dark:bg-black/20"
            />
            <label className="flex items-center gap-2 text-xs text-[#241d14]/70 dark:text-[#f3e9d2]/70">
              <input
                type="checkbox"
                name="removeImage"
                className="accent-[#8a6420]"
              />
              Retirer l’image actuelle
            </label>
          </div>
        )}
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className={inputClass}
        />
        <p className="mt-1 text-[11px] text-[#241d14]/45 dark:text-[#f3e9d2]/45">
          JPEG, PNG, WebP ou AVIF · 5 Mo maximum
        </p>
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass} htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          required
          maxLength={2000}
          defaultValue={event?.description}
          className={inputClass}
        />
      </div>
      <label className="flex items-start gap-2 text-sm text-[#241d14]/70 dark:text-[#f3e9d2]/70 sm:col-span-2">
        <input
          type="checkbox"
          name="provisional"
          defaultChecked={event?.provisional ?? false}
          className="mt-0.5 accent-[#8a6420]"
        />
        Date prévisionnelle, à confirmer
      </label>
      {!event && (
        <label className="flex items-start gap-2 text-sm text-[#241d14]/70 dark:text-[#f3e9d2]/70 sm:col-span-2">
          <input
            type="checkbox"
            name="sendNotification"
            className="mt-0.5 accent-[#8a6420]"
          />
          Envoyer une notification push maintenant aux appareils abonnés
        </label>
      )}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending || uploading}
          className={primaryButtonClass}
        >
          {uploading
            ? "Envoi de l’image…"
            : pending
              ? "Enregistrement…"
              : event
                ? "Enregistrer les modifications"
                : "Ajouter l’événement"}
        </button>
        {event && (
          <Link
            href="/xamxam/admin/events"
            className="ml-3 inline-block rounded-xl border border-[#f3d27a]/20 px-4 py-2.5 text-sm font-medium text-[#241d14] hover:border-[#f3d27a]/40 dark:text-[#f3e9d2]"
          >
            Annuler
          </Link>
        )}
        {uploadError && (
          <p role="alert" className="mt-3 text-sm text-amber-800 dark:text-amber-300">
            {uploadError}
          </p>
        )}
        {state.message && (
          <p
            role={state.status === "error" || state.status === "warning" ? "alert" : "status"}
            className={`mt-3 text-sm ${
              state.status === "error" || state.status === "warning"
                ? "text-amber-800 dark:text-amber-300"
                : "text-green-800 dark:text-green-300"
            }`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
