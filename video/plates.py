#!/usr/bin/env python3
"""Build the plates for the demo video: 1920x1080, Suvarnelle's own type and palette."""
import os
from PIL import Image, ImageDraw, ImageFont
import numpy as np

W, H = 1920, 1080
ONYX = (11, 9, 8)
IVORY = (242, 236, 225)
GOLD = (198, 161, 91)
GOLD_L = (231, 207, 160)
MUTED = (242, 236, 225, 150)

F_BODONI = "/tmp/BodoniModa-Regular.ttf"
F_CORM = "/tmp/CormorantGaramond-Regular.ttf"
F_CORM_I = "/tmp/CormorantGaramond-Italic.ttf"
F_JOST = "/tmp/Jost-Regular.ttf"

ROOT = "/workspace/suvarnelle-tryon"
OUT = "/tmp/plates"
os.makedirs(OUT, exist_ok=True)


def bg(seed=0):
    y, x = np.mgrid[0:H, 0:W]
    cx, cy = W / 2, H * 0.18
    d = np.sqrt(((x - cx) / W) ** 2 + ((y - cy) / H) ** 2)
    base = 21 - 13 * np.clip(d * 1.5, 0, 1)
    arr = np.stack([base * 1.05, base, base * 0.94], axis=-1).clip(0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGB").convert("RGBA")


def font(path, size):
    return ImageFont.truetype(path, size)


def spaced(draw, xy, text, f, fill, tracking, anchor_center=False):
    """Letter-spaced text (PIL has no tracking), centred on x when asked."""
    widths = [draw.textlength(c, font=f) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x, y = xy
    if anchor_center:
        x -= total / 2
    for c, w in zip(text, widths):
        draw.text((x, y), c, font=f, fill=fill)
        x += w + tracking
    return total


def center_text(draw, y, text, f, fill, tracking=0):
    if tracking:
        spaced(draw, (W / 2, y), text, f, fill, tracking, anchor_center=True)
    else:
        w = draw.textlength(text, font=f)
        draw.text(((W - w) / 2, y), text, font=f, fill=fill)


def wrap(draw, text, f, max_w):
    words = text.split()
    lines, line = [], ""
    for w in words:
        trial = (line + " " + w).strip()
        if draw.textlength(trial, font=f) <= max_w:
            line = trial
        else:
            lines.append(line)
            line = w
    if line:
        lines.append(line)
    return lines


def paste_cover(canvas, path, box, radius=0):
    im = Image.open(path).convert("RGB")
    bw, bh = box
    scale = max(bw / im.width, bh / im.height)
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    left = (im.width - bw) // 2
    top = (im.height - bh) // 2
    im = im.crop((left, top, left + bw, top + bh))
    if radius:
        mask = Image.new("L", (bw, bh), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, bw, bh], radius=radius, fill=255)
        canvas.paste(im, (0, 0), mask)
        return canvas
    return im


def frame_image(canvas, path, x, y, w, h, border=GOLD):
    im = paste_cover(Image.new("RGB", (w, h)), path, (w, h))
    canvas.paste(im, (x, y))
    d = ImageDraw.Draw(canvas)
    d.rectangle([x - 1, y - 1, x + w, y + h], outline=border + (90,) if len(border) == 3 else border, width=1)


def save(canvas, name):
    canvas.convert("RGB").save(os.path.join(OUT, name), quality=95)
    print(name)


# ---------------------------------------------------------------- 01 title
c = bg()
d = ImageDraw.Draw(c)
d.line([(160, 210), (W - 160, 210)], fill=GOLD + (70,), width=1)
spaced(d, (W / 2, 250), "SUVARNELLE", font(F_BODONI, 30), IVORY, 16, anchor_center=True)
center_text(d, 330, "The Trousseau Room", font(F_BODONI, 132), IVORY)
center_text(d, 520, "Three made-to-order looks, tried on before they are cut.", font(F_CORM_I, 54), GOLD_L)
d.line([(160, 690), (W - 160, 690)], fill=GOLD + (70,), width=1)
spaced(d, (W / 2, 740), "HACKTHEFASHION GLOBAL '26", font(F_JOST, 22), MUTED, 10, anchor_center=True)
spaced(d, (W / 2, 790), "MADE WITH THE CLOTHSY TRY-ON API", font(F_JOST, 22), MUTED, 10, anchor_center=True)
save(c, "01.png")

# ---------------------------------------------------------------- 02 the house
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 190), "I  ·  THE HOUSE", font(F_JOST, 24), GOLD, 10)
for i, line in enumerate([
    "A bench in Jaipur, since 1974.",
    "Four goldsmiths, one stone-setter,",
    "eleven pieces a year.",
]):
    d.text((160, 280 + i * 92), line, font=font(F_BODONI, 74), fill=IVORY)
