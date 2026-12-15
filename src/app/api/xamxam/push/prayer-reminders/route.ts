import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasSameOrigin } from "@/lib/xamxam/same-origin";
import { prayerReminderKeys } from "@/lib/xamxam/prayer-reminders";

export const runtime = "nodejs";

const endpointSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => new URL(value).protocol === "https:", "Endpoint HTTPS requis.");

const scheduleEntrySchema = z.object({
  prayerKey: z.enum(prayerReminderKeys),
  scheduledAt: z
    .string()
    .refine(
      (value) =>
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
        Number.isFinite(Date.parse(value)),
      "Date de prière invalide."
    ),
});

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), endpoint: endpointSchema }),
  z.object({ action: z.literal("disable"), endpoint: endpointSchema }),
  z.object({
    action: z.literal("save"),
    endpoint: endpointSchema,
    timeZone: z.string().min(1).max(100),
    schedule: z.array(scheduleEntrySchema).min(5).max(150),
  }),
]);

async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const parsed = requestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return Response.json({ error: "Paramètres du rappel invalides." }, { status: 400 });
  }

  const subscription = await prisma.xamXamPushSubscription.findUnique({
    where: { endpoint: parsed.data.endpoint },
    select: { id: true },
  });
  if (!subscription) {
    return Response.json(
      { error: "Active d’abord les notifications sur cet appareil." },
      { status: 409 }
    );
  }

  if (parsed.data.action === "status") {
    const reminder = await prisma.xamXamPrayerReminder.findUnique({
      where: { subscriptionId: subscription.id },
      include: {
        schedules: {
          where: { sentAt: null, scheduledAt: { gte: new Date() } },
          orderBy: { scheduledAt: "desc" },
          take: 1,
          select: { scheduledAt: true },
        },
      },
    });

    return Response.json({
      reminder: reminder
        ? {
            enabled: reminder.enabled,
            scheduledThrough: reminder.schedules[0]?.scheduledAt.toISOString() ?? null,
          }
        : null,
    });
  }

  if (parsed.data.action === "disable") {
    const reminder = await prisma.xamXamPrayerReminder.findUnique({
      where: { subscriptionId: subscription.id },
      select: { id: true },
    });
    if (reminder) {
      await prisma.$transaction([
        prisma.xamXamPrayerSchedule.deleteMany({
          where: { reminderId: reminder.id, sentAt: null },
        }),
        prisma.xamXamPrayerReminder.update({
          where: { id: reminder.id },
          data: { enabled: false },
        }),
      ]);
    }
    return Response.json({ reminder: null });
  }

  if (parsed.data.action !== "save") {
    return Response.json({ error: "Action de rappel inconnue." }, { status: 400 });
  }
  const saveRequest = parsed.data;

  if (!isValidTimeZone(saveRequest.timeZone)) {
    return Response.json({ error: "Fuseau horaire invalide." }, { status: 400 });
  }

  const now = Date.now();
  const latestAllowedTime = now + 31 * 24 * 60 * 60 * 1000;
  const scheduleKeys = saveRequest.schedule.map(
    ({ prayerKey, scheduledAt }) => `${prayerKey}:${scheduledAt}`
  );
  if (
    new Set(scheduleKeys).size !== scheduleKeys.length ||
    saveRequest.schedule.some(({ scheduledAt }) => {
      const timestamp = Date.parse(scheduledAt);
      return timestamp <= now || timestamp > latestAllowedTime;
    })
  ) {
    return Response.json(
      { error: "Les horaires doivent être uniques et concerner les 31 prochains jours." },
      { status: 400 }
    );
  }

  const reminder = await prisma.$transaction(async (transaction) => {
    const savedReminder = await transaction.xamXamPrayerReminder.upsert({
      where: { subscriptionId: subscription.id },
      create: {
        subscriptionId: subscription.id,
        timeZone: saveRequest.timeZone,
      },
      update: {
        timeZone: saveRequest.timeZone,
        enabled: true,
      },
      select: { id: true },
    });

    await transaction.xamXamPrayerSchedule.deleteMany({
      where: { reminderId: savedReminder.id, sentAt: null },
    });
    await transaction.xamXamPrayerSchedule.createMany({
      data: saveRequest.schedule.map(({ prayerKey, scheduledAt }) => ({
        reminderId: savedReminder.id,
        prayerKey,
        scheduledAt: new Date(scheduledAt),
      })),
    });

    return savedReminder;
  });

  const scheduledThrough = saveRequest.schedule.reduce(
    (latest, entry) => (entry.scheduledAt > latest ? entry.scheduledAt : latest),
    saveRequest.schedule[0].scheduledAt
  );

  return Response.json({
    reminder: { enabled: true, scheduledThrough, id: reminder.id },
  });
}
