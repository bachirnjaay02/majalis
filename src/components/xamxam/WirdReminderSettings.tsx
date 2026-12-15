"use client";

import { useEffect, useState } from "react";
import { ensurePushSubscription } from "@/lib/xamxam/push-client";

type WirdOption = { id: string; title: string };
type ReminderStatus = { wirdId: string; time: string; timeZone: string };

function isReminderStatus(value: unknown): value is { reminder: ReminderStatus | null } {
  if (!value || typeof value !== "object" || !("reminder" in value)) return false;
  const reminder = value.reminder;
  return (
    reminder === null ||
    (typeof reminder === "object" &&
      reminder !== null &&
      "wirdId" in reminder &&
      typeof reminder.wirdId === "string" &&
      "time" in reminder &&
      typeof reminder.time === "string" &&
      "timeZone" in reminder &&
      typeof reminder.timeZone === "string")
  );
}

async function responseError(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === "object" && "error" in data && typeof data.error === "string") {
      return data.error;
    }
  } catch {
    return "La demande n’a pas abouti.";
  }
  return "La demande n’a pas abouti.";
}

export default function WirdReminderSettings({
  wirds,
}: {
  wirds: WirdOption[];
}) {
  const [wirdId, setWirdId] = useState(wirds[0]?.id ?? "");
  const [time, setTime] = useState("08:00");
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let activeEffect = true;

    async function loadReminder() {
      if (!("serviceWorker" in navigator)) return;
      const registration = await navigator.serviceWorker.getRegistration("/xamxam/");
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) return;

      const response = await fetch("/api/xamxam/push/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "status",
          endpoint: subscription.endpoint,
        }),
      });
      if (!response.ok) throw new Error(await responseError(response));

      const data: unknown = await response.json();
      if (!isReminderStatus(data) || !data.reminder || !activeEffect) return;
      setWirdId(data.reminder.wirdId);
      setTime(data.reminder.time);
      setActive(true);
    }

    loadReminder().catch((error: unknown) => {
      if (activeEffect) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Impossible de charger le rappel."
        );
      }
    });

    return () => {
      activeEffect = false;
    };
  }, []);

  async function saveReminder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const subscription = await ensurePushSubscription();
      const response = await fetch("/api/xamxam/push/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          endpoint: subscription.endpoint,
          wirdId,
          time,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setActive(true);
      setMessage("Rappel quotidien enregistré sur cet appareil.");
      setOpen(false);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Impossible d’enregistrer le rappel."
      );
    } finally {
      setBusy(false);
    }
  }

  async function disableReminder() {
    setBusy(true);
    setMessage("");

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        setActive(false);
        setMessage("Aucun abonnement de notification n’est actif sur cet appareil.");
        return;
      }

      const response = await fetch("/api/xamxam/push/reminders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setActive(false);
      setMessage("Rappel quotidien désactivé. Les autres notifications restent actives.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Impossible de désactiver le rappel."
      );
    } finally {
      setBusy(false);
    }
  }

  if (wirds.length === 0) return null;

  return (
    <div className="mx-auto mt-4 w-full max-w-[540px]">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#f3d27a]/30 bg-[#241d14] px-4 py-3 text-left text-[#f3e9d2] shadow-sm transition-colors hover:bg-[#30271b]"
      >
        <span>
          <span className="block text-sm font-semibold">
            {active ? "Rappel quotidien activé" : "Me rappeler"}
          </span>
          <span className="mt-0.5 block text-xs text-[#f3e9d2]/70">
            Recevoir un rappel du Wird même si Majalis est fermé
          </span>
        </span>
        <span aria-hidden="true" className="text-xl">🔔</span>
      </button>
      <p role="status" aria-live="polite" className="mt-2 min-h-5 text-xs text-[#8a6420] dark:text-[#f3d27a]">
        {message}
      </p>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-5">
          <button
            type="button"
            aria-label="Fermer les réglages du rappel"
            onClick={() => setOpen(false)}
            className="absolute inset-0"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="wird-reminder-title"
            className="relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-[#fffdf8] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 text-[#241d14] shadow-2xl sm:rounded-[28px] sm:p-7"
          >
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-[#e7dfd1] sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="wird-reminder-title" className="font-[family-name:var(--font-xamxam-display)] text-xl font-semibold">
                  Me rappeler
                </h2>
                <p className="mt-1 text-sm text-[#241d14]/60">
                  Choisissez le Wird et l’heure locale du rappel quotidien.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3ead9] text-lg text-[#8a6420]"
              >
                ×
              </button>
            </div>
            <p className="mt-4 rounded-xl bg-[#f8f2e6] p-3 text-xs leading-relaxed text-[#241d14]/65">
              Après autorisation des notifications, le rappel sera envoyé même si
              l’application n’est pas ouverte.
            </p>
            <form onSubmit={saveReminder} className="mt-5 space-y-4">
              <label className="block text-xs font-semibold text-[#8a6420]">
                Wird à réciter
                <select
                  value={wirdId}
                  onChange={(event) => setWirdId(event.target.value)}
                  required
                  className="mt-1.5 w-full rounded-xl border border-[#8a6420]/20 bg-white px-3 py-3 text-sm text-[#241d14] outline-none focus:border-[#c9973a]"
                >
                  {wirds.map((wird) => (
                    <option key={wird.id} value={wird.id}>
                      {wird.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-[#8a6420]">
                Heure locale
                <input
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  required
                  className="mt-1.5 w-full rounded-xl border border-[#8a6420]/20 bg-white px-3 py-3 text-sm text-[#241d14] outline-none focus:border-[#c9973a]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gradient-to-r from-[#f3d27a] to-[#c9973a] px-4 py-3 text-sm font-semibold text-[#241d14] transition-colors hover:brightness-105 disabled:cursor-wait disabled:opacity-60"
              >
                {busy ? "Enregistrement…" : active ? "Enregistrer" : "Activer le rappel"}
              </button>
              {active && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={disableReminder}
                  className="w-full rounded-xl border border-[#8a6420]/25 px-4 py-3 text-sm font-medium text-[#8a6420] disabled:cursor-wait disabled:opacity-60"
                >
                  Désactiver le rappel
                </button>
              )}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