d.text((160, 620), "The house sells to brides who mostly cannot come to the atelier.", font=font(F_CORM, 46), fill=MUTED)
d.text((160, 700), "So the first thing it needs to make is not another photograph of a ring.", font=font(F_CORM, 46), fill=MUTED)
save(c, "02.png")

# ---------------------------------------------------------------- 03 the API finding
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 130), "II  ·  WHAT THE API DOES", font(F_JOST, 24), GOLD, 10)
frame_image(c, f"{ROOT}/public/jewellery/nocturne-pendant.jpg", 160, 220, 430, 430)
frame_image(c, f"{ROOT}/../suvarnelle/cache/91feffc86d47ba4908ef.jpg", 700, 220, 430, 430)
d = ImageDraw.Draw(c)
d.text((160, 690), "A pendant went in.", font=font(F_BODONI, 54), fill=IVORY)
d.text((700, 690), "No pendant came back.", font=font(F_BODONI, 54), fill=GOLD_L)
body = "HTTP 200. Success. One credit spent, and a plausible portrait of the coat she was already wearing."
y = 790
for line in wrap(d, body, font(F_CORM, 44), W - 320):
    d.text((160, y), line, font=font(F_CORM, 44), fill=MUTED)
    y += 58
d.text((160, 950), "That is the failure a try-on pipeline has to catch.", font=font(F_CORM_I, 44), fill=GOLD_L)
save(c, "03.png")

# ---------------------------------------------------------------- 04 clothing works
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 130), "III  ·  WHAT IT DOES WELL", font(F_JOST, 24), GOLD, 10)
frame_image(c, f"{ROOT}/public/looks/lehenga.jpg", 160, 210, 420, 630)
frame_image(c, f"{ROOT}/public/tryon/rukmini-lehenga.jpg", 1340, 210, 420, 630)
d = ImageDraw.Draw(c)
d.text((640, 300), "Clothes.", font=font(F_BODONI, 96), fill=IVORY)
y = 440
for line in wrap(d, "A garment photograph goes in, and the garment comes back on the person: colour, cut, embroidery and border.", font(F_CORM, 42), 640):
    d.text((640, y), line, font=font(F_CORM, 42), fill=MUTED)
    y += 56
y += 30
for line in wrap(d, "So the house adds a small clothing capsule, and the jewellery stays where a jewellery house puts it: finishing the look.", font(F_CORM, 42), 640):
    d.text((640, y), line, font=font(F_CORM, 42), fill=GOLD_L)
    y += 56
save(c, "04.png")

# ---------------------------------------------------------------- 05 the capsule
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 120), "IV  ·  THE CAPSULE", font(F_JOST, 24), GOLD, 10)
names = [("lehenga", "The Rukmini Lehenga", "Oxblood silk, gold zardozi"),
         ("kurta", "The Anandi Kurta Set", "Champagne silk, gota at the yoke"),
         ("anarkali", "The Vaidehi Anarkali", "Emerald silk, gold zari hem")]
x = 160
for slug, name, sub in names:
    frame_image(c, f"{ROOT}/public/looks/{slug}.jpg", x, 200, 400, 600)
    dd = ImageDraw.Draw(c)
    dd.text((x, 830), name, font=font(F_BODONI, 40), fill=IVORY)
    dd.text((x, 890), sub, font=font(F_CORM_I, 32), fill=MUTED)
    x += 530
save(c, "05.png")

