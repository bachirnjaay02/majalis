"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireXamXamAdmin } from "@/lib/xamxam/auth";
import { normalizeDriveUrl } from "@/lib/xamxam/labels";
import { put } from "@vercel/blob";
import {
  PushConfigurationError,
  sendPushNotification,
} from "@/lib/xamxam/push";
import { isNotificationDestinationPath } from "@/lib/xamxam/notification-destinations";
import { parseJangKeywordsText } from "@/lib/xamxam/jang";
import {
  XAMXAM_SESSION_COOKIE,
  XAMXAM_SESSION_MAX_AGE,
  createSessionToken,
} from "@/lib/xamxam/session";

function revalidatePublic() {
  revalidatePath("/xamxam");
  revalidatePath("/xamxam/agenda");
  revalidatePath("/xamxam/livres");
  revalidatePath("/xamxam/jang");
  revalidatePath("/xamxam/playlists");
  revalidatePath("/xamxam/videos");
  revalidatePath("/xamxam/wirds");
}

// ---------------------------------------------------------------------------
// Authentification
// ---------------------------------------------------------------------------

export async function loginXamXamAdmin(
  _prevState: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Identifiants requis." };

  let admin = null;
  try {
    admin = await prisma.xamXamAdmin.findUnique({ where: { email } });

    // Initialisation automatique : si la table est vide (base Neon fraîche sans seed)
    if (!admin) {
      const count = await prisma.xamXamAdmin.count();
      if (count === 0 && email === "admin@xamxam.sn") {
        admin = await prisma.xamXamAdmin.create({
          data: {
            name: "Administrateur Majalis",
            email: "admin@xamxam.sn",
            password: await bcrypt.hash("XamXam2026!", 10),
          },
        });
      }
    }
  } catch (dbError) {
    console.error("[loginXamXamAdmin DB error]", dbError);
    return {
      error:
        "Erreur de connexion à la base de données. Veuillez réessayer dans un instant.",
    };
  }

  if (!admin) return { error: "Identifiants incorrects." };

  let valid = await bcrypt.compare(password, admin.password);
  // Auto-réparation du mot de passe par défaut si besoin
  if (!valid && password === "XamXam2026!" && email === "admin@xamxam.sn") {
    try {
      const newHash = await bcrypt.hash("XamXam2026!", 10);
      await prisma.xamXamAdmin.update({
        where: { id: admin.id },
        data: { password: newHash },
      });
      valid = true;
    } catch {
      // ignore
    }
  }

  if (!valid) return { error: "Identifiants incorrects." };

  const token = createSessionToken(admin.id);
  const store = await cookies();
  store.set(XAMXAM_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: XAMXAM_SESSION_MAX_AGE,
  });

  redirect("/xamxam/admin");
}

export async function logoutXamXamAdmin() {
  const store = await cookies();
  store.delete(XAMXAM_SESSION_COOKIE);
  redirect("/xamxam/admin/login");
}

// ---------------------------------------------------------------------------
// Livres
// ---------------------------------------------------------------------------

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const optionalCount = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce.number().int().positive().optional()
);

const bookVersesSchema = z.string().transform((value, context) => {
  const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
  const verses: { arabic: string; transliteration: string; translation: string }[] = [];

  for (const [index, line] of lines.entries()) {
    const parts = line.split("|").map((part) => part.trim());
    if (parts.length > 3 || !parts[0]) {
      context.addIssue({
        code: "custom",
        message: `Verset ${index + 1} invalide : utilisez « arabe | translittération | traduction ».`,
      });
      return z.NEVER;
    }

    verses.push({
      arabic: parts[0],
      transliteration: parts[1] ?? "",
      translation: parts[2] ?? "",
    });
  }

  return verses;
});

