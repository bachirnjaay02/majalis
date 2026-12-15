import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasSameOrigin } from "@/lib/xamxam/same-origin";

export const runtime = "nodejs";

const endpointSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => new URL(value).protocol === "https:", "Endpoint HTTPS requis.");

const statusSchema = z.object({
  action: z.literal("status"),
  endpoint: endpointSchema,
});

const saveSchema = z.object({
  action: z.literal("save"),
  endpoint: endpointSchema,
  wirdId: z.string().min(1).max(64),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Heure invalide."),
  timeZone: z.string().min(1).max(100),
});

const requestSchema = z.discriminatedUnion("action", [statusSchema, saveSchema]);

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

function localDateAndTime(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const parsed = requestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return Response.json({ error: "Paramètres de rappel invalides." }, { status: 400 });
  }

  const subscription = await prisma.xamXamPushSubscription.findUnique({
    where: { endpoint: parsed.data.endpoint },
  });
  if (!subscription) {
    return Response.json(
      { error: "Active d’abord les notifications sur cet appareil." },
      { status: 409 }
    );
  }

  if (parsed.data.action === "status") {
    const reminder = await prisma.xamXamWirdReminder.findUnique({
      where: { subscriptionId: subscription.id },
      select: { wirdId: true, time: true, timeZone: true },
    });
    return Response.json({ reminder });
  }

  if (!isValidTimeZone(parsed.data.timeZone)) {
    return Response.json({ error: "Fuseau horaire invalide." }, { status: 400 });
  }

  const wird = await prisma.xamXamWird.findUnique({
    where: { id: parsed.data.wirdId },
    select: { id: true },
  });
  if (!wird) {
    return Response.json({ error: "Wird introuvable." }, { status: 404 });
  }

  const existingReminder = await prisma.xamXamWirdReminder.findUnique({
    where: { subscriptionId: subscription.id },
    select: { lastSentLocalDate: true },
  });
  const localNow = localDateAndTime(new Date(), parsed.data.timeZone);
  const lastSentLocalDate =
    existingReminder?.lastSentLocalDate === localNow.date ||
    localNow.time > parsed.data.time
      ? localNow.date
      : null;

  const reminder = await prisma.xamXamWirdReminder.upsert({
    where: { subscriptionId: subscription.id },
    create: {
      subscriptionId: subscription.id,
      wirdId: parsed.data.wirdId,
      time: parsed.data.time,
      timeZone: parsed.data.timeZone,
      lastSentLocalDate,
    },
    update: {
      wirdId: parsed.data.wirdId,
      time: parsed.data.time,
      timeZone: parsed.data.timeZone,
      enabled: true,
      lastSentLocalDate,
    },
  });

  return Response.json({ reminder: { time: reminder.time, wirdId: reminder.wirdId } });
}

export async function DELETE(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const parsed = z
    .object({ endpoint: endpointSchema })
    .safeParse(await readJson(request));
  if (!parsed.success) {
    return Response.json({ error: "Endpoint push invalide." }, { status: 400 });
  }

  await prisma.xamXamWirdReminder.deleteMany({
    where: { subscription: { endpoint: parsed.data.endpoint } },
  });
  return Response.json({ reminder: null });
}
