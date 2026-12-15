"use client";

import Link from "next/link";
import EventImage from "@/components/xamxam/EventImage";
import {
  daysUntil,
  formatEventDate,
  hijriToday,
  upcomingEvents,
  type IslamicEvent,
} from "@/lib/xamxam/calendar";

export default function IslamicCalendar({
  adminEvents = [],
}: {
  adminEvents?: IslamicEvent[];
}) {
  const today = new Date();
  const events = [...upcomingEvents(today), ...adminEvents]
    .filter((event) => daysUntil(event.date, today) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nearestEvent = events[0] ?? null;
  const days = nearestEvent ? daysUntil(nearestEvent.date, today) : null;
  const remainingEvents = events.slice(1, 5);

  return (
    <section className="kx-panel rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
          Échéancier islamique
        </p>
        <p className="text-xs text-[#241d14]/65 dark:text-[#f4ecd8]/55" suppressHydrationWarning>
          {hijriToday(today)}
        </p>
      </div>

      <div
        className={`mt-4 grid gap-5 ${
          nearestEvent?.imageUrl
            ? "md:grid-cols-[minmax(0,1fr)_180px] md:items-center"
            : ""
        }`}
      >
        <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-end">
          <div className="flex min-w-0 items-end gap-3">
            <p
              className="font-[family-name:var(--font-xamxam-display)] text-5xl font-semibold leading-none text-[#8a6420] dark:text-[#e8c87a]"
              suppressHydrationWarning
            >
              {days !== null ? `J-${days}` : "—"}
            </p>
            <div className="min-w-0 pb-0.5">
              <p className="text-xs text-[#241d14]/60 dark:text-[#f4ecd8]/50">
                {nearestEvent ? "Prochain événement" : "Aucun événement à venir"}
              </p>
              {nearestEvent && (
                <>
                  <p className="mt-0.5 max-w-[16rem] truncate text-sm font-semibold text-[#241d14] dark:text-[#f4ecd8]">
                    {nearestEvent.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#241d14]/60 dark:text-[#f4ecd8]/50" suppressHydrationWarning>
                    {formatEventDate(nearestEvent.date)}
                    {nearestEvent.hijri ? ` · ${nearestEvent.hijri}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-[#241d14]/60 dark:text-[#f4ecd8]/50">
                    {nearestEvent.location}
                  </p>
                </>
              )}
            </div>
          </div>
          <Link
            href="/xamxam/agenda"
            className="w-fit shrink-0 rounded-full border border-[#8a6420]/30 px-4 py-2 text-xs font-medium text-[#8a6420] transition-colors hover:border-[#8a6420]/60 dark:border-[#e8c87a]/25 dark:text-[#e8c87a] dark:hover:border-[#e8c87a]/60"
          >
            Voir l&apos;agenda →
          </Link>
        </div>
        {nearestEvent?.imageUrl && (
          <div className="mx-auto aspect-[4/5] w-full max-w-[220px] overflow-hidden rounded-2xl border border-[#8a6420]/20 bg-white/70 p-1.5 shadow-sm dark:border-[#e8c87a]/15 dark:bg-black/20 md:mx-0 md:max-w-[180px]">
            <EventImage
              imageUrl={nearestEvent.imageUrl}
              alt={`Image de ${nearestEvent.title}`}
              className="h-full w-full rounded-xl object-contain"
            />
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {remainingEvents.map((event) => (
          <Link
            key={event.id}
            href="/xamxam/agenda"
            className="rounded-xl border border-[#8a6420]/15 bg-black/[0.02] px-3 py-2 transition-colors hover:border-[#8a6420]/40 dark:border-[#e8c87a]/10 dark:bg-white/[0.03] dark:hover:border-[#e8c87a]/35"
          >
            <p className="text-[10px] uppercase tracking-wide text-[#8a6420] dark:text-[#e8c87a]/80">
              {event.hijri}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-[#241d14] dark:text-[#f4ecd8]">
              {event.title}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