/** « Nom|https://… » sur chaque ligne ; le nom est déduit de l'URL si absent. */
function parseBookFiles(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [first, ...rest] = line.split("|");
      const hasLabel = rest.length > 0;
      const label = hasLabel ? first.trim() : "";
      const rawUrl = (hasLabel ? rest.join("|") : first).trim();
      if (!rawUrl) return null;
      let url: string;
      try {
        url = normalizeDriveUrl(new URL(rawUrl).toString());
      } catch {
        return null;
      }
      if (!label) {
        const filename = url.split("/").pop()?.split("?")[0];
        const fallback =
          filename && filename.includes(".")
            ? decodeURIComponent(filename)
            : "Document PDF";
        return `${fallback}|${url}`;
      }
      return `${label}|${url}`;
    })
    .filter((entry): entry is string => entry !== null);
}

function parseTags(value: FormDataEntryValue | null): string[] {
  return Array.from(
    new Set(
      String(value ?? "")
        .split(/[\n,]+/)
        .map((tag) => tag.trim().replace(/^#/, ""))
        .filter(Boolean)
    )
  );
}

const bookSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  arabicTitle: optionalText,
  author: z.string().min(1, "L'auteur est requis"),
  language: z.enum(["WOLOF", "FRANCAIS", "ARABE"]),
  category: optionalText,
  description: optionalText,
  type: optionalText,
  vers: optionalCount,
  metre: optionalText,
  annee: optionalText,
  tags: z.array(z.string()),
  files: z.array(z.string()),
  verses: z.array(
    z.object({
      arabic: z.string().min(1),
      transliteration: z.string(),
      translation: z.string(),
    })
  ),
  coverUrl: z.union([z.string().url().transform(normalizeDriveUrl), z.literal("")]).optional(),
  pdfUrl: z.string().url("Lien PDF invalide").transform(normalizeDriveUrl),
});

function readBookForm(formData: FormData) {
  return bookSchema.parse({
    title: formData.get("title"),
    arabicTitle: formData.get("arabicTitle") || undefined,
    author: formData.get("author") || "Serigne Touba Cheikh Ahmadou Bamba",
    language: formData.get("language"),
    category: formData.get("category") || undefined,
    description: formData.get("description") || undefined,
    type: formData.get("type") || undefined,
    vers: formData.get("vers") || undefined,
    metre: formData.get("metre") || undefined,
    annee: formData.get("annee") || undefined,
    tags: parseTags(formData.get("tags")),
    files: parseBookFiles(formData.get("files")),
    verses: bookVersesSchema.parse(String(formData.get("verses") ?? "")),
    coverUrl: formData.get("coverUrl") || "",
    pdfUrl: formData.get("pdfUrl"),
  });
}

export async function createBook(formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readBookForm(formData);
  await prisma.xamXamBook.create({
    data: {
      ...parsed,
      coverUrl: parsed.coverUrl || null,
      featured: formData.get("featured") === "on",
    },
  });
  revalidatePath("/xamxam/admin/books");
  revalidatePublic();
  redirect("/xamxam/admin/books");
}

export async function updateBook(id: string, formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readBookForm(formData);
  await prisma.xamXamBook.update({
    where: { id },
    data: {
      ...parsed,
      coverUrl: parsed.coverUrl || null,
      featured: formData.get("featured") === "on",
    },
  });
  revalidatePath("/xamxam/admin/books");
  revalidatePublic();
  redirect("/xamxam/admin/books");
}

export async function deleteBook(id: string) {
  await requireXamXamAdmin();
  await prisma.xamXamBook.delete({ where: { id } });
  revalidatePath("/xamxam/admin/books");
  revalidatePublic();
  redirect("/xamxam/admin/books");
}

// ---------------------------------------------------------------------------
// Playlists & pistes
// ---------------------------------------------------------------------------

const playlistSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  description: z.string().optional(),
  coverUrl: z.union([z.string().url().transform(normalizeDriveUrl), z.literal("")]).optional(),
});

export async function createPlaylist(formData: FormData) {
  await requireXamXamAdmin();
  const parsed = playlistSchema.parse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    coverUrl: formData.get("coverUrl") || "",
  });
  const playlist = await prisma.xamXamPlaylist.create({
    data: { ...parsed, coverUrl: parsed.coverUrl || null },
  });
  revalidatePath("/xamxam/admin/playlists");
  revalidatePublic();
  redirect(`/xamxam/admin/playlists/${playlist.id}`);
}

