import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Prisma, type XamXamLanguage } from "@prisma/client";
import BookCard from "@/components/xamxam/BookCard";
import LibraryFilters from "@/components/xamxam/LibraryFilters";
import AnimatedSection from "@/components/xamxam/AnimatedSection";
import { demoBooks } from "@/lib/xamxam/demo-data";
import { withFallback } from "@/lib/xamxam/safe-query";
import type { KhassaideBook } from "@/lib/xamxam/types";
import { loadLeerXassidas } from "@/lib/leer/xassidas";

export const metadata: Metadata = {
  title: "Majalis — Les livres",
};

const validLanguages = new Set(["WOLOF", "FRANCAIS", "ARABE"]);

type BookFilters = { lang?: string; q?: string; categorie?: string };

function filterDemoBooks({ lang, q, categorie }: BookFilters): KhassaideBook[] {
  const query = q?.trim().toLowerCase();
  return demoBooks.filter((book) => {
    if (lang && validLanguages.has(lang) && book.language !== (lang as XamXamLanguage)) {
      return false;
    }
    if (categorie && book.category !== categorie) return false;
    if (query) {
      const haystack = [
        book.title,
        book.arabicTitle,
        book.author,
        book.category,
        book.description,
        book.type,
        ...book.tags,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function filterBooks(books: KhassaideBook[], { lang, q, categorie }: BookFilters) {
  const query = q?.trim().toLowerCase();
  return books.filter((book) => {
    if (lang && validLanguages.has(lang) && book.language !== lang) return false;
    if (categorie && book.category !== categorie) return false;
    if (query) {
      const haystack = [
        book.title,
        book.arabicTitle,
        book.author,
        book.category,
        book.description,
        book.type,
        ...book.tags,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function demoCategories(): string[] {
  return Array.from(
    new Set(demoBooks.map((book) => book.category).filter((c): c is string => !!c))
  );
}

export default async function LivresPage({
  searchParams,
}: {
  searchParams: Promise<BookFilters>;
}) {
  const { lang, q, categorie } = await searchParams;

  const where: Prisma.XamXamBookWhereInput = {
    ...(lang && validLanguages.has(lang)
      ? { language: lang as XamXamLanguage }
      : {}),
    ...(categorie ? { category: categorie } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { arabicTitle: { contains: q } },
            { category: { contains: q, mode: "insensitive" } },
            { type: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { tags: { has: q } },
          ],
        }
      : {}),
  };

  const [books, categories, leerBooks] = await Promise.all([
    withFallback<KhassaideBook[]>(
      () =>
        prisma.xamXamBook.findMany({
          where,
          orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        }),
      filterDemoBooks({ lang, q, categorie })
    ),
    withFallback(
      () =>
        prisma.xamXamBook
          .findMany({
            distinct: ["category"],
            select: { category: true },
            where: { category: { not: null } },
          })
          .then((rows) =>
            rows.map((r) => r.category).filter((c): c is string => !!c)
          ),
      demoCategories()
    ),
    loadLeerXassidas(),
  ]);

  const filteredLeerBooks = filterBooks(leerBooks, { lang, q, categorie });
  const allBooks = [...books, ...filteredLeerBooks];
  const allCategories = Array.from(
    new Set([
      ...categories,
      ...leerBooks
        .map((book) => book.category)
        .filter((category): category is string => Boolean(category)),
    ])
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <AnimatedSection>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
              Majalis
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-3xl font-semibold text-[#241d14] dark:text-[#f4ecd8] md:text-4xl">
              Les livres de Serigne Touba
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[#241d14]/65 dark:text-[#f4ecd8]/60 md:text-base">
              Parcourez et filtrez les écrits de Cheikh Ahmadou Bamba en wolof,
              français et arabe. Touchez une couverture pour ouvrir la fiche du
              khassaïde, ses métadonnées et ses fichiers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start">
            <Link
              href="/xamxam/jang"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#f3dd9f] via-[#e8c87a] to-[#c9a24a] px-4 py-2 text-sm font-semibold text-[#241d14] transition-transform hover:scale-[1.02]"
            >
              {/* <span aria-hidden="true">✦</span> */}
              Jàng XamXam
            </Link>
            <Link
              href="/xamxam/favoris"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#8a6420]/25 bg-[#8a6420]/[0.06] px-4 py-2 text-sm font-medium text-[#8a6420] transition-colors hover:bg-[#8a6420]/[0.12] dark:border-[#e8c87a]/25 dark:bg-[#e8c87a]/[0.06] dark:text-[#e8c87a] dark:hover:bg-[#e8c87a]/[0.12]"
            >
              <span aria-hidden="true">♡</span>
              Mes favoris
            </Link>
          </div>
        </div>
      </AnimatedSection>

      <div className="mt-8">
        <LibraryFilters categories={allCategories} />
      </div>

      {books.length === 0 && filteredLeerBooks.length === 0 ? (
        <div className="kx-panel mt-12 rounded-3xl p-8 text-center">
          <p className="text-sm text-[#241d14]/60 dark:text-[#f4ecd8]/60">
            Aucun livre ne correspond à votre recherche pour le moment.
          </p>
        </div>
      ) : books.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {books.map((book, i) => (
            <AnimatedSection key={book.id} delay={Math.min(i * 0.04, 0.3)}>
              <BookCard book={book} related={allBooks} />
            </AnimatedSection>
          ))}
        </div>
      ) : null}

      {filteredLeerBooks.length > 0 && (
        <section className={books.length > 0 ? "mt-12" : "mt-8"}>
          <AnimatedSection>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#8a6420] dark:text-[#e8c87a]">
              Bibliothèque LEER
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-2xl font-semibold text-[#241d14] dark:text-[#f4ecd8]">
              Xassidas
            </h2>
          </AnimatedSection>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {filteredLeerBooks.map((book, i) => (
              <AnimatedSection key={book.id} delay={Math.min(i * 0.04, 0.3)}>
                <BookCard book={book} related={allBooks} />
              </AnimatedSection>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
