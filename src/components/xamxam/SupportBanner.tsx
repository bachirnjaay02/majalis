"use client";

import Image from "next/image";
import AnimatedSection from "@/components/xamxam/AnimatedSection";

type SupportChannel = {
  id: "wave" | "orange-money";
  label: string;
  href: string;
  logo: string;
  logoWidth: number;
  logoHeight: number;
  logoClassName: string;
  accentClassName: string;
};

const SUPPORT_CHANNELS: readonly SupportChannel[] = [
  {
    id: "wave",
    label: "Wave",
    href: "https://pay.wave.com/m/M_sn_fHmT9zLDs9Kc/c/sn/",
    logo: "/wave.png",
    logoWidth: 28,
    logoHeight: 28,
    logoClassName: "h-7 w-7 shrink-0 rounded-lg object-cover",
    accentClassName:
      "hover:border-[#1dc4ff]/60 hover:bg-[#1dc4ff]/10 focus-visible:outline-[#0b86b8] dark:hover:border-[#6fd9ff]/50 dark:hover:bg-[#1dc4ff]/10 dark:focus-visible:outline-[#6fd9ff]",
  },
  {
    id: "orange-money",
    label: "Orange Money",
    href: "https://qrcode.orange.sn/dcWNioZeQegT07mJ9XHQCP",
    logo: "/orange-money.png",
    logoWidth: 42,
    logoHeight: 28,
    logoClassName:
      "h-7 w-auto shrink-0 rounded-md bg-white px-1 py-0.5 object-contain",
    accentClassName:
      "hover:border-[#ff7900]/60 hover:bg-[#ff7900]/10 focus-visible:outline-[#c95f00] dark:hover:border-[#ff9c42]/50 dark:hover:bg-[#ff7900]/10 dark:focus-visible:outline-[#ff9c42]",
  },
];

function MarqueeContent() {
  return (
    <span className="inline-flex shrink-0 items-center gap-4 pr-8 text-xs font-medium text-[#241d14]/80 dark:text-[#f4ecd8]/80">
      <span className="text-[#8a6420] dark:text-[#e8c87a]">✦</span>
      <span>
        Soutenez Majalis pour préserver et partager les enseignements de Serigne
        Touba
      </span>
      <span className="text-[#8a6420]/50 dark:text-[#e8c87a]/40">·</span>
      <span className="font-semibold text-[#0b86b8] dark:text-[#6fd9ff]">
        Wave
      </span>
      <span className="text-[#8a6420]/50 dark:text-[#e8c87a]/40">&amp;</span>
      <span className="font-semibold text-[#c95f00] dark:text-[#ff9c42]">
        Orange Money
      </span>
      <span className="text-[#8a6420]/50 dark:text-[#e8c87a]/40">·</span>
      <span>Chaque geste compte, Jërëjëf</span>
    </span>
  );
}

export default function SupportBanner() {
  return (
    <AnimatedSection>
      <aside
        aria-labelledby="support-banner-title"
        className="kx-panel overflow-hidden rounded-2xl border-[#8a6420]/25 dark:border-[#e8c87a]/20"
      >
        <div className="mj-marquee flex items-center border-b border-[#8a6420]/15 bg-[#8a6420]/[0.05] px-3 py-2 dark:border-[#e8c87a]/10 dark:bg-[#e8c87a]/[0.04]">
          <span
            id="support-banner-title"
            className="mr-3 shrink-0 rounded-full bg-gradient-to-r from-[#f3dd9f] via-[#e8c87a] to-[#c9a24a] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#241d14]"
          >
            Soutien
          </span>
          <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="mj-marquee-track">
              <MarqueeContent />
              <div aria-hidden="true" className="inline-flex shrink-0">
                <MarqueeContent />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#241d14]/70 dark:text-[#f4ecd8]/65">
            Contribuer facilement par lien mobile money :
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            {SUPPORT_CHANNELS.map((channel) => {
              const baseClassName =
                "inline-flex items-center gap-2 rounded-full border border-[#8a6420]/20 bg-white/75 py-1 pl-1.5 pr-3 text-xs font-medium text-[#241d14] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-[#e8c87a]/15 dark:bg-white/[0.04] dark:text-[#f4ecd8]";

              const content = (
                <>
                  <Image
                    src={channel.logo}
                    alt={channel.label}
                    width={channel.logoWidth}
                    height={channel.logoHeight}
                    className={channel.logoClassName}
                  />
                  <span>{channel.label}</span>
                  <span className="text-[11px] text-[#8a6420] dark:text-[#e8c87a]">
                    {channel.href ? "↗" : "Bientôt"}
                  </span>
                </>
              );

              if (!channel.href) {
                return (
                  <span
                    key={channel.id}
                    aria-disabled="true"
                    title={`Lien ${channel.label} bientôt disponible`}
                    className={`${baseClassName} cursor-not-allowed opacity-65`}
                  >
                    {content}
                  </span>
                );
              }

              return (
                <a
                  key={channel.id}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${baseClassName} ${channel.accentClassName}`}
                >
                  {content}
                </a>
              );
            })}
          </div>
        </div>
      </aside>
    </AnimatedSection>
  );
}