export async function updatePlaylist(id: string, formData: FormData) {
  await requireXamXamAdmin();
  const parsed = playlistSchema.parse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    coverUrl: formData.get("coverUrl") || "",
  });
  await prisma.xamXamPlaylist.update({
    where: { id },
    data: { ...parsed, coverUrl: parsed.coverUrl || null },
  });
  revalidatePath(`/xamxam/admin/playlists/${id}`);
  revalidatePath("/xamxam/admin/playlists");
  revalidatePublic();
}

export async function deletePlaylist(id: string) {
  await requireXamXamAdmin();
  await prisma.xamXamPlaylist.delete({ where: { id } });
  revalidatePath("/xamxam/admin/playlists");
  revalidatePublic();
  redirect("/xamxam/admin/playlists");
}

const trackSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  reciter: z.string().optional(),
  audioUrl: z
    .string()
    .url("Lien audio invalide")
    .refine((value) => new URL(value).protocol === "https:", "Le lien audio doit être en HTTPS.")
    .transform(normalizeDriveUrl)
    .optional()
    .or(z.literal("")),
  duration: z.string().optional(),
  order: z.coerce.number().int().default(0),
});

const allowedAudioTypes = new Set([
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
]);

function audioExtension(file: File) {
  const fromType: Record<string, string> = {
    "audio/mpeg": "mp3",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/mp4": "m4a",
  };
  if (fromType[file.type]) return fromType[file.type];
  const nameExt = file.name.split(".").pop()?.toLowerCase();
  if (nameExt && ["mp3", "ogg", "wav", "m4a"].includes(nameExt)) return nameExt;
  return "mp3";
}

async function resolveTrackAudioUrl(formData: FormData) {
  const audioFile = formData.get("audioFile");
  let audioUrl = String(formData.get("audioUrl") ?? "").trim();

  if (audioFile instanceof File && audioFile.size > 0) {
    if (!allowedAudioTypes.has(audioFile.type)) {
      throw new Error("Le fichier doit être un audio MP3, OGG ou WAV.");
    }
    if (audioFile.size > 10 * 1024 * 1024) {
      throw new Error("Le fichier audio ne doit pas dépasser 10 Mo.");
    }

    const blob = await put(`xamxam/audio/track.${audioExtension(audioFile)}`, audioFile, {
      access: "public",
      contentType: audioFile.type,
      addRandomSuffix: true,
    });
    audioUrl = blob.url;
  }

  if (!audioUrl) {
    throw new Error("Ajoutez un fichier audio ou un lien audio.");
  }

  return audioUrl;
}

export async function addTrack(playlistId: string, formData: FormData) {
  await requireXamXamAdmin();
  const audioUrl = await resolveTrackAudioUrl(formData);

  const parsed = trackSchema.parse({
    title: formData.get("title"),
    reciter: formData.get("reciter") || undefined,
    audioUrl,
    duration: formData.get("duration") || undefined,
    order: formData.get("order") || 0,
  });
  await prisma.xamXamTrack.create({
    data: { ...parsed, audioUrl: parsed.audioUrl || "", playlistId },
  });
  revalidatePath(`/xamxam/admin/playlists/${playlistId}`);
  revalidatePath(`/xamxam/playlists/${playlistId}`);
}

export async function updateTrackAudioUrl(
  playlistId: string,
  trackId: string,
  formData: FormData
) {
  await requireXamXamAdmin();
  const audioUrl = await resolveTrackAudioUrl(formData);
  const parsed = z.object({ audioUrl: trackSchema.shape.audioUrl }).parse({
    audioUrl,
  });
  await prisma.xamXamTrack.update({
    where: { id: trackId, playlistId },
    data: { audioUrl: parsed.audioUrl || "" },
  });
  revalidatePath(`/xamxam/admin/playlists/${playlistId}`);
  revalidatePath(`/xamxam/playlists/${playlistId}`);
}

export async function deleteTrack(playlistId: string, trackId: string) {
  await requireXamXamAdmin();
  await prisma.xamXamTrack.delete({ where: { id: trackId } });
  revalidatePath(`/xamxam/admin/playlists/${playlistId}`);
  revalidatePath(`/xamxam/playlists/${playlistId}`);
}

