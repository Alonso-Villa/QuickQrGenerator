# QuickQR — Free QR Code Generator

Free QR code generator at [free-qrcode.com](https://www.free-qrcode.com/): enter text or a link, customize the code (colors, rounded modules, outline, caption, center logo), and download it as a PNG. English and Spanish.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript** and **Tailwind CSS v4**, exported as a static site and hosted on **Firebase Hosting**.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint
npm run build    # static export to ./out
npm start        # serve ./out locally
```

## Deploy

```bash
npm run deploy   # next build && firebase deploy --only hosting
```

`firebase.json` serves `out/` on the `free-qr` site and rewrites every path to `index.html`, so prefilled links like `/value/hello` keep working.

## Prefilled links

The editor opens straight to step 2 when the URL carries data:

| Form | Example |
| --- | --- |
| Query parameter | `/?value=…`, `/?data=…`, `/?text=…`, `/?qr=…` |
| Path | `/value/…`, `/value=…`, `/value?…` |
| Hash | `/#/?value=…` |

## Project layout

```
src/
  app/            layout (metadata, fonts, chatbot script), page, global styles
  components/     QrGenerator UI, useQrEditor state hook, dialogs, Stripe section
  components/ui/  buttons, inputs, switch, slider, modal, icons
  lib/
    qr-render.ts  canvas renderer (port of pretty_qr_code 2.0.3), used for preview and PNG export
    analytics.ts  Firebase Analytics tracker (same events and params as the Flutter app)
    qr-data.ts    URL prefill parsing and payload classification
    i18n.ts       EN/ES strings
public/           images, icons, manifest, robots.txt, sitemap.xml
```
