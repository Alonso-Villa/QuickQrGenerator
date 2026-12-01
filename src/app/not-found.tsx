/* eslint-disable @next/next/no-img-element -- static export serves images as-is */
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-5 text-center">
      <img src="/images/quickqr-logo.webp" alt="" width={300} height={297} className="size-[100px]" />
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="max-w-md text-dark-blue/80">
        This page doesn&apos;t exist. Head back to the generator to create your free QR code.
      </p>
      <Link
        href="/"
        className="rounded-full bg-dark-blue px-8 py-4 text-xl text-white shadow-lg transition hover:brightness-110"
      >
        Create a QR code
      </Link>
    </main>
  );
}
