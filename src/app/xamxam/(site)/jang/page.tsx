import type { Metadata } from "next";
import JangCatalog from "@/components/xamxam/JangCatalog";
import { loadJangXassidas } from "@/lib/xamxam/jang-server";

export const metadata: Metadata = {
  title: "Majalis — Jàng XamXam",
  description:
    "Chercher le savoir, un passage à la fois : étudiez les xassidas de Serigne Touba avec écoute, compréhension, mémorisation et quiz.",
};

export default async function JangPage() {
  const xassidas = await loadJangXassidas();
  return <JangCatalog xassidas={xassidas} />;
}
