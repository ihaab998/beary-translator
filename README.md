# Beary Word Translator

A 100% client-side, offline-ready web app that translates words between **Beary, Kannada, and English** across 15,827 dictionary entries.

## Features

- **Zero backend / zero database:** Pure static site built with Vite, React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React, MiniSearch, and `idb-keyval`.
- **Fast off-thread search:** Dedicated Web Worker (`src/workers/searchWorker.js`) handles loading, normalization, indexing, exact-match prioritization, prefix search, and fuzzy typo tolerance.
- **Offline-first caching:** Dictionary data is cached in IndexedDB (`beary_dict_v1`), and `public/sw.js` caches the app shell, hashed assets, dictionary, and fonts for offline reloads.
- **Three translation directions:** `English → Beary, Kannada`, `Beary → Kannada, English`, and `Kannada → Beary, English` with smart multi-word fallback.
- **Bilingual UI & themes:** Instant `EN / ಕನ್ನಡ` interface toggle, `Auto / Light / Dark` theme switcher with zero-flash load, and an interactive spotlight walkthrough tour.

## Local Development

```bash
npm install
npm run dev
```

## Checks & Production Build

```bash
npm run typecheck
npm run lint
npm run build
```

Production static output is written to `dist/`.

## Cloudflare Pages Deployment

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Build output directory:** `dist`

## Attribution

Built by [Mohammed Ihaab Ibrahim](https://www.linkedin.com/in/mohammed-ihaab-ibrahim-2b9242312) · [GitHub](https://github.com/ihaab998)  
Source: Beary Nighantu (Karnataka Beary Sahithya Academy)
