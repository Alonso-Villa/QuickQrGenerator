import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";

import {
  CHATBOT_AGENT_ID,
  CHATBOT_SCRIPT_URL,
  ORGANIZATION,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/constants";
import { futura } from "./fonts";
import "./globals.css";

// Optional: Search Console "HTML tag" verification token, set at build time.
// (A Domain property verified via DNS TXT record needs nothing here.)
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

// Icons (favicon.ico, icon.png, apple-icon.png), manifest, OG/Twitter images,
// robots.txt and sitemap.xml come from the file conventions in this folder.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: "utilities",
  creator: ORGANIZATION.name,
  publisher: ORGANIZATION.name,
  authors: [{ name: ORGANIZATION.name, url: ORGANIZATION.url }],
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: googleVerification ? { google: googleVerification } : undefined,
  formatDetection: { telephone: false, address: false, email: false },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    alternateLocale: ["es_ES"],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#F8F8F8",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={futura.variable}>
      <body className="min-h-svh">
        {children}
        <Script src={CHATBOT_SCRIPT_URL} data-agent={CHATBOT_AGENT_ID} strategy="lazyOnload" />
      </body>
    </html>
  );
}
