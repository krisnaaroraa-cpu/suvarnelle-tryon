/**
 * The person-fidelity gate.
 *
 * A try-on result is only allowed to reach a visitor when it passes these
 * checks. They are deliberately cheap and conservative: they cannot judge
 * whether a lehenga looks like *that* lehenga, so anything shipped as a demo
 * image is also looked at by a human before it is committed. What they do
 * catch is the failure the API actually produces (PLAN.md section 2): a
 * plausible re-rendered portrait with the requested item missing.
 *
 * Thresholds are calibrated against the two real calls recorded on 25 Dec 2026:
 *   good coat  : head 3.2, torso 22.9, margins 0.7/0.9, torso-vs-garment colour 4
 *   bad pendant: head 3.4, torso  6.7, margins 0.5/0.8, torso-vs-garment colour 90
 */
import sharp from "sharp";

export type GateReport = {
  pass: boolean;
  reasons: string[];
  metrics: Record<string, number>;
};

const H = 512;

type Img = { data: Buffer; w: number; h: number };

async function raster(input: Buffer): Promise<Img> {
  const { data, info } = await sharp(input)
    .rotate()
    .resize({ height: H })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

function regionMeanAbsDiff(a: Img, b: Img, y0: number, y1: number, x0: number, x1: number): number {
  const ay0 = Math.floor(y0 * a.h);
  const ay1 = Math.floor(y1 * a.h);
  const ax0 = Math.floor(x0 * a.w);
  const ax1 = Math.floor(x1 * a.w);
  let sum = 0;
  let n = 0;
  for (let y = ay0; y < ay1; y++) {
    for (let x = ax0; x < ax1; x++) {
      const i = (y * a.w + x) * 3;
      sum += Math.abs(a.data[i] - b.data[i]);
      sum += Math.abs(a.data[i + 1] - b.data[i + 1]);
      sum += Math.abs(a.data[i + 2] - b.data[i + 2]);
      n += 3;
    }
  }
  return n ? sum / n : 0;
}

function regionMean(img: Img, y0: number, y1: number, x0: number, x1: number): [number, number, number] {
  const ay0 = Math.floor(y0 * img.h);
  const ay1 = Math.floor(y1 * img.h);
  const ax0 = Math.floor(x0 * img.w);
  const ax1 = Math.floor(x1 * img.w);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = ay0; y < ay1; y++) {
    for (let x = ax0; x < ax1; x++) {
      const i = (y * img.w + x) * 3;
      r += img.data[i];
      g += img.data[i + 1];
      b += img.data[i + 2];
      n++;
    }
  }
  return n ? [r / n, g / n, b / n] : [0, 0, 0];
}

/** Mean colour of a product shot with its studio background dropped. */
function garmentColour(img: Img): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < img.data.length; i += 3) {
    const R = img.data[i];
    const G = img.data[i + 1];
    const B = img.data[i + 2];
    if (Math.min(R, G, B) > 236) continue; // background
    if (Math.abs(R - G) < 6 && Math.abs(G - B) < 6 && R > 225) continue; // soft shadow
    r += R;
    g += G;
    b += B;
    n++;
  }
  return n ? [r / n, g / n, b / n] : [0, 0, 0];
}

function dist(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

export async function fidelityGate(args: {
  person: Buffer;
  result: Buffer;
  garment: Buffer;
}): Promise<GateReport> {
  const [person, result, garment] = await Promise.all([
    raster(args.person),
    raster(args.result),
    raster(args.garment),
  ]);

  const head = regionMeanAbsDiff(person, result, 0.02, 0.2, 0.3, 0.7);
  const leftMargin = regionMeanAbsDiff(person, result, 0, 1, 0, 0.1);
  const rightMargin = regionMeanAbsDiff(person, result, 0, 1, 0.9, 1);
  const torso = regionMeanAbsDiff(person, result, 0.3, 0.62, 0.22, 0.78);
  const legs = regionMeanAbsDiff(person, result, 0.66, 0.98, 0.25, 0.75);

  const torsoColour = regionMean(result, 0.3, 0.62, 0.22, 0.78);
  const garmentCol = garmentColour(garment);
  const colourDistance = dist(torsoColour, garmentCol);

  const reasons: string[] = [];
  if (head > 12) reasons.push("face changed");
  if (leftMargin > 6 || rightMargin > 6) reasons.push("background changed");
  if (torso < 10 && legs < 10) reasons.push("nothing was placed");
  if (colourDistance > 70) reasons.push("placed colour does not match the garment");

  return {
    pass: reasons.length === 0,
    reasons,
    metrics: {
      head: round(head),
      leftMargin: round(leftMargin),
      rightMargin: round(rightMargin),
      torso: round(torso),
      legs: round(legs),
      colourDistance: round(colourDistance),
    },
  };
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
