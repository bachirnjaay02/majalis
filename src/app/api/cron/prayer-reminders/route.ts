import { prisma } from "@/lib/prisma";
import { sendPushToSubscription } from "@/lib/xamxam/push";
import {
  isPrayerReminderKey,
  prayerReminderLabels,
} from "@/lib/xamxam/prayer-reminders";

export const runtime = "nodejs";

const DELIVERY_GRACE_MS = 2 * 60 * 1000;
const MAX_BATCH_SIZE = 500;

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
  const oldestDueTime = new Date(now.getTime() - DELIVERY_GRACE_MS);
  const staleSchedules = await prisma.xamXamPrayerSchedule.deleteMany({
    where: { sentAt: null, scheduledAt: { lt: oldestDueTime } },
  });
  const dueSchedules = await prisma.xamXamPrayerSchedule.findMany({
    where: {
      sentAt: null,
      scheduledAt: { gte: oldestDueTime, lte: now },
      reminder: { is: { enabled: true } },
    },
    include: { reminder: { include: { subscription: true } } },
    orderBy: { scheduledAt: "asc" },
    take: MAX_BATCH_SIZE,
  });

  let sent = 0;
  let expired = 0;
  let failed = 0;

  for (const schedule of dueSchedules) {
    if (!isPrayerReminderKey(schedule.prayerKey)) {
      console.error("[xamxam prayer push] Invalid prayer key.", {
        scheduleId: schedule.id,
      });
      await prisma.xamXamPrayerSchedule.deleteMany({
        where: { id: schedule.id, sentAt: null },
      });
      failed += 1;
      continue;
    }

    const claimTime = new Date();
    const claim = await prisma.xamXamPrayerSchedule.updateMany({
      where: { id: schedule.id, sentAt: null },
      data: { sentAt: claimTime },
    });
    if (claim.count === 0) continue;

    let result: "sent" | "expired" | "failed";
    try {
      result = await sendPushToSubscription(schedule.reminder.subscription, {
        title: `Heure de ${prayerReminderLabels[schedule.prayerKey]}`,
        body: "C’est l’heure de la prière.",
        url: "/xamxam/prieres",
      });
    } catch (error) {
      await prisma.xamXamPrayerSchedule.updateMany({
        where: { id: schedule.id, sentAt: claimTime },
        data: { sentAt: null },
      });
      throw error;
    }

    if (result === "sent") {
      sent += 1;
    } else if (result === "expired") {
      expired += 1;
    } else {
      await prisma.xamXamPrayerSchedule.updateMany({
        where: { id: schedule.id, sentAt: claimTime },
        data: { sentAt: null },
      });
      failed += 1;
    }
  }

  return Response.json({
    due: dueSchedules.length,
    sent,
    expired,
    failed,
    stale: staleSchedules.count,
  });
}
