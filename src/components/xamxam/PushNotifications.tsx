"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ensurePushSubscription } from "@/lib/xamxam/push-client";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function subscribeToPushSupport() {
  return () => {};
}

function getPushSupport() {
  return Boolean(
    vapidPublicKey &&
      window.isSecureContext &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window
  );
}

export default function PushNotifications() {
  const supported = useSyncExternalStore(
    subscribeToPushSupport,
    getPushSupport,
    () => false
  );
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supported) return;

    let active = true;

    navigator.serviceWorker
      .register("/xamxam-sw.js", { scope: "/xamxam/" })
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (active) setSubscribed(Boolean(subscription));
      })
      .catch(() => {
        if (active) setMessage("Impossible d’initialiser les notifications sur cet appareil.");
      });

    return () => {
      active = false;
    };
  }, [supported]);

  async function subscribe() {
    setBusy(true);
    setMessage("");

    try {
      await ensurePushSubscription();
      setSubscribed(true);
      setMessage("Notifications activées sur cet appareil.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’activer les notifications."
      );
    } finally {
      setBusy(false);
    }
  }

  async function unsubscribe() {
    setBusy(true);
    setMessage("");

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        setSubscribed(false);
        setMessage("Aucun abonnement actif sur cet appareil.");
        return;
      }

      const response = await fetch("/api/xamxam/push/subscriptions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      if (!response.ok) {
        throw new Error("La suppression de l’abonnement a échoué.");
      }

      await subscription.unsubscribe();
      setSubscribed(false);
      setMessage("Notifications désactivées sur cet appareil.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de désactiver les notifications."
      );
    } finally {
      setBusy(false);
    }
  }

  if (!vapidPublicKey) {
    return (
      <p className="mt-6 rounded-xl border border-[#8a6420]/15 p-4 text-sm text-[#241d14]/60 dark:text-[#f4ecd8]/60">
        Les notifications push ne sont pas encore configurées.
      </p>
    );
  }

  if (!supported) {
    return (
      <p className="mt-6 rounded-xl border border-[#8a6420]/15 p-4 text-sm text-[#241d14]/60 dark:text-[#f4ecd8]/60">
        Les notifications push ne sont pas prises en charge dans ce navigateur
        ou nécessitent une connexion HTTPS.
      </p>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-[#8a6420]/15 bg-[#8a6420]/5 p-4 dark:border-[#e8c87a]/15 dark:bg-[#e8c87a]/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-[#241d14]/75 dark:text-[#f4ecd8]/70">
          Reçois les annonces d’événements même lorsque Majalis est fermé.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={subscribed ? unsubscribe : subscribe}
          className="rounded-full bg-gradient-to-r from-[#f3dd9f] via-[#e8c87a] to-[#c9a24a] px-4 py-2 text-sm font-semibold text-[#241d14] disabled:cursor-wait disabled:opacity-60"
        >
          {busy
            ? "Un instant…"
            : subscribed
              ? "Désactiver les notifications"
              : "Activer les notifications"}
        </button>
      </div>
      <p aria-live="polite" className="mt-2 text-xs text-[#241d14]/55 dark:text-[#f4ecd8]/50">
        {message}
      </p>
      <p className="mt-1 text-[11px] text-[#241d14]/45 dark:text-[#f4ecd8]/40">
        Sur iPhone et iPad, installe Majalis sur l’écran d’accueil (iOS 16.4+).
      </p>
    </div>
  );
}
