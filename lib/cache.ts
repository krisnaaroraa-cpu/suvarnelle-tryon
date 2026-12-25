/**
 * The runtime cache and the credit ledger.
 *
 * Vercel Blob when BLOB_READ_WRITE_TOKEN is set (production), an in-process map
 * otherwise so the app still runs locally. Nothing here ever makes a Clothsy
 * call; that is the route's job.
 */
import { head, put } from "@vercel/blob";

export type CacheEntry = {
  key: string;
  look: string;
  title: string;
  createdAt: string;
  /** Human-checked, or passed the automated gate only. */
  verification: "human" | "auto";
  gate: { pass: boolean; reasons: string[]; metrics: Record<string, number> };
  image: string; // data URL
};

export type Budget = {
  live: number;
  byDay: Record<string, number>;
  updatedAt: string;
};

const memory = new Map<string, string>();

function blobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function readText(pathname: string): Promise<string | null> {
  if (!blobEnabled()) return memory.get(pathname) ?? null;
  const meta = await head(pathname).catch(() => null);
  if (!meta) return null;
  const res = await fetch(meta.url, { cache: "no-store" });
  if (!res.ok) return null;
  return res.text();
}

async function writeText(pathname: string, body: string): Promise<void> {
  if (!blobEnabled()) {
    memory.set(pathname, body);
    return;
  }
  await put(pathname, body, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function getEntry(key: string): Promise<CacheEntry | null> {
  const raw = await readText(`tryon/${key}.json`).catch(() => null);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CacheEntry;
  } catch {
    return null;
  }
}

export async function setEntry(entry: CacheEntry): Promise<void> {
  await writeText(`tryon/${entry.key}.json`, JSON.stringify(entry));
}

export async function getBudget(): Promise<Budget> {
  const raw = await readText("budget/state.json").catch(() => null);
  if (!raw) return { live: 0, byDay: {}, updatedAt: new Date().toISOString() };
  try {
    return JSON.parse(raw) as Budget;
  } catch {
    return { live: 0, byDay: {}, updatedAt: new Date().toISOString() };
  }
}

export async function recordLiveCall(): Promise<Budget> {
  const budget = await getBudget();
  const day = new Date().toISOString().slice(0, 10);
  budget.live += 1;
  budget.byDay[day] = (budget.byDay[day] ?? 0) + 1;
  budget.updatedAt = new Date().toISOString();
  await writeText("budget/state.json", JSON.stringify(budget));
  return budget;
}

export async function todayLiveCalls(): Promise<number> {
  const budget = await getBudget();
  return budget.byDay[new Date().toISOString().slice(0, 10)] ?? 0;
}
