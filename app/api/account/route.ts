import { NextResponse } from "next/server";
import { getCredits, hasKey } from "@/lib/clothsy";
import { todayLiveCalls } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let cached: { at: number; credits: number | null } = { at: 0, credits: null };

export async function GET() {
  if (!hasKey()) {
    return NextResponse.json({ credits: null, live: false, floor: 0, liveToday: 0 });
  }
  const now = Date.now();
  if (now - cached.at > 60_000) {
    cached = { at: now, credits: await getCredits() };
  }
  const floor = Number(process.env.CREDIT_FLOOR ?? 6);
  return NextResponse.json({
    credits: cached.credits,
    live: cached.credits !== null && cached.credits > floor,
    floor,
    liveToday: await todayLiveCalls().catch(() => 0),
  });
}
