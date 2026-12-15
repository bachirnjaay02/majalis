"use client";

import { useState } from "react";
import type { XamXamWird } from "@prisma/client";
import { isRtl, languageBadgeClasses, languageLabels } from "@/lib/xamxam/labels";
import TasbihCounter3D from "@/components/xamxam/TasbihCounter3D";

function getTarget(content: string): number {
  const counts = Array.from(
    content.matchAll(/(\d+)\s*[x×]|[x×]\s*(\d+)/gi),
    (match) => Number(match[1] ?? match[2])
  );
  return counts.length ? Math.max(...counts) : 33;
}

export default function WirdCard({
  wird,
  initialExpanded = true,
}: {
  wird: XamXamWird;
  initialExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const rtl = isRtl(wird.language);
  const target = getTarget(wird.content);

  return (
    <div className="rounded-2xl border border-[#f3d27a]/20 bg-[#fffdf8] p-5 dark:border-[#e8c87a]/15 dark:bg-[#1b1710]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-[family-name:var(--font-xamxam-display)] text-lg font-semibold text-[#241d14] dark:text-[#f3e9d2]">
            {wird.title}
          </h3>
          {wird.moment && (
            <p className="mt-0.5 text-xs text-[#8a6420] dark:text-[#f3d27a]">{wird.moment}</p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${languageBadgeClasses[wird.language]}`}
        >
          {languageLabels[wird.language]}
        </span>
      </div>

      <div
        className={`mt-4 ${
          expanded
            ? "grid grid-cols-1 items-start gap-5"
            : ""
        }`}
      >
        <p
          dir={rtl ? "rtl" : "ltr"}
          lang={rtl ? "ar" : undefined}
          className={`whitespace-pre-line text-center text-base leading-relaxed text-[#241d14]/80 dark:text-[#f3e9d2]/80 ${
            rtl ? "font-[family-name:var(--font-xamxam-arabic)] text-2xl leading-[2.1]" : ""
          } ${expanded ? "" : "line-clamp-4"}`}
        >
          {wird.content}
        </p>
        {expanded && (
          <TasbihCounter3D
            key={wird.id}
            compact
            initialTarget={target}
            variant="light"
          />
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="text-xs font-medium text-[#8a6420] hover:underline dark:text-[#f3d27a]"
        >
          {expanded ? "Réduire la lecture" : "Lire avec le chapelet"}
        </button>
        {wird.audioUrl && (
          <audio controls src={wird.audioUrl} className="h-8 max-w-full flex-1" />
        )}
      </div>
    </div>
  );
}
