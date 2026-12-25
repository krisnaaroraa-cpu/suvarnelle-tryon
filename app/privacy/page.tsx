import Link from "next/link";

export const metadata = {
  title: "Your photograph · Suvarnelle",
  description: "How The Trousseau Room handles the photograph you try a look on.",
};

export default function Privacy() {
  return (
    <main className="wrap">
      <article className="prose">
        <p className="eyebrow">
          <span>XIII</span>Your photograph
        </p>
        <h1>What happens to the photograph you send.</h1>

        <p>
          The Trousseau Room makes try-on images with Clothsy, a virtual try-on service. Your photograph leaves this
          page only when you tick the consent box and press the button, and only for the look you asked for.
        </p>

        <h2>In your browser</h2>
        <ul>
          <li>The file is resized to 1600 pixels on its longest side and re-encoded as a JPEG before it is sent.</li>
          <li>
            That re-encoding drops the file&rsquo;s metadata, including the location data a phone camera writes into a
            photograph.
          </li>
          <li>
            The resized photograph is kept in this browser session so you can try the other looks without uploading
            again. Closing the tab ends it.
          </li>
        </ul>

        <h2>At Clothsy</h2>
        <ul>
          <li>
            Your photograph and the garment photograph are uploaded to Clothsy and the try-on is made there. Clothsy
            keeps uploaded images for up to 35 days and the resulting image for 24 hours at its own address.
          </li>
          <li>
            The house does not keep a copy of your photograph. The try-on image is cached, without your name or
            address attached to it, so the same photograph and the same look never spend a second credit.
          </li>
          <li>
            Do not upload a photograph of someone else, and do not upload a photograph of anyone under 18. The consent
            box asks you to confirm both.
          </li>
        </ul>

        <h2>What the house does with the result</h2>
        <ul>
          <li>Nothing. There is no order, no account and no mailing list behind this page.</li>
          <li>
            A try-on is a guide to a garment, not a fitting and not a photograph. Every result is labelled as
            AI-generated.
          </li>
          <li>
            If you want a look made, write to the atelier. A fitting in Jaipur comes before anything is cut.
          </li>
        </ul>

        <p>
          <Link href="/">Back to The Trousseau Room</Link>
        </p>
      </article>
    </main>
  );
}
