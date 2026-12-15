"use client";

import { useEffect, useState } from "react";
import { ensurePushSubscription } from "@/lib/xamxam/push-client";

const DISMISSED_KEY = "majalis-push-prompt-dismissed";
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export default function PushNotificationPrompt() {
  const [visible, setVisible] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (
      !vapidPublicKey ||
      !window.isSecureContext ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      return;
    }

    let active = true;
    let dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch (error) {
      console.warn("[xamxam push prompt] Session storage is unavailable.", error);
    }

    if (!dismissed) {
      navigator.serviceWorker
        .register("/xamxam-sw.js", { scope: "/xamxam/" })
        .then((registration) => registration.pushManager.getSubscription())
        .then((subscription) => {
          if (!active || subscription) return;
          setPermissionDenied(Notification.permission === "denied");
          setVisible(true);
        })
        .catch((error) => {
          console.error("[xamxam push prompt] Could not check subscription.", error);
          if (active) {
            setMessage("Impossible de vérifier l’abonnement aux notifications.");
            setVisible(true);
          }
        });
    }

    return () => {
      active = false;
    };
  }, []);

  function dismiss() {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch (error) {
      console.warn("[xamxam push prompt] Could not save dismissal.", error);
    }
    setVisible(false);
  }

  async function enableNotifications() {
    setBusy(true);
    setMessage("");
    try {
      await ensurePushSubscription();
      setVisible(false);
    } catch (error) {
      setPermissionDenied(Notification.permission === "denied");
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’activer les notifications."
      );
    } finally {
      setBusy(false);
    }
  }

  if (!visible) return null;

  return (
    <aside
      aria-labelledby="push-prompt-title"
      aria-live="polite"
      className="fixed inset-x-4 bottom-24 z-[80] mx-auto max-w-lg rounded-2xl border border-[#8a6420]/25 bg-[#faf6ec]/95 p-4 shadow-xl backdrop-blur dark:border-[#e8c87a]/20 dark:bg-[#1b1710]/95 sm:bottom-6"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8a6420]/10 text-lg text-[#8a6420] dark:bg-[#e8c87a]/10 dark:text-[#e8c87a]"
        >
          ✦
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id="push-prompt-title"
            className="text-sm font-semibold text-[#241d14] dark:text-[#f4ecd8]"
          >
            {permissionDenied
              ? "Notifications bloquées"
              : "Restez informé avec Majalis"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#241d14]/65 dark:text-[#f4ecd8]/60">
            {permissionDenied
              ? "Autorisez les notifications dans les réglages de votre navigateur ou appareil, puis réessayez."
              : "Activez les notifications pour recevoir les annonces et les rappels, même lorsque Majalis est fermé."}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="rounded-full px-2 py-1 text-lg leading-none text-[#241d14]/50 hover:bg-[#8a6420]/10 dark:text-[#f4ecd8]/50 dark:hover:bg-[#e8c87a]/10"
        >
          ×
        </button>
      </div>

      <p className="mt-2 pl-[3.25rem] text-[11px] text-[#241d14]/50 dark:text-[#f4ecd8]/45">
        Sur iPhone/iPad, ouvrez Majalis depuis l’écran d’accueil après
        l’installation avec Safari.
      </p>

      {message && (
        <p role="alert" className="mt-2 pl-[3.25rem] text-xs text-amber-800 dark:text-amber-300">
          {message}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2 pl-[3.25rem]">
        <button
          type="button"
          disabled={busy}
          onClick={enableNotifications}
          className="rounded-full bg-gradient-to-r from-[#f3dd9f] via-[#e8c87a] to-[#c9a24a] px-4 py-2 text-xs font-semibold text-[#241d14] disabled:cursor-wait disabled:opacity-60"
        >
          {busy
            ? "Activation…"
            : permissionDenied
              ? "Réessayer"
              : "Activer les notifications"}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-full border border-[#8a6420]/20 px-4 py-2 text-xs font-medium text-[#241d14]/70 hover:border-[#8a6420]/40 dark:border-[#e8c87a]/15 dark:text-[#f4ecd8]/65 dark:hover:border-[#e8c87a]/35"
        >
          Plus tard
        </button>
      </div>
    </aside>
  );
}
