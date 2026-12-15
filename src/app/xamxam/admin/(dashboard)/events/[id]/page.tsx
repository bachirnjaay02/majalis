import Link from "next/link";
import { notFound } from "next/navigation";
import EventCreateForm from "@/components/xamxam/admin/EventCreateForm";
import { prisma } from "@/lib/prisma";
import type { IslamicEvent } from "@/lib/xamxam/calendar";

export default async function AdminEditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await prisma.xamXamEvent.findUnique({ where: { id } });
  if (!event) notFound();

  const formEvent: IslamicEvent = {
    id: event.id,
    title: event.title,
    arabicTitle: event.arabicTitle ?? "",
    type: event.type,
    date: event.date.toISOString().slice(0, 10),
    hijri: event.hijri ?? "",
    imageUrl: event.imageUrl,
    location: event.location,
    description: event.description,
    provisional: event.provisional,
  };

  return (
    <div>
      <Link
        href="/xamxam/admin/events"
        className="text-xs font-medium text-[#8a6420] hover:text-[#6f4f19] dark:text-[#f3d27a] dark:hover:text-[#f6e2a8]"
      >
        ← Retour aux événements
      </Link>
      <h1 className="mt-3 font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f3e9d2]">
        Modifier l’événement
      </h1>
      <EventCreateForm key={event.updatedAt.toISOString()} event={formEvent} />
    </div>
  );
}
