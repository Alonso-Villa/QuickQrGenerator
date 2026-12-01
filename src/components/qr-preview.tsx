"use client";

import { useEffect, useRef, useState } from "react";

import { renderQrCard, type QrCardOptions } from "@/lib/qr-render";

interface QrPreviewProps {
  options: QrCardOptions;
  label: string;
}

/** Live canvas preview of the exact card that gets downloaded. */
export function QrPreview({ options, label }: QrPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  // Make sure the caption font (Futura) is loaded before drawing text onto the canvas.
  useEffect(() => {
    let cancelled = false;
    document.fonts
      .load(`700 20px ${options.fontFamily}`)
      .catch(() => undefined)
      .finally(() => !cancelled && setFontsReady(true));
    return () => {
      cancelled = true;
    };
  }, [options.fontFamily]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scale = Math.max(window.devicePixelRatio || 1, 2);
    const layout = renderQrCard(canvas, options, scale);
    setSize((prev) =>
      prev?.width === layout.width && prev.height === layout.height
        ? prev
        : { width: layout.width, height: layout.height },
    );
  }, [options, fontsReady]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className="block h-auto max-w-full"
      style={size ? { width: size.width } : undefined}
    />
  );
}
