import qrcode from "qrcode-generator";

import { TRANSPARENT } from "./constants";

// The Dart `qr` package used by the Flutter app is a port of qrcode-generator and
// encodes text as UTF-8 bytes; do the same so the generated codes are identical.
qrcode.stringToBytes = (s: string) => Array.from(new TextEncoder().encode(s));

export interface QrMatrix {
  size: number;
  isDark(row: number, col: number): boolean;
}

const matrixCache = new Map<string, QrMatrix>();

export function buildQrMatrix(data: string): QrMatrix {
  const cached = matrixCache.get(data);
  if (cached) return cached;

  const qr = qrcode(0, "H");
  qr.addData(data, "Byte");
  qr.make();

  const size = qr.getModuleCount();
  const cells: boolean[] = new Array(size * size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) cells[r * size + c] = qr.isDark(r, c);
  }
  const matrix: QrMatrix = { size, isDark: (r, c) => cells[r * size + c] };

  if (matrixCache.size > 50) matrixCache.clear();
  matrixCache.set(data, matrix);
  return matrix;
}

/** Image drawn in the middle of the code. */
export type CenterImage = CanvasImageSource & { width: number; height: number };

export interface QrCardOptions {
  data: string;
  /** Module, outline and caption colour (`#RRGGBB`). */
  color: string;
  /** Card background (`#RRGGBB` or `"transparent"`). */
  background: string;
  rounded: boolean;
  outline: boolean;
  outlineWidth: number;
  caption: string;
  captionSize: number;
  image: CenterImage | null;
  /** Side of the QR code itself, in CSS px. */
  qrSize: number;
  fontFamily: string;
}

// Card geometry, matching the Flutter preview container.
const CARD_PADDING = 30;
const CARD_RADIUS = 20;
const CAPTION_PADDING_X = 10;
const CAPTION_PADDING_Y = 15;
const CAPTION_LINE_HEIGHT = 1.3;

export interface QrCardLayout {
  width: number;
  height: number;
  inset: number;
  captionLines: string[];
}

function captionFont(opts: QrCardOptions) {
  return `700 ${opts.captionSize}px ${opts.fontFamily}`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const fits = (s: string) => ctx.measureText(s).width <= maxWidth;
  const lines: string[] = [];

  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (fits(candidate)) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = word;
      // Hard-break words that are wider than the card on their own.
      while (!fits(line) && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && !fits(line.slice(0, cut))) cut--;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    lines.push(line);
  }
  return lines;
}

export function layoutQrCard(ctx: CanvasRenderingContext2D, opts: QrCardOptions): QrCardLayout {
  // Flutter's Container insets content by the border width even when the border is transparent.
  const inset = CARD_PADDING + opts.outlineWidth;
  const width = opts.qrSize + inset * 2;

  let captionLines: string[] = [];
  let captionHeight = 0;
  if (opts.caption.length > 0) {
    ctx.save();
    ctx.font = captionFont(opts);
    captionLines = wrapText(ctx, opts.caption, opts.qrSize - CAPTION_PADDING_X * 2);
    ctx.restore();
    captionHeight =
      CAPTION_PADDING_Y * 2 + captionLines.length * opts.captionSize * CAPTION_LINE_HEIGHT;
  }

  return { width, height: opts.qrSize + inset * 2 + captionHeight, inset, captionLines };
}

/** Draws the full card (background, outline, code, caption) at CSS-pixel scale. */
export function drawQrCard(
  ctx: CanvasRenderingContext2D,
  opts: QrCardOptions,
  layout: QrCardLayout,
  /** Device pixels per CSS pixel; used to snap module edges and avoid hairline seams. */
  scale = 1,
) {
  const { width, height, inset, captionLines } = layout;

  ctx.clearRect(0, 0, width, height);

  if (opts.background !== TRANSPARENT) {
    ctx.fillStyle = opts.background;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, CARD_RADIUS);
    ctx.fill();
  }

  if (opts.outline && opts.outlineWidth > 0) {
    const b = opts.outlineWidth;
    ctx.fillStyle = opts.color;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, CARD_RADIUS);
    ctx.roundRect(b, b, width - b * 2, height - b * 2, Math.max(0, CARD_RADIUS - b));
    ctx.fill("evenodd");
  }

  const origin = Math.round(inset * scale) / scale;
  ctx.save();
  ctx.translate(origin, origin);
  drawPrettyQr(ctx, opts, scale);
  ctx.restore();

  if (captionLines.length) {
    const lineHeight = opts.captionSize * CAPTION_LINE_HEIGHT;
    ctx.save();
    ctx.font = captionFont(opts);
    ctx.fillStyle = opts.color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let y = inset + opts.qrSize + CAPTION_PADDING_Y + lineHeight / 2;
    for (const line of captionLines) {
      ctx.fillText(line, width / 2, y);
      y += lineHeight;
    }
    ctx.restore();
  }
}

/**
 * Port of `PrettyQrCodePainter` from pretty_qr_code 2.0.3 (the version the
 * Flutter app shipped with), including its rounded-module algorithm and the
 * cleared centre area for an embedded image.
 */
