import Link from "next/link";
import { notFound } from "next/navigation";
import TryOn from "@/components/TryOn";
import { LOOKS, PIECES, getLook } from "@/lib/looks";

export function generateStaticParams() {
  return LOOKS.map((look) => ({ slug: look.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const look = getLook(slug);
  if (!look) return { title: "Suvarnelle" };
  return {
    title: `${look.name} · Suvarnelle`,
    description: `${look.sub}. Try the look on your own photograph.`,
  };
}

export default async function LookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const look = getLook(slug);
  if (!look) notFound();

  const pieces = look.pieces.map((p) => PIECES[p]).filter(Boolean);
  const next = LOOKS[(LOOKS.findIndex((l) => l.slug === look.slug) + 1) % LOOKS.length];

  return (
    <main className="wrap">
      <div className="lookPage">
        <div>
          <p className="eyebrow">
            <span>{look.numeral}</span>
            The Trousseau Room
          </p>
          <div className="lookHead">
            <h1>{look.name}</h1>
            <p className="sub">{look.sub}</p>
            <p className="body">{look.body}</p>
          </div>
          <div className="specList">
            {look.specs.map((s) => (
              <div key={s.k}>
                <p className="k">{s.k}</p>
                <p className="v">{s.v}</p>
              </div>
            ))}
            <div>
              <p className="k">Price</p>
              <p className="v">{look.price}</p>
            </div>
          </div>
          <p className="note">
            Made to order. Nothing is cut until a fitting, and a fitting happens at the atelier in Jaipur or with a
            tailor the house sends.
          </p>
        </div>

        <div>
          <TryOn look={look} />
        </div>
      </div>

      <hr className="rule" />

      <section className="section">
        <p className="eyebrow">
          <span>XII</span>The pieces that finish it
        </p>
        <div className="pieces">
          {pieces.map((piece) => (
            <div className="piece" key={piece.slug}>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={piece.image} alt={piece.name} />
              </figure>
              <h4>{piece.name}</h4>
              <p className="cat">{piece.category}</p>
              <p className="amt">{piece.price}</p>
            </div>
          ))}
        </div>
        <p className="note">
          Set on the same bench as the clothes. The house pairs them, but does not sell them as a set: each piece is
          made on its own order.
        </p>
      </section>

      <hr className="rule" />

      <section className="section">
        <div className="heroSpec" style={{ borderTop: 0, paddingTop: 0 }}>
          <p>
            <strong>Next look</strong>
            <Link href={`/looks/${next.slug}`}>
              {next.numeral} · {next.name}
            </Link>
          </p>
          <p>
            <strong>The capsule</strong>
            <Link href="/">All three looks</Link>
          </p>
          <p>
            <strong>The house</strong>
            <a href="https://krisnaaroraa-cpu.github.io/suvarnelle/" rel="noreferrer">
              Suvarnelle, Jaipur
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
