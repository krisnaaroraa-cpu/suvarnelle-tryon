"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Look } from "@/lib/looks";

const PHOTO_STORE = "suvarnelle.photo";

type Outcome =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "image"; src: string; verification: string; message: string }
  | { kind: "error"; message: string };

async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  // Re-encoding through canvas drops EXIF, including location.
  return canvas.toDataURL("image/jpeg", 0.86);
}

export default function TryOn({ look }: { look: Look }) {
  const [tab, setTab] = useState<"model" | "you">(look.demoVerified ? "model" : "you");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem(PHOTO_STORE);
    if (saved) setPhoto(saved);
  }, []);

  const pick = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setOutcome({ kind: "idle" });
    try {
      const data = await shrink(file);
      setPhoto(data);
      setPhotoName(file.name);
      sessionStorage.setItem(PHOTO_STORE, data);
    } catch {
      setOutcome({ kind: "error", message: "That photograph could not be read. A JPEG or PNG under 10 MB works best." });
    }
  }, []);

  const submit = useCallback(async () => {
    if (!photo || !consent) return;
    setOutcome({ kind: "working" });
    try {
      const res = await fetch("/api/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ look: look.slug, photo }),
      });
      const data = (await res.json()) as {
        status: string;
        image?: string;
        message?: string;
        verification?: string;
      };
      if (res.ok && data.image) {
        setOutcome({
          kind: "image",
          src: data.image,
          verification: data.verification ?? "auto",
          message: data.message ?? "AI-generated try-on.",
        });
      } else {
        setOutcome({
          kind: "error",
          message: data.message ?? "The try-on could not be made. Try a full-length photograph in even light.",
        });
      }
    } catch {
      setOutcome({ kind: "error", message: "The try-on could not be reached. Check your connection and try again." });
    }
  }, [consent, look.slug, photo]);

  const showResult = outcome.kind === "image";

  return (
    <div className="tryon">
      <div className="tryonTabs" role="tablist" aria-label="Who to see the look on">
        <button
          role="tab"
          aria-selected={tab === "model"}
          onClick={() => setTab("model")}
        >
          The house model
        </button>
        <button role="tab" aria-selected={tab === "you"} onClick={() => setTab("you")}>
          On you
        </button>
      </div>

      {tab === "model" ? (
        <>
          <div className="frame">
            {look.demoVerified ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/tryon/${look.slug}.jpg`} alt={`${look.name} on the house model`} />
                <span className="tag">AI-generated try-on</span>
              </>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={look.garment} alt={look.name} />
                <div className="ghost">
                  <span className="pending">On the house model</span>
                  <p>
                    This try-on is still going through the house&rsquo;s fidelity check, so it is not shown yet. The
                    garment itself is above; you can try it on yourself now.
                  </p>
                </div>
              </>
            )}
          </div>
          <div className="uploader">
            <p className="hint">
              The house model is a licensed studio photograph. Photographs of you are only ever made when you ask for
              one.
            </p>
            <button className="primary" onClick={() => setTab("you")}>
              See it on you
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="frame">
            {showResult ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={outcome.src} alt={`${look.name}, tried on your photograph`} />
                <span className="tag">AI-generated try-on</span>
              </>
            ) : photo ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Your photograph" style={{ objectFit: "contain", background: "#0f0c0a" }} />
                <span className="tag">Your photograph</span>
              </>
            ) : (
              <div className="ghost">
                <span className="pending">Step one</span>
                <p>
                  A full-length photograph, taken standing, in even light. You will see it here before anything is
                  sent.
                </p>
                <button className="fileBtn" onClick={() => inputRef.current?.click()}>
                  Choose a photograph
                </button>
              </div>
            )}
          </div>

          <div className="uploader">
            {showResult ? (
              <>
                <div className="compare">
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo ?? ""} alt="Your photograph" />
                    <figcaption>You</figcaption>
                  </figure>
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={outcome.src} alt="The try-on" />
                    <figcaption>The {look.name.replace(/^The /, "")}</figcaption>
                  </figure>
                </div>
                <p className="note">
                  {outcome.message} Check it against your photograph: the face and hair should be yours, the room
                  behind you unchanged, and only the garment different. This is a guide, not a fitting.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    setOutcome({ kind: "idle" });
                  }}
                >
                  Try another look
                </button>
              </>
            ) : (
              <>
                <p className="hint">
                  {photo
                    ? "One photograph, kept in this browser session and reused for every look you try."
                    : "Your photograph is resized in this browser before it is sent, and the file's metadata is dropped on the way."}
                </p>
                <label className="fileBtn">
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => pick(e.target.files?.[0])}
                  />
                  {photo ? "Choose a different photograph" : "Choose a photograph"}
                </label>
                {photoName ? <p className="note">{photoName}</p> : null}

                <label className="consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>
                    I am the person in this photograph and over 18, and I agree to it being sent to Clothsy to make
                    this try-on.
                  </span>
                </label>

                {outcome.kind === "working" ? (
                  <div>
                    <p className="progress">Placing the look · about 20 seconds</p>
                    <div className="bar">
                      <i />
                    </div>
                  </div>
                ) : (
                  <button className="primary" onClick={submit} disabled={!photo || !consent}>
                    Try this look on me
                  </button>
                )}

                {outcome.kind === "error" ? <p className="error">{outcome.message}</p> : null}

                <p className="note">
                  Live try-ons are made one at a time and the same photograph never costs twice. Each one uses a
                  credit from a small allowance, so the house shows precomputed looks first.
                </p>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