function drawPrettyQr(ctx: CanvasRenderingContext2D, opts: QrCardOptions, scale: number) {
  const qr = buildQrMatrix(opts.data);
  const n = qr.size;
  const size = opts.qrSize;
  const pixel = size / n;
  // Module edges snapped to whole device pixels so neighbouring modules share an
  // exact boundary (fractional edges leave anti-aliased seams that hurt scanning).
  const edge = (i: number) => Math.round(i * pixel * scale) / scale;
  const cell = (x: number, y: number): Cell => ({
    left: edge(x),
    top: edge(y),
    w: edge(x + 1) - edge(x),
    h: edge(y + 1) - edge(y),
  });

  let deleteCount = 0;
  if (opts.image) {
    // QR "type number" (version) is derived from the module count.
    const typeNumber = (n - 17) / 4;
    if (typeNumber <= 2) deleteCount = typeNumber + 7;
    else if (typeNumber <= 4) deleteCount = typeNumber + 8;
    else deleteCount = typeNumber + 9;

    drawCenterImage(ctx, opts.image, size);
  }

  const cleared = (x: number, y: number) =>
    opts.image != null &&
    x >= deleteCount &&
    y >= deleteCount &&
    x < n - deleteCount &&
    y < n - deleteCount;

  // Padded matrix (1 cell border of `false`), indexed [y][x] like the original.
  const m: boolean[][] = Array.from({ length: n + 2 }, () => new Array(n + 2).fill(false));
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      m[y + 1][x + 1] = !cleared(x, y) && qr.isDark(y, x);
    }
  }

  ctx.fillStyle = opts.color;

  if (!opts.rounded) {
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) {
        if (!m[y + 1][x + 1]) continue;
        const c = cell(x, y);
        ctx.fillRect(c.left, c.top, c.w, c.h);
      }
    }
    return;
  }

  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      if (m[y + 1][x + 1]) {
        drawRoundModule(ctx, m, x + 1, y + 1, cell(x, y));
      } else {
        drawInnerCorners(ctx, m, x + 1, y + 1, cell(x, y));
      }
    }
  }
}

function drawCenterImage(ctx: CanvasRenderingContext2D, image: CenterImage, size: number) {
  // Square of size/4 centred in the code. The original stretched the picture to a
  // square; centre-crop instead so logos keep their proportions.
  const side = size / 4;
  const dx = (size - side) / 2;
  const crop = Math.min(image.width, image.height);
  const sx = (image.width - crop) / 2;
  const sy = (image.height - crop) / 2;
  ctx.drawImage(image, sx, sy, crop, crop, dx, dx, side, side);
}

interface Cell {
  left: number;
  top: number;
  w: number;
  h: number;
}

function drawRoundModule(
  ctx: CanvasRenderingContext2D,
  m: boolean[][],
  x: number,
  y: number,
  { left, top, w, h }: Cell,
) {
  const below = m[y + 1][x];
  const right = m[y][x + 1];
  const above = m[y - 1][x];
  const leftN = m[y][x - 1];

  ctx.beginPath();
  if (!below && !right && !above && !leftN) {
    // Isolated dot.
    ctx.roundRect(left, top, w, h, 2.5);
  } else {
    const r = 6;
    const topLeft = !above && !leftN ? r : 0;
    const topRight = !above && !right ? r : 0;
    const bottomRight = !below && !right ? r : 0;
    const bottomLeft = !below && !leftN ? r : 0;
    ctx.roundRect(left, top, w, h, [topLeft, topRight, bottomRight, bottomLeft]);
  }
  ctx.fill();
}

/** Fills concave corners of light modules surrounded by dark ones. */
function drawInnerCorners(
  ctx: CanvasRenderingContext2D,
  m: boolean[][],
  x: number,
  y: number,
  { left, top, w, h }: Cell,
) {
  const qx = 0.25 * w;
  const qy = 0.25 * h;
  const curve = (p1: [number, number], p2: [number, number], p3: [number, number]) => {
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.quadraticCurveTo(p2[0], p2[1], p3[0], p3[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.closePath();
    ctx.fill();
  };

  // bottom right
  if (m[y + 1][x] && m[y][x + 1] && m[y + 1][x + 1]) {
    curve([left + w - qx, top + h], [left + w, top + h], [left + w, top + h - qy]);
  }
  // top left
  if (m[y - 1][x] && m[y][x - 1] && m[y - 1][x - 1]) {
    curve([left, top + qy], [left, top], [left + qx, top]);
  }
  // bottom left
  if (m[y + 1][x] && m[y][x - 1] && m[y + 1][x - 1]) {
    curve([left, top + h - qy], [left, top + h], [left + qx, top + h]);
  }
  // top right
  if (m[y - 1][x] && m[y][x + 1] && m[y - 1][x + 1]) {
    curve([left + w - qx, top], [left + w, top], [left + w, top + qy]);
  }
}

/** Renders the card into `canvas` at `scale` device pixels per CSS pixel. */
export function renderQrCard(
  canvas: HTMLCanvasElement,
  opts: QrCardOptions,
  scale: number,
): QrCardLayout {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const layout = layoutQrCard(ctx, opts);
  canvas.width = Math.round(layout.width * scale);
  canvas.height = Math.round(layout.height * scale);

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawQrCard(ctx, opts, layout, scale);
  return layout;
}

/** Renders the card off-screen and resolves to a PNG blob (3× like the Flutter export). */
export function exportQrCardPng(opts: QrCardOptions, scale = 3): Promise<Blob> {
  const canvas = document.createElement("canvas");
  renderQrCard(canvas, opts, scale);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))),
      "image/png",
    );
  });
}
