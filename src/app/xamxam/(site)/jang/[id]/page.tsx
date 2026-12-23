import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JangStudyView from "@/components/xamxam/JangStudyView";
import { loadJangXassida } from "@/lib/xamxam/jang-server";

export const metadata: Metadata = {
  title: "Majalis — Étude Jàng XamXam",
};

export default async function JangDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ passage?: string }>;
}) {
  const { id } = await params;
  const { passage } = await searchParams;
  const xassida = await loadJangXassida(decodeURIComponent(id));
  if (!xassida) notFound();

  const parsedPassage = Number.parseInt(passage ?? "1", 10);
  const initialPassage =
    Number.isFinite(parsedPassage) && parsedPassage >= 1 ? parsedPassage : 1;

  return <JangStudyView xassida={xassida} initialPassage={initialPassage} />;
}
