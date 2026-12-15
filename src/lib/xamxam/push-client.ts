"use client";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function decodeVapidKey(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const raw = window.atob(padded);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }
  return buffer;
}

export async function ensurePushSubscription(): Promise<PushSubscription> {
  if (!vapidPublicKey) {
    throw new Error("Les notifications push ne sont pas configurées.");
  }
  if (
    !window.isSecureContext ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    throw new Error("Les notifications push ne sont pas prises en charge ici.");
  }

  if (Notification.permission !== "granted") {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Autorise les notifications dans les réglages du navigateur.");
    }
  }

  const registration = await navigator.serviceWorker.register(
    "/xamxam-sw.js",
    { scope: "/xamxam/" }
  );
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(vapidPublicKey),
    }));

  const response = await fetch("/api/xamxam/push/subscriptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!response.ok) {
    if (!existing) await subscription.unsubscribe();
    throw new Error("L’enregistrement de l’abonnement a échoué.");
  }

  return subscription;
}
