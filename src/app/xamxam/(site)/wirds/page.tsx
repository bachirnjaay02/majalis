import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { XamXamLanguage } from "@prisma/client";
import WirdFilters from "@/components/xamxam/WirdFilters";
import AnimatedSection from "@/components/xamxam/AnimatedSection";
import WirdReminderSettings from "@/components/xamxam/WirdReminderSettings";
import WirdReader from "@/components/xamxam/WirdReader";

export const metadata: Metadata = {
  title: "Majalis — Wirds",
};

const validLanguages = new Set(["WOLOF", "FRANCAIS", "ARABE"]);

export default async function WirdsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; moment?: string }>;
}) {
  const { lang, moment } = await searchParams;

  const [wirds, moments, reminderWirds] = await Promise.all([
    prisma.xamXamWird.findMany({
      where: {
        ...(lang && validLanguages.has(lang)
          ? { language: lang as XamXamLanguage }
          : {}),
        ...(moment ? { moment } : {}),
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.xamXamWird
      .findMany({
        distinct: ["moment"],
        select: { moment: true },
        where: { moment: { not: null } },
      })
      .then((rows) => rows.map((r) => r.moment).filter((m): m is string => !!m)),
    prisma.xamXamWird.findMany({
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-5 sm:py-12">
      <AnimatedSection>
        <div className="rounded-3xl bg-[#241d14] px-5 py-6 text-[#f3e9d2] shadow-[0_20px_60px_-32px_rgba(60,45,20,0.55)] sm:px-7">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f3d27a]">
            Wird · Dhikr quotidien
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-xamxam-display)] text-3xl font-semibold md:text-4xl">
            Réciter et compter
          </h1>
          <p className="mt-2 max-w-lg text-sm text-[#f3e9d2]/75">
            Choisissez un Wird, lisez son texte et avancez les perles du chapelet
            à chaque récitation.
          </p>
        </div>
      </AnimatedSection>

      <WirdReminderSettings wirds={reminderWirds} />

      <AnimatedSection delay={0.05}>
        <Link
          href="/xamxam/wirds/mahfuz"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f3d27a]/25 bg-[#241d14] px-5 py-4 transition-colors hover:border-[#f3d27a]/55"
        >
          <span>
            <span className="font-[family-name:var(--font-xamxam-display)] text-lg font-semibold text-[#f3e9d2]">
              Wird Maaxuuz — الورد المأخوذ
            </span>
            <span className="mt-0.5 block text-sm text-[#f3e9d2]/70">
              Lecture phrase par phrase avec translittération et chapelet.
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-gradient-to-r from-[#f3d27a] to-[#c9973a] px-4 py-2 text-sm font-semibold text-[#241d14]">
            Ouvrir →
          </span>
        </Link>
      </AnimatedSection>

      <div className="mt-8">
        <WirdFilters moments={moments} />
      </div>

      {wirds.length === 0 ? (
        <p className="mt-16 text-center text-sm text-[#241d14]/50 dark:text-[#f3e9d2]/50">
          Aucun wird ne correspond à votre recherche pour le moment.
        </p>
      ) : (
        <div className="mt-6">
          <WirdReader wirds={wirds} />
        </div>
      )}
    </div>
  );
}
