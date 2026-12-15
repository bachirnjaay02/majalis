"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
} from "adhan";

type Position = { latitude: number; longitude: number };
type PrayerEntry = { key: string; label: string; time: Date };
type CompassEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };
type OrientationConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

const prayerNames: Record<string, string> = {
  fajr: "Fajr",
  sunrise: "Lever du soleil",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};

function getTimes(position: Position, date: Date): PrayerEntry[] {
  const coordinates = new Coordinates(position.latitude, position.longitude);
  const parameters = CalculationMethod.MuslimWorldLeague();
  parameters.madhab = Madhab.Shafi;
  const times = new PrayerTimes(coordinates, date, parameters);

  return [
    { key: "fajr", label: prayerNames.fajr, time: times.fajr },
    { key: "sunrise", label: prayerNames.sunrise, time: times.sunrise },
    { key: "dhuhr", label: prayerNames.dhuhr, time: times.dhuhr },
    { key: "asr", label: prayerNames.asr, time: times.asr },
    { key: "maghrib", label: prayerNames.maghrib, time: times.maghrib },
    { key: "isha", label: prayerNames.isha, time: times.isha },
  ];
}

function formatTime(date: Date) {
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function getCountdown(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function PrayerQiblaPanel() {
  const [position, setPosition] = useState<Position | null>(null);
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [compassEnabled, setCompassEnabled] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  const [compassError, setCompassError] = useState("");

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!compassEnabled) return;

    const updateHeading = (event: DeviceOrientationEvent) => {
      const compassEvent = event as CompassEvent;
      const degrees =
        typeof compassEvent.webkitCompassHeading === "number"
          ? compassEvent.webkitCompassHeading
          : event.alpha === null
            ? null
            : (360 - event.alpha) % 360;
      if (degrees !== null && Number.isFinite(degrees)) setHeading(degrees);
    };

    window.addEventListener("deviceorientation", updateHeading);
    return () => window.removeEventListener("deviceorientation", updateHeading);
  }, [compassEnabled]);

  const prayerSchedule = useMemo(() => {
    if (!position || !now) return null;

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayTimes = getTimes(position, today);
    const nextPrayer = todayTimes.find(
      (prayer) => prayer.key !== "sunrise" && prayer.time > now
    );
    if (nextPrayer) return { times: todayTimes, nextPrayer };

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowFajr = getTimes(position, tomorrow)[0];
    return { times: todayTimes, nextPrayer: tomorrowFajr };
  }, [position, now]);

  const qiblaBearing = useMemo(() => {
    if (!position) return null;
    return Qibla(new Coordinates(position.latitude, position.longitude));
  }, [position]);

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationError("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }

    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ latitude: coords.latitude, longitude: coords.longitude });
        setLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "Autorisez la localisation dans votre navigateur pour calculer les horaires et la Qibla."
            : error.code === error.TIMEOUT
              ? "La localisation a pris trop de temps. Réessayez ou vérifiez les réglages de votre appareil."
              : "Impossible d’obtenir votre position. Vérifiez les réglages de votre appareil."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 }
    );
  }

  async function enableCompass() {
    setCompassError("");
    if (!("DeviceOrientationEvent" in window)) {
      setCompassError("La boussole n’est pas prise en charge par cet appareil.");
      return;
    }

    const orientationApi = DeviceOrientationEvent as OrientationConstructor;
    if (orientationApi.requestPermission) {
      try {
        const permission = await orientationApi.requestPermission();
        if (permission !== "granted") {
          setCompassError("L’accès aux capteurs d’orientation a été refusé.");
          return;
        }
      } catch {
        setCompassError("Impossible d’activer la boussole. Vérifiez les permissions du navigateur.");
        return;
      }
    }

    setCompassEnabled(true);
  }

  const nextPrayer = prayerSchedule?.nextPrayer;
  const countdown =
    now && nextPrayer ? getCountdown(nextPrayer.time.getTime() - now.getTime()) : null;

  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="kx-panel rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
              Horaires locaux
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f4ecd8]">
              Les prières du jour
            </h2>
          </div>
          <button
            type="button"
            onClick={requestLocation}
            disabled={locating}
            className="rounded-full border border-[#8a6420]/30 px-4 py-2 text-xs font-medium text-[#241d14] transition-colors hover:border-[#8a6420]/60 disabled:opacity-60 dark:border-[#e8c87a]/25 dark:text-[#f4ecd8] dark:hover:border-[#e8c87a]/50"
          >
            {locating ? "Localisation…" : position ? "Actualiser" : "Utiliser ma position"}
          </button>
        </div>

        {locationError && (
          <p role="alert" className="mt-4 rounded-xl border border-red-500/25 bg-red-500/5 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {locationError}
          </p>
        )}

        {!position ? (
          <p className="mt-8 rounded-2xl border border-[#8a6420]/15 bg-[#8a6420]/5 p-4 text-sm text-[#241d14]/65 dark:border-[#e8c87a]/15 dark:bg-white/[0.03] dark:text-[#f4ecd8]/60">
            Autorisez la localisation pour obtenir les horaires calculés pour votre position. Les coordonnées restent dans cette session et ne sont pas envoyées à Majalis.
          </p>
        ) : (
          <>
            <p className="mt-2 text-xs text-[#241d14]/50 dark:text-[#f4ecd8]/45">
              {position.latitude.toFixed(3)}, {position.longitude.toFixed(3)}
              {now ? ` · ${now.toLocaleDateString("fr-FR", { dateStyle: "long" })}` : ""}
            </p>
            {nextPrayer && countdown && (
              <div className="mt-5 rounded-2xl bg-gradient-to-r from-[#f3dd9f]/45 to-[#c9a24a]/15 p-4 dark:from-[#e8c87a]/10 dark:to-[#c9973a]/5">
                <p className="text-xs text-[#241d14]/60 dark:text-[#f4ecd8]/60">
                  Prochaine prière · {nextPrayer.label} à {formatTime(nextPrayer.time)}
                </p>
                <p className="mt-1 font-mono text-3xl font-semibold tracking-wider text-[#8a6420] dark:text-[#e8c87a]">
                  {countdown}
                </p>
              </div>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {prayerSchedule?.times.map((prayer) => {
                const isNext = prayer.key === nextPrayer?.key;
                return (
                  <div
                    key={prayer.key}
                    className={`rounded-2xl border px-3 py-3 ${
                      isNext
                        ? "border-[#8a6420]/40 bg-[#8a6420]/10 dark:border-[#e8c87a]/40 dark:bg-[#e8c87a]/10"
                        : "border-[#8a6420]/15 bg-black/[0.02] dark:border-[#e8c87a]/10 dark:bg-white/[0.02]"
                    }`}
                  >
                    <p className="text-xs text-[#241d14]/55 dark:text-[#f4ecd8]/50">{prayer.label}</p>
                    <p className="mt-1 text-lg font-semibold text-[#241d14] dark:text-[#f4ecd8]">
                      {formatTime(prayer.time)}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-[#241d14]/45 dark:text-[#f4ecd8]/40">
              Calcul Muslim World League, école juridique Chafiite. Les horaires peuvent différer de ceux de votre mosquée.
            </p>
          </>
        )}
      </section>

      <section className="kx-panel rounded-3xl p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
              Direction de la prière
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f4ecd8]">
              Qibla
            </h2>
          </div>
          {qiblaBearing !== null && (
            <span className="rounded-full bg-[#8a6420]/10 px-3 py-1.5 text-sm font-semibold text-[#8a6420] dark:bg-[#e8c87a]/10 dark:text-[#e8c87a]">
              {Math.round(qiblaBearing)}° N
            </span>
          )}
        </div>

        {qiblaBearing === null ? (
          <p className="mt-8 rounded-2xl border border-[#8a6420]/15 bg-[#8a6420]/5 p-4 text-sm text-[#241d14]/65 dark:border-[#e8c87a]/15 dark:bg-white/[0.03] dark:text-[#f4ecd8]/60">
            Votre position est nécessaire pour calculer la direction de la Kaaba.
          </p>
        ) : (
          <>
            <div className="mx-auto my-6 flex h-56 w-56 items-center justify-center rounded-full border border-[#8a6420]/25 bg-[#8a6420]/5 dark:border-[#e8c87a]/20 dark:bg-white/[0.02]">
              <div
                className="relative flex h-48 w-48 items-center justify-center rounded-full border border-[#8a6420]/15 transition-transform duration-300 dark:border-[#e8c87a]/10"
                style={{ transform: `rotate(-${heading ?? 0}deg)` }}
              >
                <span className="absolute top-2 text-xs font-bold text-red-500">N</span>
                <span className="absolute right-3 text-xs text-[#241d14]/55 dark:text-[#f4ecd8]/55">E</span>
                <span className="absolute bottom-2 text-xs text-[#241d14]/55 dark:text-[#f4ecd8]/55">S</span>
                <span className="absolute left-3 text-xs text-[#241d14]/55 dark:text-[#f4ecd8]/55">O</span>
                <div
                  aria-label={`Aiguille orientée à ${Math.round(qiblaBearing)} degrés`}
                  className="absolute top-5 h-[76px] w-1.5 origin-bottom rounded-full bg-[#c9973a] shadow-[0_0_16px_rgba(201,151,58,0.5)]"
                  style={{ transform: `rotate(${qiblaBearing}deg)` }}
                >
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-lg text-[#8a6420] dark:text-[#e8c87a]">◆</span>
                </div>
                <span className="z-10 h-3 w-3 rounded-full border-2 border-[#faf6ec] bg-[#8a6420] dark:border-[#0c0c0a] dark:bg-[#e8c87a]" />
              </div>
            </div>
            <div className="text-center">
              <button
                type="button"
                onClick={() => void enableCompass()}
                aria-pressed={compassEnabled}
                className="rounded-full border border-[#8a6420]/30 px-4 py-2 text-xs font-medium text-[#241d14] transition-colors hover:border-[#8a6420]/60 dark:border-[#e8c87a]/25 dark:text-[#f4ecd8] dark:hover:border-[#e8c87a]/50"
              >
                {compassEnabled ? "Boussole activée" : "Activer la boussole"}
              </button>
              <p className="mt-2 text-xs text-[#241d14]/50 dark:text-[#f4ecd8]/45">
                {heading === null
                  ? "L’angle indique la direction depuis le nord. Activez le capteur pour orienter l’aiguille."
                  : "Tournez votre appareil jusqu’à ce que l’aiguille pointe vers le haut."}
              </p>
              {compassError && (
                <p role="alert" className="mt-2 text-xs text-red-700 dark:text-red-300">
                  {compassError}
                </p>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