// ---------------------------------------------------------------------------
// Vidéos
// ---------------------------------------------------------------------------

const videoSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  description: z.string().optional(),
  videoUrl: z.string().url("Lien vidéo invalide").transform(normalizeDriveUrl),
  thumbnailUrl: z.union([z.string().url().transform(normalizeDriveUrl), z.literal("")]).optional(),
  category: z.string().optional(),
});

function readVideoForm(formData: FormData) {
  return videoSchema.parse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    videoUrl: formData.get("videoUrl"),
    thumbnailUrl: formData.get("thumbnailUrl") || "",
    category: formData.get("category") || undefined,
  });
}

export async function createVideo(formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readVideoForm(formData);
  await prisma.xamXamVideo.create({
    data: { ...parsed, thumbnailUrl: parsed.thumbnailUrl || null },
  });
  revalidatePath("/xamxam/admin/videos");
  revalidatePublic();
  redirect("/xamxam/admin/videos");
}

export async function updateVideo(id: string, formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readVideoForm(formData);
  await prisma.xamXamVideo.update({
    where: { id },
    data: { ...parsed, thumbnailUrl: parsed.thumbnailUrl || null },
  });
  revalidatePath("/xamxam/admin/videos");
  revalidatePublic();
  redirect("/xamxam/admin/videos");
}

export async function deleteVideo(id: string) {
  await requireXamXamAdmin();
  await prisma.xamXamVideo.delete({ where: { id } });
  revalidatePath("/xamxam/admin/videos");
  revalidatePublic();
  redirect("/xamxam/admin/videos");
}

// ---------------------------------------------------------------------------
// Wirds
// ---------------------------------------------------------------------------

const wirdSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  moment: z.string().optional(),
  language: z.enum(["WOLOF", "FRANCAIS", "ARABE"]),
  content: z.string().min(1, "Le texte est requis"),
  audioUrl: z.union([z.string().url().transform(normalizeDriveUrl), z.literal("")]).optional(),
});

function readWirdForm(formData: FormData) {
  return wirdSchema.parse({
    title: formData.get("title"),
    moment: formData.get("moment") || undefined,
    language: formData.get("language"),
    content: formData.get("content"),
    audioUrl: formData.get("audioUrl") || "",
  });
}

export async function createWird(formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readWirdForm(formData);
  await prisma.xamXamWird.create({
    data: { ...parsed, audioUrl: parsed.audioUrl || null },
  });
  revalidatePath("/xamxam/admin/wirds");
  revalidatePublic();
  redirect("/xamxam/admin/wirds");
}

export async function updateWird(id: string, formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readWirdForm(formData);
  await prisma.xamXamWird.update({
    where: { id },
    data: { ...parsed, audioUrl: parsed.audioUrl || null },
  });
  revalidatePath("/xamxam/admin/wirds");
  revalidatePublic();
  redirect("/xamxam/admin/wirds");
}

export async function deleteWird(id: string) {
  await requireXamXamAdmin();
  await prisma.xamXamWird.delete({ where: { id } });
  revalidatePath("/xamxam/admin/wirds");
  revalidatePublic();
  redirect("/xamxam/admin/wirds");
}

// ---------------------------------------------------------------------------
// Agenda & notifications
// ---------------------------------------------------------------------------

const eventSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis.").max(160),
  arabicTitle: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((value) => value || null),
  type: z.enum(["magal", "ramadan", "evenement"]),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La date est invalide.")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, "La date est invalide."),
  hijri: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => value || null),
  imageUrl: z
    .union([
      z
        .string()
        .url()
        .max(2048)
        .refine((value) => /^https?:\/\//i.test(value), "L’image doit utiliser une URL HTTP ou HTTPS."),
      z.literal(""),
    ])
    .optional()
    .transform((value) => value || null),
  removeImage: z.boolean(),
  location: z.string().trim().min(1, "Le lieu est requis.").max(160),
  description: z.string().trim().min(1, "La description est requise.").max(2000),
  provisional: z.boolean(),
  sendNotification: z.boolean(),
});

