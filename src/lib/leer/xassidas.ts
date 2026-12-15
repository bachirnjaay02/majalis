import type { LeerXassida, LeerXassidaPDF } from "@/generated/leer";
import { leerPrisma } from "@/lib/leer/prisma";
import type { BookVerse, KhassaideBook } from "@/lib/xamxam/types";

export type LeerKhassaideBook = KhassaideBook & { verses: BookVerse[] };

type LeerXassidaWithRelations = LeerXassida & {
  versets: {
    id: string;
    numero: number;
    arabe: string;
    translitteration: string;
    traduction: string;
  }[];
  pdfs: LeerXassidaPDF[];
};

function getPublicPdfUrl(pdf: LeerXassidaPDF): string {
  const candidate = pdf.url.trim() || pdf.file?.trim() || "";
  if (!candidate) return "";

  try {
    const url = new URL(candidate);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    // Relative Django media paths are resolved against the LEER backend.
  }

  const baseUrl = process.env.LEER_API_URL || "https://leer-backend.vercel.app";
  const path = candidate
    .replace(/^\/+/, "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  return new URL(
    path.startsWith("media/") ? path : `media/${path}`,
    `${baseUrl.replace(/\/+$/, "")}/`
  ).href;
}

function toKhassaideBook(xassida: LeerXassidaWithRelations): LeerKhassaideBook {
  const files = xassida.pdfs.flatMap((pdf) => {
    const url = getPublicPdfUrl(pdf);
    return url ? [`${pdf.name}|${url}`] : [];
  });

  return {
    id: `leer_${xassida.id}`,
    title: xassida.titre,
    arabicTitle: xassida.titre_arabe || null,
    author: xassida.auteur,
    language: "ARABE",
    category: xassida.categorie || null,
    description: xassida.description || null,
    type: "Xassida LEER",
    vers: xassida.versets.length || null,
    metre: null,
    annee: null,
    tags: ["LEER", ...(xassida.categorie ? [xassida.categorie] : [])],
    files,
    verses: xassida.versets.map((verse) => ({
      arabic: verse.arabe,
      transliteration: verse.translitteration,
      translation: verse.traduction,
    })),
    coverUrl: null,
    pdfUrl: files[0]?.split("|").slice(1).join("|") ?? "",
    featured: false,
  };
}

export async function loadLeerXassidas(): Promise<KhassaideBook[]> {
  if (!process.env.LEER_DATABASE_URL) return [];

  const xassidas = await leerPrisma.leerXassida.findMany({
    include: {
      versets: { orderBy: { numero: "asc" } },
      pdfs: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { titre: "asc" },
  });

  return xassidas.map(toKhassaideBook);
}

export async function loadLeerXassida(id: string): Promise<LeerKhassaideBook | null> {
  if (!process.env.LEER_DATABASE_URL) return null;

  const xassida = await leerPrisma.leerXassida.findUnique({
    where: { id },
    include: {
      versets: { orderBy: { numero: "asc" } },
      pdfs: { orderBy: { createdAt: "asc" } },
    },
  });

  return xassida ? toKhassaideBook(xassida) : null;
}
