"use client";

import { useState } from "react";
import type { XamXamVideo } from "@prisma/client";
import AnimatedSection from "@/components/xamxam/AnimatedSection";
import VideoCard from "@/components/xamxam/VideoCard";

export default function VideoLibrary({
  videos,
  categories,
}: {
  videos: XamXamVideo[];
  categories: string[];
}) {
  const [activeCategory, setActiveCategory] = useState("");
  const visibleVideos = activeCategory
    ? videos.filter((video) => video.category?.trim() === activeCategory)
    : videos;

  return (
    <>
      {categories.length > 0 && (
        <div className="mt-8">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-[#241d14]/50 dark:text-[#f3e9d2]/50">
            Classer par catégorie
          </p>
          <div
            aria-label="Filtrer les vidéos par catégorie"
            className="flex flex-wrap gap-2"
          >
            {["", ...categories].map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-gradient-to-r from-[#f3dd9f] via-[#e8c87a] to-[#c9a24a] text-[#241d14]"
                      : "border border-[#8a6420]/20 text-[#241d14]/70 hover:border-[#8a6420]/50 hover:text-[#241d14] dark:border-[#e8c87a]/15 dark:text-[#f4ecd8]/65 dark:hover:border-[#e8c87a]/40 dark:hover:text-[#f4ecd8]"
                  }`}
                >
                  {category || "Toutes"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleVideos.map((video, index) => (
          <AnimatedSection key={video.id} delay={Math.min(index * 0.05, 0.3)}>
            <VideoCard video={video} />
          </AnimatedSection>
        ))}
      </div>
    </>
  );
}
