import { NextRequest, NextResponse } from "next/server";
import { getLook } from "@/lib/looks";
import { cacheKey, loadGarment } from "@/lib/key";
import { createTryOn, fetchResult, getCredits } from "@/lib/clothsy";
import { fidelityGate } from "@/lib/gate";
import { getEntry, recordLiveCall, setEntry, todayLiveCalls } from "@/lib/cache";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 6 * 1024 * 1024;
const CREDIT_FLOOR = Number(process.env.CREDIT_FLOOR ?? 6);
const DAILY_LIVE_CAP = Number(process.env.DAILY_LIVE_CAP ?? 8);

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ status: code, message }, { status });
}

function decodeDataUrl(input: string): Buffer | null {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(input.trim());
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length < 1024 || bytes.length > MAX_BYTES) return null;
  return bytes;
}

export async function POST(req: NextRequest) {
  let body: { look?: string; photo?: string; demo?: boolean };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad_request", "That request could not be read.");
  }

  const look = body.look ? getLook(body.look) : undefined;
  if (!look) return fail(404, "unknown_look", "That look is not in the capsule.");

  // The bundled demo photograph never costs a credit: it is served from the
  // precomputed set once that set has passed the gate.
  if (body.demo) {
    if (!look.demoVerified) {
      return fail(409, "demo_pending", "The house model try-on for this look is still being checked.");
    }
    return NextResponse.json({
      status: "demo",
      image: `/tryon/${look.slug}.jpg`,
      verification: "human",
      message: "Precomputed try-on of the house model.",
    });
  }

  if (!body.photo) return fail(400, "no_photo", "Add a photograph to try this look on.");

  const person = decodeDataUrl(body.photo);
  if (!person) {
    return fail(400, "bad_photo", "That file could not be read as a JPEG or PNG photograph under 6 MB.");
  }

  let garment: { bytes: Buffer; id: string };
  try {
    garment = await loadGarment(look.garment);
  } catch {
    return fail(500, "garment_missing", "The garment photograph is missing.");
  }

  const key = cacheKey(person, garment.id, look.title);

  // 1. runtime cache: the same photograph with the same look never costs twice
  const cached = await getEntry(key).catch(() => null);
  if (cached) {
    if (cached.gate.pass) {
      return NextResponse.json({
        status: "cached",
        image: cached.image,
        verification: cached.verification,
        message: "Served from the cache. No credit was spent.",
      });
    }
    return fail(
      422,
      "not_placed",
      "This photograph did not produce a usable try-on, so it is not being shown. Try a full-length photograph in even light."
    );
  }

  // 2. the allowance is not a visitor's to spend
  const credits = await getCredits();
  if (credits !== null && credits <= CREDIT_FLOOR) {
    return fail(
      503,
      "allowance",
      "The house has paused live try-ons to keep the last of its allowance. The precomputed looks are still free to view."
    );
  }
  if ((await todayLiveCalls()) >= DAILY_LIVE_CAP) {
    return fail(
      429,
      "daily_cap",
      "Live try-ons are done for today. The precomputed looks are still free to view, and live try-ons return tomorrow."
    );
  }

  // 3. one live call, counted before it is made because a failed try-on still spends a credit
  await recordLiveCall();

  let result;
  try {
    result = await createTryOn({
      person,
      garment: garment.bytes,
      title: look.title,
      idempotencyKey: key,
    });
  } catch (error) {
    return fail(502, "api_error", "The try-on service did not answer. Nothing was charged to you; try again shortly.");
  }

  if (result.status !== "success" || !result.resultUrl) {
    return fail(
      502,
      "no_result",
      "The try-on service could not place this look on that photograph. Try a full-length photograph in even light."
    );
  }

  let bytes: Buffer;
  try {
    bytes = await fetchResult(result.resultUrl);
  } catch {
    return fail(502, "result_lost", "The result could not be collected. Try again.");
  }

  const gate = await fidelityGate({ person, result: bytes, garment: garment.bytes });

  await setEntry({
    key,
    look: look.slug,
    title: look.title,
    createdAt: new Date().toISOString(),
    verification: "auto",
    gate,
    image: `data:image/jpeg;base64,${bytes.toString("base64")}`,
  }).catch(() => undefined);

  if (!gate.pass) {
    return fail(
      422,
      "not_placed",
      "This result did not pass the house's fidelity check, so it is not being shown. Try a full-length photograph in even light."
    );
  }

  return NextResponse.json({
    status: "ok",
    image: `data:image/jpeg;base64,${bytes.toString("base64")}`,
    verification: "auto",
    gate: gate.metrics,
    message: "AI-generated try-on.",
  });
}
