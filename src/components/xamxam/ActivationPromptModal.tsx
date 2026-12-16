"use client";

import { useEffect, useState } from "react";
import { ensurePushSubscription } from "@/lib/xamxam/push-client";

const DISMISSED_KEY = "majalis-activation-prompt-dismissed";
const LOCATION_KEY = "majalis-location";
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type LocationStatus = "unknown" | "granted" | "prompt" | "denied" | "unsupported";

function canUseNotifications() {
  return Boolean(
    vapidPublicKey &&
      typeof window !== "undefined" &&
      window.isSecureContext &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window
  );
}

export default function ActivationPromptModal() {
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  const [notifNeeded, setNotifNeeded] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifMessage, setNotifMessage] = useState("");
  const [notifDenied, setNotifDenied] = useState(false);

  const [locationStatus, setLocationStatus] = useState<LocationStatus>("unknown");
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function run() {
      try {
        if (window.sessionStorage.getItem(DISMISSED_KEY) === "1") return;
      } catch {
        // ignore storage errors
      }

      let needsNotif = false;
      let denied = false;
      if (canUseNotifications()) {
        try {
          const registration = await navigator.serviceWorker.register("/xamxam-sw.js", {
            scope: "/xamxam/",
          });
          const sub = await registration.pushManager.getSubscription();
          needsNotif = !sub;
          denied = Notification.permission === "denied";
        } catch {
          needsNotif = true;
          denied = typeof Notification !== "undefined" && Notification.permission === "denied";
        }
      }

      let locStatus: LocationStatus = "unsupported";
      if ("geolocation" in navigator) {
        try {
          if (navigator.permissions?.query) {
            const p = await navigator.permissions.query({ name: "geolocation" as PermissionName });
            locStatus = p.state as LocationStatus;
            // Listen for changes while modal is open
            p.onchange = () => {
              if (active) setLocationStatus(p.state as LocationStatus);
            };
          } else {
            // Fallback: if we already stored a location, consider granted enough
            const stored = window.localStorage.getItem(LOCATION_KEY);
            locStatus = stored ? "granted" : "prompt";
          }
        } catch {
          const stored = window.localStorage.getItem(LOCATION_KEY);
          locStatus = stored ? "granted" : "prompt";
        }
      }

      if (!active) return;
      setNotifNeeded(needsNotif);
      setNotifDenied(denied);
      setLocationStatus(locStatus);

      const needsLocation = locStatus === "prompt";
      if (needsNotif || needsLocation) {
        setOpen(true);
      }
    }

    run().finally(() => {
      if (active) setChecking(false);
    });

    return () => {
      active = false;
    };
  }, []);

  function dismiss() {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  }

  async function enableNotifications() {
    setNotifBusy(true);
    setNotifMessage("");
    try {
      await ensurePushSubscription();
      setNotifNeeded(false);
      setNotifDenied(false);
      setNotifMessage("Notifications activées.");
    } catch (error) {
      const denied = typeof Notification !== "undefined" && Notification.permission === "denied";
      setNotifDenied(denied);
      setNotifMessage(
        error instanceof Error ? error.message : "Impossible d’activer les notifications."
      );
    } finally {
      setNotifBusy(false);
    }
  }

  function requestLocation() {
    if (!("geolocation" in navigator)) {
      setLocationStatus("unsupported");
      return;
    }
    setLocationBusy(true);
    setLocationMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        try {
          window.localStorage.setItem(
            LOCATION_KEY,
            JSON.stringify({
              latitude: coords.latitude,
              longitude: coords.longitude,
              savedAt: Date.now(),
            })
          );
        } catch {
          // ignore
        }
        window.dispatchEvent(
          new CustomEvent("majalis:location-updated", {
            detail: { latitude: coords.latitude, longitude: coords.longitude },
          })
        );
        setLocationStatus("granted");
        setLocationMessage("Localisation activée.");
        setLocationBusy(false);
      },
      (error) => {
        const msg =
          error.code === error.PERMISSION_DENIED
            ? "Autorisation de localisation refusée. Vous pouvez l’activer dans les réglages du navigateur."
            : "Impossible d’obtenir votre position. Réessayez.";
        setLocationMessage(msg);
        if (error.code === error.PERMISSION_DENIED) setLocationStatus("denied");
        setLocationBusy(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 }
    );
  }

  if (checking || !open) return null;

  const showNotif = notifNeeded;
  const showLocation = locationStatus === "prompt" || locationStatus === "denied";
  if (!showNotif && !showLocation) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activation-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#8a6420]/20 bg-[#faf6ec] p-5 shadow-2xl dark:border-[#e8c87a]/20 dark:bg-[#1b1710]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
              Majalis
            </p>
            <h2
              id="activation-modal-title"
              className="mt-2 font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f4ecd8]"
            >
              Activer les services
            </h2>
            <p className="mt-2 text-sm text-[#241d14]/65 dark:text-[#f4ecd8]/60">
              Pour profiter pleinement de Majalis, activez les notifications et la localisation.
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Fermer"
            className="rounded-full px-2 py-1 text-xl leading-none text-[#241d14]/50 hover:bg-[#8a6420]/10 dark:text-[#f4ecd8]/50 dark:hover:bg-[#e8c87a]/10"
          >
            ×
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {showNotif && (
            <div className="rounded-2xl border border-[#8a6420]/15 bg-[#8a6420]/[0.04] p-4 dark:border-[#e8c87a]/15 dark:bg-white/[0.03]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-lg" aria-hidden="true">🔔</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#241d14] dark:text-[#f4ecd8]">Notifications</p>
                  <p className="mt-1 text-xs text-[#241d14]/60 dark:text-[#f4ecd8]/55">
                    {notifDenied
                      ? "Les notifications sont bloquées. Autorisez-les dans les réglages du navigateur, puis réessayez."
                      : "Recevez les annonces et rappels importants, même quand l’app est fermée."}
                  </p>
                  {notifMessage && (
                    <p className="mt-2 text-xs text-[#8a6420] dark:text-[#e8c87a]">{notifMessage}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={enableNotifications}
                  disabled={notifBusy || !notifNeeded}
                  className="shrink-0 rounded-full bg-gradient-to-r from-[#f3dd9f] via-[#e8c87a] to-[#c9a24a] px-4 py-2 text-xs font-semibold text-[#241d14] disabled:cursor-wait disabled:opacity-60"
                >
                  {notifBusy ? "Activation…" : notifDenied ? "Réessayer" : "Activer"}
                </button>
              </div>
            </div>
          )}

          {showLocation && (
            <div className="rounded-2xl border border-[#8a6420]/15 bg-[#8a6420]/[0.04] p-4 dark:border-[#e8c87a]/15 dark:bg-white/[0.03]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-lg" aria-hidden="true">📍</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#241d14] dark:text-[#f4ecd8]">Localisation</p>
                  <p className="mt-1 text-xs text-[#241d14]/60 dark:text-[#f4ecd8]/55">
                    {locationStatus === "denied"
                      ? "La localisation est bloquée. Autorisez-la dans les réglages du navigateur pour les horaires de prière et la Qibla."
                      : "Permet de calculer les horaires de prière et la direction de la Qibla pour votre position."}
                  </p>
                  {locationMessage && (
                    <p className="mt-2 text-xs text-[#8a6420] dark:text-[#e8c87a]">{locationMessage}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={requestLocation}
                  disabled={locationBusy}
                  className="shrink-0 rounded-full border border-[#8a6420]/25 px-4 py-2 text-xs font-semibold text-[#8a6420] hover:bg-[#8a6420]/[0.08] disabled:cursor-wait disabled:opacity-60 dark:border-[#e8c87a]/25 dark:text-[#e8c87a] dark:hover:bg-[#e8c87a]/[0.08]"
                >
                  {locationBusy ? "Demande…" : locationStatus === "denied" ? "Réessayer" : "Autoriser"}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#241d14]/45 dark:text-[#f4ecd8]/40">
            Vous pourrez modifier ces choix plus tard.
          </p>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-full px-4 py-2 text-xs font-medium text-[#241d14]/70 hover:bg-[#8a6420]/[0.08] dark:text-[#f4ecd8]/65 dark:hover:bg-[#e8c87a]/[0.08]"
          >
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
}
