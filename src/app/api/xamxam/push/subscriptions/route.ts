import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasSameOrigin } from "@/lib/xamxam/same-origin";

export const runtime = "nodejs";

const endpointSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => new URL(value).protocol === "https:", "Endpoint HTTPS requis.");

const subscriptionSchema = z.object({
  endpoint: endpointSchema,
  keys: z.object({
    p256dh: z.string().min(1).max(256),
    auth: z.string().min(1).max(256),
  }),
});

async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Origine non autorisée." }, { status: 403 });
  }

  const parsed = subscriptionSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return Response.json({ error: "Abonnement push invalide." }, { status: 400 });
  }

  const { endpoint, keys } = parsed.data;
  await prisma.xamXamPushSubscription.upsert({
    where: { endpoint },
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth },
    update: { p256dh: keys.p256dh, auth: keys.auth },
  });

  return Response.json({ subscribed: true });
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

  await prisma.xamXamPushSubscription.deleteMany({
    where: { endpoint: parsed.data.endpoint },
  });

  return Response.json({ subscribed: false });
}
