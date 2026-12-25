# Suvarnelle · The Trousseau Room

A virtual try-on room for a Jaipur jewellery house that has added a small made-to-order clothing
capsule. A shopper uploads one photograph, sees any of three looks on herself, and each look page shows
the Suvarnelle pieces that finish it.

Built for **HackTheFashion Global '26** with the [Clothsy](https://app.clothsyai.fabricvton.com)
virtual try-on API. Next.js App Router, deployed on Vercel.

- Live: https://suvarnelle-tryon.vercel.app
- Demo video: https://youtu.be/DwgdOC0vc90 (80 seconds, 1080p; the same file is at video/trousseau-room-demo.mp4)
- Repository: https://github.com/krisnaaroraa-cpu/suvarnelle-tryon
- The house itself: https://krisnaaroraa-cpu.github.io/suvarnelle/

## Why the house sells clothes now

Suvarnelle is a fine jewellery house: rings, pendants, hoops. The try-on API places garments, not
jewellery. We verified that the hard way: a pendant product photograph went in, HTTP 200 and a credit
went out, and no pendant appeared anywhere in the result. So the capsule exists to make the API do
real work that a shopper would actually want, and the jewellery stays where a jewellery house puts it:
finishing the look.

## How it works

1. **A look** is a garment photograph plus a title. Both feed the cache key.
2. **The cache is three layers.**
   - The three demo looks are precomputed and committed under `public/tryon/`. Judges and visitors click
     them for free, and they never touch the API.
   - A runtime cache in Vercel Blob, keyed by `sha256(person photo bytes + garment bytes + title)`, so
     the same photograph with the same look never spends a second credit.
   - A live call, only for a pair that is genuinely new, with the credit balance checked first and a
     hard floor beneath it.
3. **The fidelity gate** (`lib/gate.ts`) runs on every result before it is cached or shown: the head
   region must be unchanged (same face and hair), the side margins must be unchanged (same background
   and pose), the garment region must actually have changed, and its colour must match the garment
   photograph. A result that fails is never served. The three demo images additionally get a human
   visual check before they are committed.
4. **The key never leaves the server.** `CLOTHSY_API_KEY` is a Vercel environment variable read only by
   the route handler. It is not in this repository, not in the built output, and never in client
   JavaScript. Before any deploy is called done, the built output and the repository are grepped for the key
   prefix and for the key itself; both must come back empty.

## Environment

| Variable | Purpose |
| --- | --- |
| `CLOTHSY_API_KEY` | Server-side Clothsy key. Required for live try-ons. |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store for the runtime cache and the credit ledger. |
| `CREDIT_FLOOR` | Optional. Live try-ons stop at this many credits left. Default `6`. |
| `DAILY_LIVE_CAP` | Optional. Live try-ons per day across all visitors. Default `8`. |

Without a key the app still runs: the precomputed looks render, and live try-ons answer honestly that
they are paused.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## Layout

```
app/
  page.tsx                 The Trousseau Room
  looks/[slug]/page.tsx    a look, its try-on and the pieces that finish it
  privacy/page.tsx         what happens to your photograph
  api/tryon/route.ts       the only thing that talks to Clothsy
  api/account/route.ts     the honest credit counter
lib/
  looks.ts   the capsule
  clothsy.ts server-side API client
  cache.ts   Blob cache and credit ledger
  gate.ts    the person-fidelity gate
  key.ts     cache keys and garment identity
components/
  TryOn.tsx  upload, consent, try, compare
public/tryon/ precomputed, human-checked demo try-ons
```

## Photography and consent

- The house model is a licensed studio photograph supplied with the API; the garment photographs were
  made for this concept house.
- A visitor's photograph is resized in the browser to 1600 px, re-encoded (which strips EXIF, including
  location), kept in the browser session, and sent only after an explicit consent checkbox. Clothsy
  keeps uploads for up to 35 days. Nothing else is stored: there are no accounts and no mailing list.
- Every try-on is labelled as AI-generated. No minors, one adult per photograph.

MIT licensed.

## Screenshots

`screenshots/` holds the five images used in the Devpost entry: the landing page, the three looks, a
look on the house model, the pieces that finish it, and the try-on step on your own photograph.
