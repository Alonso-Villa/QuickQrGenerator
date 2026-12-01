import { QrGenerator } from "@/components/qr-generator";
import { ORGANIZATION, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/constants";

const organizationId = `${ORGANIZATION.url}#organization`;
const websiteId = `${SITE_URL}/#website`;

// https://developers.google.com/search/docs/appearance/structured-data/software-app
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: ["QuickQR", "Free QR Code Generator"],
      inLanguage: ["en", "es"],
      publisher: { "@id": organizationId },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      url: `${SITE_URL}/`,
      name: "QuickQR – Free QR Code Generator",
      description: SITE_DESCRIPTION,
      image: `${SITE_URL}/opengraph-image.png`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and a modern web browser",
      inLanguage: ["en", "es"],
      isAccessibleForFree: true,
      featureList: [
        "QR codes for links, text, email, phone, Wi-Fi and more",
        "Custom code and background colors, or a transparent background",
        "Rounded modules and outline",
        "Logo in the center of the code",
        "Caption below the code",
        "High-resolution PNG download",
      ],
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isPartOf: { "@id": websiteId },
      publisher: { "@id": organizationId },
    },
    {
      "@type": "Organization",
      "@id": organizationId,
      name: ORGANIZATION.name,
      url: ORGANIZATION.url,
      email: ORGANIZATION.email,
      logo: `${SITE_URL}/images/softwarelabx-logo.webp`,
      sameAs: ORGANIZATION.sameAs,
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <QrGenerator />
    </>
  );
}