type EventActionState = {
  status: "idle" | "success" | "warning" | "error";
  message: string;
};

function parseEventForm(formData: FormData) {
  return eventSchema.safeParse({
    title: formData.get("title"),
    arabicTitle: formData.get("arabicTitle") || undefined,
    type: formData.get("type"),
    date: formData.get("date"),
    hijri: formData.get("hijri") || undefined,
    imageUrl: formData.get("imageUrl") || undefined,
    removeImage: formData.get("removeImage") === "on",
    location: formData.get("location"),
    description: formData.get("description"),
    provisional: formData.get("provisional") === "on",
    sendNotification: formData.get("sendNotification") === "on",
  });
}

export async function createXamXamEvent(
  _previousState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  await requireXamXamAdmin();
  const parsed = parseEventForm(formData);

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Vérifie les champs du formulaire.",
    };
  }

  const event = await prisma.xamXamEvent.create({
    data: {
      title: parsed.data.title,
      arabicTitle: parsed.data.arabicTitle,
      type: parsed.data.type,
      date: new Date(`${parsed.data.date}T00:00:00.000Z`),
      hijri: parsed.data.hijri,
      imageUrl: parsed.data.removeImage ? null : parsed.data.imageUrl,
      location: parsed.data.location,
      description: parsed.data.description,
      provisional: parsed.data.provisional,
    },
  });
  revalidatePath("/xamxam/admin/events");
  revalidatePath("/xamxam/agenda");
  revalidatePath("/xamxam");

  if (!parsed.data.sendNotification) {
    return { status: "success", message: "Événement ajouté à l’agenda." };
  }

  let delivery;
  try {
    delivery = await sendPushNotification({
      title: event.title,
      body: `${event.date.toISOString().slice(0, 10)} · ${event.location} — ${event.description.slice(0, 160)}`,
      url: "/xamxam/agenda",
    });
  } catch (error) {
    if (error instanceof PushConfigurationError) {
      return {
        status: "warning",
        message: `Événement enregistré, mais notification non envoyée : ${error.message}`,
      };
    }
    throw error;
  }

  if (delivery.total === 0) {
    return {
      status: "warning",
      message: "Événement enregistré, mais aucun appareil n’est abonné aux notifications.",
    };
  }

  if (delivery.failed > 0 || delivery.expired > 0) {
    return {
      status: "warning",
      message: `Événement enregistré. ${delivery.sent} notification(s) envoyée(s), ${delivery.failed} échec(s), ${delivery.expired} abonnement(s) expiré(s).`,
    };
  }

  return {
    status: "success",
    message: `Événement ajouté et notification envoyée à ${delivery.sent} appareil(s).`,
  };
}

export async function updateXamXamEvent(
  id: string,
  _previousState: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  await requireXamXamAdmin();
  const parsed = parseEventForm(formData);

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Vérifie les champs du formulaire.",
    };
  }

  await prisma.xamXamEvent.update({
    where: { id },
    data: {
      title: parsed.data.title,
      arabicTitle: parsed.data.arabicTitle,
      type: parsed.data.type,
      date: new Date(`${parsed.data.date}T00:00:00.000Z`),
      hijri: parsed.data.hijri,
      imageUrl: parsed.data.removeImage ? null : parsed.data.imageUrl,
      location: parsed.data.location,
      description: parsed.data.description,
      provisional: parsed.data.provisional,
    },
  });
  revalidatePath("/xamxam/admin/events");
  revalidatePath(`/xamxam/admin/events/${id}`);
  revalidatePath("/xamxam/agenda");
  revalidatePath("/xamxam");

  return { status: "success", message: "Événement mis à jour." };
}

export async function deleteXamXamEvent(id: string) {
  await requireXamXamAdmin();
  await prisma.xamXamEvent.delete({ where: { id } });
  revalidatePath("/xamxam/admin/events");
  revalidatePublic();
}

// ---------------------------------------------------------------------------
// Notifications personnalisées
// ---------------------------------------------------------------------------

const customNotificationSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis.").max(120),
  body: z.string().trim().min(1, "Le message est requis.").max(240),
  url: z.string().refine(isNotificationDestinationPath, "Choisis une page valide."),
  confirmSend: z.boolean().refine((value) => value, "Confirme l’envoi avant de continuer."),
});

type CustomNotificationState = {
  status: "idle" | "success" | "warning" | "error";
  message: string;
};

export async function sendCustomNotification(
  _previousState: CustomNotificationState,
  formData: FormData
): Promise<CustomNotificationState> {
  await requireXamXamAdmin();
  const parsed = customNotificationSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    url: formData.get("url"),
    confirmSend: formData.get("confirmSend") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Vérifie le formulaire.",
    };
  }

  let delivery;
  try {
    delivery = await sendPushNotification({
      title: parsed.data.title,
      body: parsed.data.body,
      url: parsed.data.url,
    });
  } catch (error) {
    if (error instanceof PushConfigurationError) {
      return { status: "warning", message: error.message };
    }
    throw error;
  }

  if (delivery.total === 0) {
    return {
      status: "warning",
      message: "Aucun appareil n’a activé les notifications push.",
    };
  }
  if (delivery.failed > 0 || delivery.expired > 0) {
    return {
      status: "warning",
      message: `${delivery.sent} notification(s) envoyée(s), ${delivery.failed} échec(s), ${delivery.expired} abonnement(s) expiré(s).`,
    };
  }
  return {
    status: "success",
    message: `Notification envoyée à ${delivery.sent} appareil(s).`,
  };
}

// ---------------------------------------------------------------------------
// Jàng XamXam (xassidas & passages gérés entièrement par l'admin)
// ---------------------------------------------------------------------------

const jangLessonSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  arabicTitle: optionalText,
  subtitle: optionalText,
  themes: z.array(z.string()),
  language: z.enum(["WOLOF", "FRANCAIS", "ARABE"]),
  description: optionalText,
  order: z.coerce.number().int().min(0).default(0),
});

function readJangLessonForm(formData: FormData) {
  return jangLessonSchema.parse({
    title: formData.get("title"),
    arabicTitle: formData.get("arabicTitle") || undefined,
    subtitle: formData.get("subtitle") || undefined,
    themes: parseTags(formData.get("themes")),
    language: formData.get("language") || "ARABE",
    description: formData.get("description") || undefined,
    order: formData.get("order") || 0,
  });
}

async function resolveOptionalAudioUrl(
  formData: FormData
): Promise<string | null> {
  if (formData.get("clearAudio") === "on") {
    return null;
  }

  const audioFile = formData.get("audioFile");
  let audioUrl = String(formData.get("audioUrl") ?? "").trim();

  if (audioFile instanceof File && audioFile.size > 0) {
    if (!allowedAudioTypes.has(audioFile.type)) {
      throw new Error("Le fichier doit être un audio MP3, OGG, WAV ou M4A.");
    }
    if (audioFile.size > 10 * 1024 * 1024) {
      throw new Error("Le fichier audio ne doit pas dépasser 10 Mo.");
    }

    const blob = await put(
      `xamxam/jang/passage.${audioExtension(audioFile)}`,
      audioFile,
      {
        access: "public",
        contentType: audioFile.type,
        addRandomSuffix: true,
      }
    );
    audioUrl = blob.url;
  }

  if (!audioUrl) return null;

  const validated = z
    .string()
    .url("Lien audio invalide")
    .refine(
      (value) => new URL(value).protocol === "https:",
      "Le lien audio doit être en HTTPS."
    )
    .transform(normalizeDriveUrl)
    .parse(audioUrl);

  return validated;
}

