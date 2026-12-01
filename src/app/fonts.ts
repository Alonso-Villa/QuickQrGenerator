import localFont from "next/font/local";

export const futura = localFont({
  src: [
    { path: "./fonts/futura-book.ttf", weight: "400", style: "normal" },
    { path: "./fonts/futura-medium-italic.ttf", weight: "400", style: "italic" },
    { path: "./fonts/futura-bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-futura",
  display: "swap",
});
