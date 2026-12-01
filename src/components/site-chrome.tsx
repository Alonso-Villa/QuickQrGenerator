/* eslint-disable @next/next/no-img-element -- static export serves images as-is */
import type { CSSProperties } from "react";

import {
  CONTACT_EMAIL,
  INSTAGRAM_URL,
  LOCATION_LABEL,
  LOCATION_URL,
  WEBSITE_URL,
} from "@/lib/constants";
import type { Strings } from "@/lib/i18n";
import { ChevronLeftIcon, MailIcon, MapPinIcon } from "./ui/icons";

type Track = (destination: string, href: string) => void;

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function TintedImage({ src, className, style }: { src: string; className: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      className={`tinted-image inline-block ${className}`}
      style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})`, ...style }}
    />
  );
}

export function LanguageToggle({ t, onToggle }: { t: Strings; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={t.languageToggleTooltip}
      aria-label={t.languageToggleTooltip}
      className="flex size-14 flex-col items-center justify-center rounded-full transition hover:bg-gray-400/30 focus-visible:outline-2 focus-visible:outline-light-blue"
    >
      <span className="font-bold text-light-blue">{t.languageToggleShort}</span>
      <span className="text-[8px] leading-none">{t.languageToggleName}</span>
    </button>
  );
}

interface HeaderProps {
  t: Strings;
  showBrand: boolean;
  onToggleLanguage: () => void;
  onStartOver: () => void;
}

export function SiteHeader({ t, showBrand, onToggleLanguage, onStartOver }: HeaderProps) {
  return (
    <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-2.5 py-2.5 wide:min-h-[100px] wide:pr-[35px]">
      {showBrand ? (
        <div className="flex items-center gap-1 wide:gap-2.5">
          <button
            type="button"
            onClick={onStartOver}
            title={t.startOver}
            aria-label={t.startOver}
            className="rounded-full p-2 transition hover:bg-gray-400/30 focus-visible:outline-2 focus-visible:outline-light-blue"
          >
            <ChevronLeftIcon size={30} strokeWidth={2.5} />
          </button>
          <img src="/images/quickqr-logo.webp" alt="" width={300} height={297} className="size-12 wide:size-20" />
          <div className="flex flex-col leading-tight font-bold">
            <span className="text-xl wide:text-3xl">QuickQR</span>
            <span className="text-base text-light-blue wide:text-2xl">Generator</span>
          </div>
        </div>
      ) : (
        <span />
      )}
      <LanguageToggle t={t} onToggle={onToggleLanguage} />
    </header>
  );
}

export function PoweredBy({
  label,
  destination,
  onTrack,
}: {
  label: string;
  destination: string;
  onTrack: Track;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px]">{label}</span>
      <a
        href={WEBSITE_URL}
        {...external}
        onClick={() => onTrack(destination, WEBSITE_URL)}
        aria-label="SoftwareLab X"
        className="rounded-lg p-2 text-light-blue transition hover:opacity-80"
      >
        <TintedImage src="/images/softwarelabx-tagline.webp" className="h-[27px] w-[150px]" />
      </a>
    </div>
  );
}

export function SiteFooter({ t, onTrack }: { t: Strings; onTrack: Track }) {
  const mailto = `mailto:${CONTACT_EMAIL}?${new URLSearchParams({
    subject: t.emailSubject,
    body: t.emailBody,
  })
    .toString()
    .replace(/\+/g, "%20")}`;

  return (
    <footer className="bg-dark-blue text-white">
      <div className="flex flex-col items-center justify-between gap-6 px-[30px] py-5 wide:min-h-[200px] wide:flex-row wide:px-[100px]">
        <div className="flex flex-col items-center gap-1 text-sm wide:items-start">
          <a
            href={mailto}
            onClick={() => onTrack("contact_email", mailto)}
            className="flex items-center gap-2 rounded px-2 py-1.5 hover:underline"
          >
            <MailIcon size={15} />
            {CONTACT_EMAIL}
          </a>
          <a
            href={LOCATION_URL}
            {...external}
            onClick={() => onTrack("location_map", LOCATION_URL)}
            className="flex items-center gap-2 rounded px-2 py-1.5 hover:underline"
          >
            <MapPinIcon size={15} />
            {LOCATION_LABEL}
          </a>
          <p className="mt-4 px-2 font-bold">{t.followUs}</p>
          <a
            href={INSTAGRAM_URL}
            {...external}
            onClick={() => onTrack("instagram", INSTAGRAM_URL)}
            aria-label="Instagram"
            className="rounded-full p-2 transition hover:bg-white/10"
          >
            <TintedImage src="/images/instagram.png" className="size-[25px] text-white" />
          </a>
        </div>

        <div className="flex flex-col items-center gap-2">
          <a
            href={WEBSITE_URL}
            {...external}
            onClick={() => onTrack("company_website", WEBSITE_URL)}
            className="rounded-lg p-2 transition hover:bg-white/10"
          >
            <img
              src="/images/softwarelabx-logo.webp"
              alt="SoftwareLab X"
              width={200}
              height={221}
              loading="lazy"
              decoding="async"
              className="h-auto w-[100px]"
            />
          </a>
          <p className="text-xs font-bold">{t.rightsReserved}</p>
        </div>
      </div>
    </footer>
  );
}
