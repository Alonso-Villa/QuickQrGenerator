// Brand palette (ported from the Flutter app).
export const colors = {
  darkBlue: "#032137",
  lightBlue: "#0282C7",
  flashGreen: "#1FD1B9",
  backgroundGrey: "#F8F8F8",
  white: "#FFFFFF",
} as const;

/** Sentinel for "no background" (Flutter's `Colors.transparent`). */
export const TRANSPARENT = "transparent";

// Links & contact.
export const INSTAGRAM_URL = "https://www.instagram.com/softwarelabx/";
export const WEBSITE_URL = "https://softwarelabx.com/";
export const LOCATION_URL = "https://www.google.com/maps/place/Miami,+FL,+USA";
export const LOCATION_LABEL = "Miami, FL, United States of America";
export const CONTACT_EMAIL = "hello@softwarelabx.com";

// SEO.
/** Canonical origin (www host). Keep in sync with the domain configured in Firebase Hosting. */
export const SITE_URL = "https://www.free-qrcode.com";
export const SITE_NAME = "Free QR";
export const SITE_TITLE = "Free QR Code Generator – Custom Colors & Logo | Free QR";
export const SITE_DESCRIPTION =
  "Create free QR codes for links, text, email, Wi-Fi and more. Customize colors, add your logo and a caption, then download a high-quality PNG. No sign-up.";
/** Bump when the page content meaningfully changes; used as the sitemap <lastmod>. */
export const SITE_LAST_UPDATED = "2026-12-01";

export const ORGANIZATION = {
  name: "SoftwareLab X",
  url: "https://softwarelabx.com/",
  email: "hello@softwarelabx.com",
  sameAs: ["https://www.instagram.com/softwarelabx/"],
} as const;

// Analytics identifiers — kept identical to the Flutter build so reports stay continuous.
export const ANALYTICS_SITE_HOST = "freeqr.softwarelabx.com";
export const analyticsIds = {
  platformId: "free_qr",
  platformName: "Free QR",
  toolId: "free_qr_generator",
  toolName: "Free QR Generator",
  schemaVersion: "free_qr_v1",
} as const;

// Third-party embeds.
export const STRIPE_SCRIPT_URL = "https://js.stripe.com/v3/buy-button.js";
export const STRIPE_BUY_BUTTON_ID = "buy_btn_1StauSErS4BEreV5TBeUB31X";
export const STRIPE_PUBLISHABLE_KEY =
  "pk_live_51OmJtBErS4BEreV5UhzYaKOFcnSh7rBR8JhZVHxdoMOdASgGpvv5K7DR5iJObdGIJiMS6eHWhuI1DaiaaCQTi7nB006QQHO4DH";
export const CHATBOT_SCRIPT_URL =
  "https://chatbots--chatbots-586e7.us-east4.hosted.app/widget.js";
export const CHATBOT_AGENT_ID = "aLArVF66ICE1CTdWGxUd";

// Editor defaults.
export const DEFAULT_OUTLINE_WIDTH = 1;
export const DEFAULT_CAPTION_SIZE = 20;

/** Viewport width above which the "large" layout is used (Flutter's ResponsiveWidget). */
export const LARGE_LAYOUT_MIN_WIDTH = 800;
