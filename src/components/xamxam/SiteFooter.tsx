import Image from "next/image";
import Link from "next/link";

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#25F4EE"
        d="M16.8 3.2c.6 2.1 1.9 3.5 4 4v3.2a9 9 0 0 1-4-1.4v6.2a6.1 6.1 0 1 1-5.3-6v3.4a2.7 2.7 0 1 0 1.9 2.6V2.8h3.1c0 .1.1.3.3.4Z"
        transform="translate(-1 -1)"
      />
      <path
        fill="#FE2C55"
        d="M16.8 3.2c.6 2.1 1.9 3.5 4 4v3.2a9 9 0 0 1-4-1.4v6.2a6.1 6.1 0 1 1-5.3-6v3.4a2.7 2.7 0 1 0 1.9 2.6V2.8h3.1c0 .1.1.3.3.4Z"
        transform="translate(1 1)"
      />
      <path
        fill="currentColor"
        d="M16.8 3.2c.6 2.1 1.9 3.5 4 4v3.2a9 9 0 0 1-4-1.4v6.2a6.1 6.1 0 1 1-5.3-6v3.4a2.7 2.7 0 1 0 1.9 2.6V2.8h3.1c0 .1.1.3.3.4Z"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <defs>
        <linearGradient id="instagram-gradient" x1="0" x2="1" y1="1" y2="0">
          <stop offset="0" stopColor="#FFC107" />
          <stop offset=".5" stopColor="#F44336" />
          <stop offset="1" stopColor="#9C27B0" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        fill="none"
        stroke="url(#instagram-gradient)"
        strokeWidth="2"
      />
      <circle
        cx="12"
        cy="12"
        r="4"
        fill="none"
        stroke="url(#instagram-gradient)"
        strokeWidth="2"
      />
      <circle cx="17.5" cy="6.8" r="1.2" fill="#F44336" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#FF0033"
        d="M23 7.1a3 3 0 0 0-2.1-2.2C19.1 4.4 12 4.4 12 4.4s-7.1 0-8.9.5A3 3 0 0 0 1 7.1 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.9 3 3 0 0 0 2.1 2.2c1.8.5 8.9.5 8.9.5s7.1 0 8.9-.5a3 3 0 0 0 2.1-2.2 31 31 0 0 0 .5-4.9 31 31 0 0 0-.5-4.9Z"
      />
      <path fill="#fff" d="m9.7 15.5 6-3.5-6-3.5v7Z" />
    </svg>
  );
}

const socialNetworks = [
  { label: "TikTok", href: "https://www.tiktok.com/", Icon: TikTokIcon },
  { label: "Instagram", href: "https://www.instagram.com/", Icon: InstagramIcon },
  { label: "YouTube", href: "https://www.youtube.com/", Icon: YouTubeIcon },
];

const links = [
  { href: "/xamxam", label: "Accueil" },
  { href: "/xamxam/livres", label: "Xassida" },
  { href: "/xamxam/coran", label: "Coran" },
  { href: "/xamxam/prieres", label: "Prières & Qibla" },
  { href: "/xamxam/cheikh", label: "Le Cheikh" },
  { href: "/xamxam/agenda", label: "Agenda" },
  { href: "/xamxam/favoris", label: "Favoris" },
  { href: "/xamxam/playlists", label: "Playlists" },
  { href: "/xamxam/videos", label: "Vidéos" },
  { href: "/xamxam/wirds", label: "Wirds" },
  { href: "/xamxam/admin/login", label: "Espace administrateur" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-[#8a6420]/15 bg-[#faf6ec] px-5 pb-28 pt-10 dark:border-[#e8c87a]/10 dark:bg-[#1b1710] md:pb-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.15fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#8a6420]/25 bg-white shadow-[0_0_20px_rgba(201,151,58,0.16)] dark:border-[#e8c87a]/20 dark:bg-[#241d14] dark:shadow-[0_0_20px_rgba(232,200,122,0.16)]">
                <Image
                  src="/xamxam-icons/logo-mark.png"
                  alt="Majalis"
                  width={40}
                  height={40}
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="font-[family-name:var(--font-xamxam-display)] text-xl font-semibold text-[#241d14] dark:text-[#f4ecd8]">
                Majalis
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#241d14]/70 dark:text-[#f4ecd8]/60">
              Bibliothèque numérique dédiée aux enseignements de Serigne Touba
              Cheikh Ahmadou Bamba, en wolof, en français et en arabe.
            </p>
          </div>

          <nav aria-label="Navigation du pied de page">
            <h2 className="font-[family-name:var(--font-xamxam-display)] text-base font-semibold text-[#241d14] dark:text-[#f4ecd8]">
              Explorer
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#241d14]/70 dark:text-[#f4ecd8]/60">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-[#8a6420] dark:hover:text-[#e8c87a]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="footer-contact-title">
            <h2
              id="footer-contact-title"
              className="font-[family-name:var(--font-xamxam-display)] text-base font-semibold text-[#241d14] dark:text-[#f4ecd8]"
            >
              Contact
            </h2>
            <address className="mt-3 space-y-3 text-sm not-italic text-[#241d14]/70 dark:text-[#f4ecd8]/60">
              <a
                href="mailto:contact@majalis.sn"
                className="block transition-colors hover:text-[#8a6420] dark:hover:text-[#e8c87a]"
              >
                contact@majalis.sn
              </a>
              <a
                href="tel:+221778401904"
                className="block transition-colors hover:text-[#8a6420] dark:hover:text-[#e8c87a]"
              >
                +221 77 840 19 04
              </a>
              <a
                href="https://wa.me/221778401904"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-full border border-[#8a6420]/25 px-3 py-1.5 text-xs font-medium text-[#8a6420] transition-colors hover:bg-[#8a6420]/10 dark:border-[#e8c87a]/25 dark:text-[#e8c87a] dark:hover:bg-[#e8c87a]/10"
              >
                Contacter sur WhatsApp
              </a>
            </address>
          </section>

          <section aria-labelledby="footer-social-title">
            <h2
              id="footer-social-title"
              className="font-[family-name:var(--font-xamxam-display)] text-base font-semibold text-[#241d14] dark:text-[#f4ecd8]"
            >
              Suivez-nous
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {socialNetworks.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-full border border-[#8a6420]/20 bg-white/70 px-3 py-2 text-xs font-medium text-[#241d14] transition-colors hover:border-[#8a6420]/50 hover:bg-[#8a6420]/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a6420] dark:border-[#e8c87a]/15 dark:bg-white/[0.03] dark:text-[#f4ecd8] dark:hover:border-[#e8c87a]/40 dark:hover:bg-[#e8c87a]/5 dark:focus-visible:outline-[#e8c87a]"
                  >
                    <Icon />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-semibold tracking-wide text-[#8a6420] dark:text-[#e8c87a]">
              XAMXAM-MAJALIS
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#241d14]/65 dark:text-[#f4ecd8]/55">
              Retrouvez-nous sous ce nom sur nos réseaux sociaux.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[#8a6420]/15 pt-5 text-[11px] text-[#241d14]/50 dark:border-[#e8c87a]/10 dark:text-[#f4ecd8]/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Majalis — Bibliothèque numérique.</p>
          <p>Développé par seexbasscode.</p>
        </div>
      </div>
    </footer>
  );
}
