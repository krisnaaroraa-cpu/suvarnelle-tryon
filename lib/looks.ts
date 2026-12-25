export type Piece = {
  slug: string;
  name: string;
  category: string;
  price: string;
  image: string;
};

export const PIECES: Record<string, Piece> = {
  "aureole-band": {
    slug: "aureole-band",
    name: "The Aureole Band",
    category: "Rings · 18k gold",
    price: "₹4,80,000",
    image: "/jewellery/aureole-band.jpg",
  },
  "ashira-hoop": {
    slug: "ashira-hoop",
    name: "The Ashira Hoop",
    category: "Earrings · 18k gold",
    price: "₹2,40,000",
    image: "/jewellery/ashira-hoop.jpg",
  },
  "ashira-drop": {
    slug: "ashira-drop",
    name: "The Ashira Drop",
    category: "Earrings · rose gold",
    price: "₹3,10,000",
    image: "/jewellery/ashira-drop.jpg",
  },
  "nocturne-pendant": {
    slug: "nocturne-pendant",
    name: "The Nocturne Pendant",
    category: "Necklaces · 18k chain",
    price: "₹6,20,000",
    image: "/jewellery/nocturne-pendant.jpg",
  },
};

export type Look = {
  slug: string;
  numeral: string;
  name: string;
  sub: string;
  price: string;
  garment: string;
  /** Title sent to the try-on API and folded into the cache key. */
  title: string;
  body: string;
  specs: { k: string; v: string }[];
  pieces: string[];
  /** True once a demo try-on has passed the fidelity gate and been visually checked. */
  demoVerified: boolean;
};

export const LOOKS: Look[] = [
  {
    slug: "rukmini-lehenga",
    numeral: "I",
    name: "The Rukmini Lehenga",
    sub: "Oxblood silk, gold zardozi",
    price: "From ₹3,40,000",
    garment: "/looks/lehenga.jpg",
    title: "Oxblood silk bridal lehenga with gold zardozi, with blouse and gold tissue dupatta",
    body:
      "A gathered silk skirt with a wide flared hem, embroidered in gold zardozi from the knee down, worn with a short-sleeved blouse worked at the neck and a gold tissue dupatta. Cut to order on the bench, in the colour of an old rose.",
    specs: [
      { k: "Fabric", v: "Oxblood silk, gold tissue" },
      { k: "Work", v: "Zardozi, hand-embroidered" },
      { k: "Pieces", v: "Skirt, blouse, dupatta" },
      { k: "Lead time", v: "Nine to eleven weeks" },
    ],
    pieces: ["nocturne-pendant", "ashira-hoop", "aureole-band"],
    demoVerified: false,
  },
  {
    slug: "meera-saree",
    numeral: "II",
    name: "The Meera Saree",
    sub: "Ivory tissue, woven gold border",
    price: "From ₹1,85,000",
    garment: "/looks/saree.jpg",
    title: "Ivory and gold tissue silk saree with a woven gold border and gold pallu",
    body:
      "A pre-draped saree in ivory tissue, its border woven in a fine gold zari that catches light without shining. Pleated once, at the waist, so it falls the same way every time it is worn.",
    specs: [
      { k: "Fabric", v: "Ivory tissue silk" },
      { k: "Work", v: "Woven gold zari border" },
      { k: "Pieces", v: "Saree, unstitched blouse" },
      { k: "Lead time", v: "Six to eight weeks" },
    ],
    pieces: ["ashira-drop", "aureole-band"],
    demoVerified: false,
  },
  {
    slug: "anandi-kurta",
    numeral: "III",
    name: "The Anandi Kurta Set",
    sub: "Champagne silk, gota at the yoke",
    price: "From ₹96,000",
    garment: "/looks/kurta.jpg",
    title: "Champagne gold silk women's kurta set with gota embroidery, churidar and dupatta",
    body:
      "A knee-length kurta in champagne silk, the yoke worked in tonal gota so the embroidery reads only when it moves, over a narrow churidar and a fine dupatta. The quietest of the four, and the one that travels.",
    specs: [
      { k: "Fabric", v: "Champagne silk" },
      { k: "Work", v: "Gota patti, tonal" },
      { k: "Pieces", v: "Kurta, churidar, dupatta" },
      { k: "Lead time", v: "Four to six weeks" },
    ],
    pieces: ["ashira-hoop", "nocturne-pendant"],
    demoVerified: false,
  },
  {
    slug: "vaidehi-anarkali",
    numeral: "IV",
    name: "The Vaidehi Anarkali",
    sub: "Emerald silk, gold zari hem",
    price: "From ₹2,10,000",
    garment: "/looks/anarkali.jpg",
    title: "Deep emerald green silk floor-length anarkali with gold zari border and dupatta",
    body:
      "Emerald silk, fitted to the empire line and then left to fall in a full circle, the hem bound in gold zari. Made for a long evening and a low light.",
    specs: [
      { k: "Fabric", v: "Emerald silk" },
      { k: "Work", v: "Zari border, hand-finished" },
      { k: "Pieces", v: "Anarkali, dupatta" },
      { k: "Lead time", v: "Seven to nine weeks" },
    ],
    pieces: ["nocturne-pendant", "ashira-drop", "aureole-band"],
    demoVerified: false,
  },
];

export function getLook(slug: string): Look | undefined {
  return LOOKS.find((l) => l.slug === slug);
}

export const DEMO_MODEL = "/demo/model.jpg";