# ---------------------------------------------------------------- 06 the try-on
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 120), "V  ·  THE TRY-ON", font(F_JOST, 24), GOLD, 10)
frame_image(c, f"{ROOT}/public/demo/model.jpg", 160, 200, 430, 660)
frame_image(c, f"{ROOT}/public/tryon/vaidehi-anarkali.jpg", 640, 200, 430, 660)
frame_image(c, f"{ROOT}/public/tryon/anandi-kurta.jpg", 1120, 200, 430, 660)
d = ImageDraw.Draw(c)
d.text((160, 900), "One photograph, three looks, about twenty seconds each.", font=font(F_BODONI, 48), fill=IVORY)
d.text((160, 975), "The face, the hair, the pose and the room are left alone. Only the clothes change.", font=font(F_CORM, 40), fill=MUTED)
save(c, "06.png")

# ---------------------------------------------------------------- 07 the gate
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 130), "VI  ·  THE FIDELITY GATE", font(F_JOST, 24), GOLD, 10)
d.text((160, 210), "Every result is checked before anyone sees it.", font=font(F_BODONI, 62), fill=IVORY)
rows = [
    ("Requested item present, right category and colour", "colour distance 65.6"),
    ("Same face and hair", "head 1.8"),
    ("Same pose and background", "margins 1.0 / 1.0"),
    ("Nothing added that was not asked for", "shipped clean"),
]
y = 350
for label, value in rows:
    d.text((160, y), label, font=font(F_CORM, 44), fill=MUTED)
    vw = d.textlength(value, font=font(F_JOST, 30))
    d.text((W - 160 - vw, y + 8), value, font=font(F_JOST, 30), fill=GOLD_L)
    d.line([(160, y + 66), (W - 160, y + 66)], fill=GOLD + (50,), width=1)
    y += 96
d.text((160, 790), "Two results failed and were not shipped.", font=font(F_BODONI, 52), fill=IVORY)
y = 880
for line in wrap(d, "A lehenga that came back wearing a necklace the house does not sell. A saree that came back as a satin gown, with the pallu gone and the pose changed.", font(F_CORM, 40), W - 320):
    d.text((160, y), line, font=font(F_CORM, 40), fill=MUTED)
    y += 52
save(c, "07.png")

# ---------------------------------------------------------------- 08 the allowance
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (160, 130), "VII  ·  THE ALLOWANCE", font(F_JOST, 24), GOLD, 10)
d.text((160, 220), "Eighteen credits for the whole build.", font=font(F_BODONI, 70), fill=IVORY)
items = [
    ("The three demo looks are precomputed", "a judge clicking them spends nothing"),
    ("The same photograph never costs twice", "sha256 of photograph, garment and title"),
    ("A live call only for a genuinely new pair", "with a credit floor and a daily cap"),
]
y = 380
for head, sub in items:
    d.text((160, y), head, font=font(F_CORM, 46), fill=GOLD_L)
    d.text((160, y + 58), sub, font=font(F_CORM, 34), fill=MUTED)
    y += 150
d.line([(160, 830), (W - 160, 830)], fill=GOLD + (60,), width=1)
d.text((160, 880), "13 credits left, and a counter on the page that reads the balance live.", font=font(F_BODONI, 46), fill=IVORY)
save(c, "08.png")

# ---------------------------------------------------------------- 09 end
c = bg()
d = ImageDraw.Draw(c)
spaced(d, (W / 2, 260), "SUVARNELLE", font(F_BODONI, 34), IVORY, 18, anchor_center=True)
center_text(d, 340, "The Trousseau Room", font(F_BODONI, 110), IVORY)
center_text(d, 510, "suvarnelle-tryon.vercel.app", font(F_CORM_I, 56), GOLD_L)
d.line([(160, 660), (W - 160, 660)], fill=GOLD + (70,), width=1)
spaced(d, (W / 2, 710), "NEXT.JS ON VERCEL  ·  KEY SERVER-SIDE ONLY  ·  CLOTHSY TRY-ON API", font(F_JOST, 22), MUTED, 8, anchor_center=True)
spaced(d, (W / 2, 760), "HACKTHEFASHION GLOBAL '26", font(F_JOST, 22), MUTED, 8, anchor_center=True)
save(c, "09.png")
print("plates done")
