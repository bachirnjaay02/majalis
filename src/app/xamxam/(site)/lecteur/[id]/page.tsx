import type { Metadata } from "next";
import { notFound } from "next/navigation";
import KhassaideReader from "@/components/xamxam/KhassaideReader";
import { demoBooks } from "@/lib/xamxam/demo-data";
import { withFallback } from "@/lib/xamxam/safe-query";
import { prisma } from "@/lib/prisma";
import { normalizeBookVerses } from "@/lib/xamxam/types";
import { loadLeerXassida } from "@/lib/leer/xassidas";

export const metadata: Metadata = {
  title: "Majalis — Lecteur de khassaïde",
};

export default async function KhassaideReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const isLeerBook = id.startsWith("leer_");
  const leerBook = isLeerBook
    ? await loadLeerXassida(id.slice("leer_".length))
    : null;
  const majalisBook = isLeerBook
    ? null
    : demoBooks.find((demo) => demo.id === id) ??
      (await withFallback(
        () => prisma.xamXamBook.findUnique({ where: { id } }),
        null
      ));
  const book = leerBook ?? majalisBook;

  if (!book) notFound();

  const verses = leerBook
    ? leerBook.verses
    : majalisBook && "verses" in majalisBook
      ? normalizeBookVerses(majalisBook.verses)
      : [];

  return (
    <KhassaideReader
      id={book.id}
      title={book.title}
      arabicTitle={book.arabicTitle}
      author={book.author}
      pdfUrl={book.pdfUrl}
      verses={verses}
    />
  );
}