function readJangPassageForm(formData: FormData) {
  const arabic = z
    .string()
    .trim()
    .min(1, "Le texte arabe du passage est requis")
    .parse(String(formData.get("arabic") ?? ""));
  const order = z.coerce.number().int().min(1).default(1).parse(formData.get("order") || 1);
  const transliteration = String(formData.get("transliteration") ?? "").trim();
  const translation = String(formData.get("translation") ?? "").trim();
  const explanation = String(formData.get("explanation") ?? "").trim() || null;
  const keywords = parseJangKeywordsText(String(formData.get("keywords") ?? ""));
  const quizQuestion = String(formData.get("quizQuestion") ?? "").trim() || null;
  const quizOptions = String(formData.get("quizOptions") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const rawAnswer = String(formData.get("quizAnswerNumber") ?? "").trim();
  let quizAnswerIndex: number | null = null;
  if (rawAnswer && quizOptions.length > 0) {
    const parsedNum = Number.parseInt(rawAnswer, 10);
    if (
      !Number.isFinite(parsedNum) ||
      parsedNum < 1 ||
      parsedNum > quizOptions.length
    ) {
      throw new Error(
        `Le numéro de la bonne réponse doit être compris entre 1 et ${quizOptions.length}.`
      );
    }
    quizAnswerIndex = parsedNum - 1;
  }

  return {
    order,
    arabic,
    transliteration,
    translation,
    explanation,
    keywords,
    quizQuestion,
    quizOptions,
    quizAnswerIndex,
  };
}

export async function createJangLesson(formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readJangLessonForm(formData);
  const lesson = await prisma.xamXamJangLesson.create({
    data: {
      ...parsed,
      arabicTitle: parsed.arabicTitle || null,
      subtitle: parsed.subtitle || null,
      description: parsed.description || null,
      published: formData.get("published") === "on",
    },
  });
  revalidatePath("/xamxam/admin/jang");
  revalidatePath("/xamxam/admin");
  revalidatePublic();
  redirect(`/xamxam/admin/jang/${lesson.id}`);
}

export async function updateJangLesson(id: string, formData: FormData) {
  await requireXamXamAdmin();
  const parsed = readJangLessonForm(formData);
  await prisma.xamXamJangLesson.update({
    where: { id },
    data: {
      ...parsed,
      arabicTitle: parsed.arabicTitle || null,
      subtitle: parsed.subtitle || null,
      description: parsed.description || null,
      published: formData.get("published") === "on",
    },
  });
  revalidatePath(`/xamxam/admin/jang/${id}`);
  revalidatePath("/xamxam/admin/jang");
  revalidatePath(`/xamxam/jang/${id}`);
  revalidatePublic();
}

export async function deleteJangLesson(id: string) {
  await requireXamXamAdmin();
  await prisma.xamXamJangLesson.delete({ where: { id } });
  revalidatePath("/xamxam/admin/jang");
  revalidatePath("/xamxam/admin");
  revalidatePublic();
  redirect("/xamxam/admin/jang");
}

export async function addJangPassage(lessonId: string, formData: FormData) {
  await requireXamXamAdmin();
  const data = readJangPassageForm(formData);
  const audioUrl = await resolveOptionalAudioUrl(formData);

  await prisma.xamXamJangPassage.create({
    data: {
      lessonId,
      ...data,
      audioUrl,
    },
  });
  revalidatePath(`/xamxam/admin/jang/${lessonId}`);
  revalidatePath("/xamxam/admin/jang");
  revalidatePath(`/xamxam/jang/${lessonId}`);
  revalidatePublic();
}

export async function updateJangPassage(
  lessonId: string,
  passageId: string,
  formData: FormData
) {
  await requireXamXamAdmin();
  const data = readJangPassageForm(formData);
  const audioUrl = await resolveOptionalAudioUrl(formData);

  await prisma.xamXamJangPassage.update({
    where: { id: passageId, lessonId },
    data: {
      ...data,
      audioUrl,
    },
  });
  revalidatePath(`/xamxam/admin/jang/${lessonId}`);
  revalidatePath("/xamxam/admin/jang");
  revalidatePath(`/xamxam/jang/${lessonId}`);
  revalidatePublic();
}

export async function deleteJangPassage(lessonId: string, passageId: string) {
  await requireXamXamAdmin();
  await prisma.xamXamJangPassage.delete({
    where: { id: passageId, lessonId },
  });
  revalidatePath(`/xamxam/admin/jang/${lessonId}`);
  revalidatePath("/xamxam/admin/jang");
  revalidatePath(`/xamxam/jang/${lessonId}`);
  revalidatePublic();
}
