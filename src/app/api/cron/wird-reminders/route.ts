import { prisma } from "@/lib/prisma";
import { sendPushToSubscription } from "@/lib/xamxam/push";

export const runtime = "nodejs";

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

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return Response.json(
      { error: "Le secret de planification n’est pas configuré." },
      { status: 503 }
    );
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Non autorisé." }, { status: 401 });
  }

  const now = new Date();
  const reminders = await prisma.xamXamWirdReminder.findMany({
    where: { enabled: true },
    include: { subscription: true, wird: true },
  });

  let sent = 0;
  let expired = 0;
  let failed = 0;

  for (const reminder of reminders) {
    const local = localDateAndTime(now, reminder.timeZone);
    if (local.time < reminder.time || reminder.lastSentLocalDate === local.date) {
      continue;
    }

    const claim = await prisma.xamXamWirdReminder.updateMany({
      where: {
        id: reminder.id,
        lastSentLocalDate: reminder.lastSentLocalDate,
      },
      data: { lastSentLocalDate: local.date },
    });
    if (claim.count === 0) continue;

    const result = await sendPushToSubscription(reminder.subscription, {
      title: "Rappel du Wird",
      body: `C’est l’heure de réciter « ${reminder.wird.title} ».`,
      url: "/xamxam/wirds",
    });
    if (result === "sent") sent += 1;
    if (result === "expired") expired += 1;
    if (result === "failed") failed += 1;
  }

  return Response.json({ sent, expired, failed });
}
