"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

import { STRIPE_BUY_BUTTON_ID, STRIPE_PUBLISHABLE_KEY, STRIPE_SCRIPT_URL } from "@/lib/constants";
import type { Strings } from "@/lib/i18n";

interface StripeSupportProps {
  t: Strings;
  onPressed: () => void;
  onReady: () => void;
}

const MIN_RENDERED_HEIGHT = 120;

/** "Like this tool?" section with the Stripe Buy Button web component. */
export function StripeSupport({ t, onPressed, onReady }: StripeSupportProps) {
  const buttonRef = useRef<HTMLElement>(null);
  const callbacks = useRef({ onPressed, onReady });
  useEffect(() => {
    callbacks.current = { onPressed, onReady };
  });

  // Report "ready" once Stripe has rendered its iframe.
  useEffect(() => {
    let reported = false;
    const probe = window.setInterval(() => {
      const el = buttonRef.current;
      const iframe = el?.shadowRoot?.querySelector("iframe") ?? el?.querySelector("iframe");
      const height = Math.max(iframe?.getBoundingClientRect().height ?? 0, el?.scrollHeight ?? 0);
      if (!reported && height >= MIN_RENDERED_HEIGHT) {
        reported = true;
        window.clearInterval(probe);
        callbacks.current.onReady();
      }
    }, 250);
    const giveUp = window.setTimeout(() => window.clearInterval(probe), 30_000);
    return () => {
      window.clearInterval(probe);
      window.clearTimeout(giveUp);
    };
  }, []);

  // Clicks inside a cross-origin iframe don't bubble; detect focus moving into it instead.
  useEffect(() => {
    const onBlur = () => {
      window.setTimeout(() => {
        const el = buttonRef.current;
        const active = document.activeElement;
        if (el && active && (active === el || el.contains(active))) {
          callbacks.current.onPressed();
        }
      }, 0);
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  return (
    <section className="flex flex-col items-center pt-6 text-center">
      <Script src={STRIPE_SCRIPT_URL} strategy="afterInteractive" />
      <h3 className="text-[22px] font-bold">{t.supportTitle}</h3>
      <div className="mt-4 w-full max-w-[280px] wide:max-w-[320px]">
        <stripe-buy-button
          ref={buttonRef}
          buy-button-id={STRIPE_BUY_BUTTON_ID}
          publishable-key={STRIPE_PUBLISHABLE_KEY}
          class="block w-full"
        />
      </div>
      <p className="mt-2 max-w-[320px] text-sm leading-normal wide:max-w-[460px]">{t.supportBody}</p>
    </section>
  );
}
