"use client";

import { useActionState } from "react";
import { sendCustomNotification } from "@/app/xamxam/admin/actions";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/xamxam/admin/formStyles";
import { notificationDestinations } from "@/lib/xamxam/notification-destinations";

type ActionState = {
  status: "idle" | "success" | "warning" | "error";
  message: string;
};

const initialState: ActionState = { status: "idle", message: "" };

export default function CustomNotificationForm() {
  const [state, formAction, pending] = useActionState(
    sendCustomNotification,
    initialState
  );

  return (
    <form
      action={formAction}
      className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#f3d27a]/12 bg-[#241d14]/[0.03] p-5 dark:bg-white/[0.03]"
    >
      <div>
        <label className={labelClass} htmlFor="notification-title">
          Titre de la notification
        </label>
        <input
          id="notification-title"
          name="title"
          required
          maxLength={120}
          className={inputClass}
          placeholder="Ex. Nouvelle récitation disponible"
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="notification-body">
          Message
        </label>
        <textarea
          id="notification-body"
          name="body"
          required
          maxLength={240}
          rows={4}
          className={inputClass}
          placeholder="Écris le message à envoyer…"
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="notification-url">
          Page ouverte au toucher
        </label>
        <select
          id="notification-url"
          name="url"
          defaultValue="/xamxam"
          className={inputClass}
        >
          {notificationDestinations.map((destination) => (
            <option key={destination.path} value={destination.path}>
              {destination.label}
            </option>
          ))}
        </select>
      </div>
      <label className="flex items-start gap-2 text-sm text-[#241d14]/70 dark:text-[#f3e9d2]/70">
        <input
          type="checkbox"
          name="confirmSend"
          required
          className="mt-0.5 accent-[#8a6420]"
        />
        J’autorise l’envoi immédiat à tous les appareils ayant activé les notifications.
      </label>
      <div>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Envoi…" : "Envoyer la notification"}
        </button>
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
