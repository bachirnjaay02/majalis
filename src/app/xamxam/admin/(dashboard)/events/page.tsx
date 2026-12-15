import { prisma } from "@/lib/prisma";
import Link from "next/link";
import ConfirmDeleteForm from "@/components/xamxam/admin/ConfirmDeleteForm";
import EventCreateForm from "@/components/xamxam/admin/EventCreateForm";
import EventImage from "@/components/xamxam/EventImage";
import {
  dangerButtonClass,
  secondaryButtonClass,
} from "@/components/xamxam/admin/formStyles";
import { eventTypeLabels, formatEventDate } from "@/lib/xamxam/calendar";
import { deleteXamXamEvent } from "../../actions";

export default async function AdminEventsPage() {
  const events = await prisma.xamXamEvent.findMany({
    orderBy: [{ date: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <h1 className="font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f3e9d2]">
        Agenda & événements
      </h1>
      <p className="mt-1 text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
        Ajoute un événement à l’agenda public et, si tu le souhaites, envoie
        immédiatement une notification aux appareils abonnés.
      </p>

      <EventCreateForm />

      <div className="mt-8 space-y-2">
        {events.length === 0 && (
          <p className="text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
            Aucun événement ajouté par l’administration.
          </p>
        )}
        {events.map((event) => (
          <div
            key={event.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f3d27a]/10 bg-[#241d14]/[0.02] px-4 py-3 dark:bg-white/[0.02]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <EventImage
                imageUrl={event.imageUrl}
                alt={`Image de ${event.title}`}
                className="h-20 w-16 shrink-0 rounded-lg border border-[#8a6420]/15 bg-white/70 p-1 object-contain dark:border-[#e8c87a]/15 dark:bg-black/20"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#241d14] dark:text-[#f3e9d2]">
                  {event.title}
                </p>
                <p className="text-xs text-[#241d14]/45 dark:text-[#f3e9d2]/45">
                  {formatEventDate(event.date.toISOString().slice(0, 10))} ·{" "}
                  {eventTypeLabels[event.type]} · {event.location}
                  {event.provisional ? " · Date prévisionnelle" : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/xamxam/admin/events/${event.id}`}
                className={secondaryButtonClass}
              >
                Modifier
              </Link>
              <ConfirmDeleteForm
                action={deleteXamXamEvent.bind(null, event.id)}
                confirmMessage={`Supprimer « ${event.title} » de l’agenda ?`}
              >
                <button className={dangerButtonClass}>Supprimer</button>
              </ConfirmDeleteForm>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
