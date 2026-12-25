# What was added during the submission period

HackTheFashion Global '26 requires that an existing project be significantly updated during the
submission period (8 December 2026 to 21 January 2027) and that the update be clearly documented. This
is that record.

## What existed on 8 December 2026

Suvarnelle is a concept jewellery house: a single-page site for a Jaipur atelier, built as a study in
typography and 3D, at https://krisnaaroraa-cpu.github.io/suvarnelle/. It sells rings, pendants and
hoops. It has no backend, no accounts, and no interaction beyond a scroll and a form that does not
submit.

Nothing in this repository existed on 8 December 2026. Every file here was written between 25 December
2026 and the submission date.

## What was added, in order

### 25 December 2026

- **The API was measured before anything was built.** Two calls against the live Clothsy API, recorded
  in this repository's history and in the plan that preceded it:
  - a jewellery product photograph (a sapphire pendant) as the garment: HTTP 200, success, one credit
    spent, and **no pendant anywhere in the output**. The model re-rendered the existing coat instead.
  - a clothing product photograph (a tan trench coat): HTTP 200, success, the coat placed convincingly.
  - Conclusion, and the reason this project is shaped the way it is: the API places garments, not
    jewellery, and when it cannot place the item it still returns a plausible portrait and charges for
    it.
- **The product decision that followed.** Suvarnelle adds a small made-to-order clothing capsule, so the
  API does real work a shopper wants, and the jewellery stays where a jewellery house puts it: finishing
  the look.
- **The person-fidelity gate** (`lib/gate.ts`), built before any image was shown to anyone. Four checks:
  the head region unchanged, the side margins unchanged, the garment region actually changed, and the
  placed colour within tolerance of the product shot's colour. Thresholds calibrated against the two
  measured calls (the good coat and the failed pendant).
- **The cache-first architecture** (`lib/key.ts`, `lib/cache.ts`, `app/api/tryon/route.ts`): a cache key
  of `sha256(person bytes + garment bytes + title)`, the precomputed demo set served as static files,
  the runtime cache, and a live call only for a pair that is genuinely new, with a credit floor and a
  daily cap.
- **The application**: Next.js App Router on Vercel, the Trousseau Room landing page, a page per look
  with the try-on module and the pieces that finish it, a privacy page, an honest live credit counter
  read from `GET /account`, browser-side resizing that strips EXIF, and an explicit consent step.

**The cache is per instance, on purpose.** `lib/cache.ts` writes to Vercel Blob when
`BLOB_READ_WRITE_TOKEN` is set and falls back to an in-process map when it is not. The blob store could
not be provisioned during the build (the database creation step sat behind a captcha that never
cleared), so production runs the in-process map: a cache entry survives for the life of a warm
serverless instance and is forgotten on a cold start. That is a deliberate limit, not an oversight. The
allowance is eighteen credits with none to be bought, so the design does not rely on the cache to
protect it. Two hard guards do: `CREDIT_FLOOR` (default 6) stops live try-ons before the last of the
allowance can be spent, and `DAILY_LIVE_CAP` (default 8) caps how many new pairs one day can cost. The
demo path a judge walks never reaches the API at all, because the three verified looks are static files
under `public/tryon/`. The cache still does its job inside an instance: the same photograph with the
same look returns `status: cached` in about 0.3 s and spends nothing.

### 25 December 2026, the gate at work

- The first real try-on of the Rukmini lehenga placed the garment correctly but **added a kundan
  necklace and bangles that were not requested**. Under the gate that is a failure, and for a jewellery
  house it is the worst kind: a necklace the house does not sell. It was not shipped.
- The trigger was isolated with one further credit: a look with a high closed neckline (the Anandi
  kurta set) produced no added jewellery at all. The composition, not the word "bridal", was the cause.
- The lehenga was redrawn with a closed round neckline and the dupatta carried across the chest, and the
  try-on then added nothing. The look was kept.
- The Meera saree was dropped. It came back as a one-shoulder satin gown with the pallu gone and the
  pose changed, failing two criteria. The capsule is three looks, which the plan allowed for.

### Verification record

| Look | Head | Side margins | Garment region | Colour distance | Outcome |
| --- | --- | --- | --- | --- | --- |
| Rukmini lehenga (2nd attempt) | 1.8 | 1.0 / 1.0 | 49.1 / 62.5 | 65.6 | verified, shipped |
| Anandi kurta set | 1.7 | 0.6 / 0.3 | 77.7 / 83.9 | 17.5 | verified, shipped |
| Vaidehi anarkali | 1.9 | 3.5 / 5.1 | 53.0 / 73.0 | 19.3 | verified, shipped |
| Rukmini lehenga (1st attempt) | 1.9 | 1.8 / 3.0 | 53.1 / 66.6 | 54.7 | rejected: added jewellery |
| Meera saree | 1.7 | 0.5 / 0.4 | 87.8 / 98.7 | 42.4 | rejected: gown, not a saree, and the pose changed |

Each shipped image was also looked at against its input photograph and its product shot before it was
committed, and its metadata file under `public/tryon/` records the numbers and the check.

## What the submission period added to the house, in one line

A jewellery house that could only be visited now lets a bride in another city see a made-to-order look
on herself, and see which pieces finish it, without spending a rupee or a credit on the way there.
