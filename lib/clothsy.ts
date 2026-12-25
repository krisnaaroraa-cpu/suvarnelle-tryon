/**
 * Clothsy virtual try-on client. Server side only: the API key is read from
 * the environment and never reaches the browser bundle.
 */
const API = "https://api.clothsyai.fabricvton.com/api/v1";

function key(): string {
  const k = process.env.CLOTHSY_API_KEY;
  if (!k) throw new Error("CLOTHSY_API_KEY is not set");
  return k;
}

export function hasKey(): boolean {
  return Boolean(process.env.CLOTHSY_API_KEY);
}

export type TryOnResult = {
  status: "success" | "failed" | "pending";
  id?: string;
  resultUrl?: string;
  message?: string | null;
};

export async function getCredits(): Promise<number | null> {
  try {
    const res = await fetch(`${API}/account`, {
      headers: { Authorization: `Bearer ${key()}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { credits?: number };
    return typeof body.credits === "number" ? body.credits : null;
  } catch {
    return null;
  }
}

async function uploadImage(bytes: Buffer, filename: string): Promise<string> {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }), filename);
  const res = await fetch(`${API}/images`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}` },
    body: form,
  });
  if (!res.ok) throw new Error(`image upload failed (${res.status})`);
  const body = (await res.json()) as { id?: string };
  if (!body.id) throw new Error("image upload returned no id");
  return body.id;
}

export async function createTryOn(args: {
  person: Buffer;
  garment: Buffer;
  title: string;
  idempotencyKey: string;
}): Promise<TryOnResult> {
  const [personImageId, garmentImageId] = await Promise.all([
    uploadImage(args.person, "person.jpg"),
    uploadImage(args.garment, "garment.jpg"),
  ]);

  const res = await fetch(`${API}/tryons/sync`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `suvarnelle-${args.idempotencyKey}`,
    },
    body: JSON.stringify({
      personImageId,
      garmentImageId,
      title: args.title,
      consent: true,
    }),
  });

  if (res.status === 202) {
    const body = (await res.json()) as { id?: string };
    if (!body.id) throw new Error("try-on accepted without an id");
    return poll(body.id);
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`try-on failed (${res.status}) ${text.slice(0, 200)}`);
  }
  const body = (await res.json()) as { id?: string; status?: string; resultUrl?: string; message?: string };
  return {
    status: body.status === "success" ? "success" : body.status === "pending" ? "pending" : "failed",
    id: body.id,
    resultUrl: body.resultUrl,
    message: body.message ?? null,
  };
}

async function poll(id: string): Promise<TryOnResult> {
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await fetch(`${API}/tryons/${id}`, {
      headers: { Authorization: `Bearer ${key()}` },
      cache: "no-store",
    });
    if (!res.ok) continue;
    const body = (await res.json()) as { status?: string; resultUrl?: string; message?: string };
    if (body.status === "success" && body.resultUrl) {
      return { status: "success", id, resultUrl: body.resultUrl, message: body.message ?? null };
    }
    if (body.status === "failed") {
      return { status: "failed", id, message: body.message ?? null };
    }
  }
  return { status: "pending", id };
}

/** Clothsy keeps result URLs for 24 hours, so copy the bytes straight away. */
export async function fetchResult(url: string): Promise<Buffer> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`could not download result (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}
