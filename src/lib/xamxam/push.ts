import {
  sendNotification,
  setVapidDetails,
  WebPushError,
  type PushSubscription as WebPushSubscription,
} from "web-push";
import type { XamXamPushSubscription } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class PushConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PushConfigurationError";
  }
}

export type PushDeliverySummary = {
  total: number;
  sent: number;
  expired: number;
  failed: number;
};

function configureWebPush() {
  const subject = process.env.VAPID_SUBJECT;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!subject || !publicKey || !privateKey) {
    throw new PushConfigurationError(
      "Les clés VAPID ne sont pas configurées sur le serveur."
    );
  }

  if (!subject.startsWith("mailto:") && !subject.startsWith("https://")) {
    throw new PushConfigurationError(
      "VAPID_SUBJECT doit être une adresse mailto: ou une URL HTTPS."
    );
  }

  setVapidDetails(subject, publicKey, privateKey);
}

async function deliverToSubscription(
  subscription: XamXamPushSubscription,
  payload: { title: string; body: string; url: string }
): Promise<"sent" | "expired" | "failed"> {
  const pushSubscription: WebPushSubscription = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
  };

  try {
    await sendNotification(pushSubscription, JSON.stringify(payload), {
      TTL: 60 * 60 * 24 * 7,
      urgency: "high",
    });
    return "sent";
  } catch (error) {
    if (
      error instanceof WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410)
    ) {
      await prisma.xamXamPushSubscription.delete({
        where: { id: subscription.id },
      });
      return "expired";
    }

    console.error("[xamxam push] Notification non délivrée.", {
      statusCode: error instanceof WebPushError ? error.statusCode : undefined,
    });
    return "failed";
  }
}

export async function sendPushToSubscription(
  subscription: XamXamPushSubscription,
  payload: { title: string; body: string; url: string }
): Promise<"sent" | "expired" | "failed"> {
  configureWebPush();
  return deliverToSubscription(subscription, payload);
}

export async function sendPushNotification({
  title,
  body,
  url,
}: {
  title: string;
  body: string;
  url: string;
}): Promise<PushDeliverySummary> {
  configureWebPush();

  const subscriptions = await prisma.xamXamPushSubscription.findMany();
  const results = await Promise.all(
    subscriptions.map((subscription) =>
      deliverToSubscription(subscription, { title, body, url })
    )
  );

  return {
    total: subscriptions.length,
    sent: results.filter((result) => result === "sent").length,
    expired: results.filter((result) => result === "expired").length,
    failed: results.filter((result) => result === "failed").length,
  };
}
