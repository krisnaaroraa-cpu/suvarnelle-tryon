import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** sha256 over the person photo bytes + the garment identity + the title. */
export function cacheKey(person: Buffer, garmentIdentity: string, title: string): string {
  return createHash("sha256")
    .update(person)
    .update("|")
    .update(garmentIdentity)
    .update("|")
    .update(title)
    .digest("hex")
    .slice(0, 24);
}

export function sha256(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

/**
 * The garment identity for a look. Read from disk so the bytes are the same
 * bytes a visitor sees, and cached for the life of the lambda.
 */
const garmentCache = new Map<string, { bytes: Buffer; id: string }>();

export async function loadGarment(publicPath: string): Promise<{ bytes: Buffer; id: string }> {
  const hit = garmentCache.get(publicPath);
  if (hit) return hit;
  const file = path.join(process.cwd(), "public", publicPath.replace(/^\//, ""));
  const bytes = await readFile(file);
  const value = { bytes, id: sha256(bytes).slice(0, 32) };
  garmentCache.set(publicPath, value);
  return value;
}

export async function loadPublicImage(publicPath: string): Promise<Buffer> {
  const file = path.join(process.cwd(), "public", publicPath.replace(/^\//, ""));
  return readFile(file);
}
