#!/usr/bin/env python3
"""Build the 18 landmark twins for Double Vision (16 Dec 2026 edition).

Downloads each CC photograph from Wikimedia Commons, centre-crops it to
4:3, prints it at 1600x1200 WebP, then composites a tampered twin with
eight edits. Edit strength and hotspot radius shrink stage by stage, so
the hunt gets harder in a way the logic test can assert. Credits come
from the Commons API at build time and land in tools/credits.json.
"""
import colorsys
import io
import json
import math
import os
import random
import re
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTOS = os.path.join(ROOT, "game", "photos")
W, H = 1600, 1200
UA = {"User-Agent": "DoubleVision/2.0 (make.fun entry; contact via github bigD90girth)"}

# slug, display name, place, Commons file URL, focal-y (0 top .. 1 bottom)
SCENES = [
    ("machu", "Machu Picchu", "Peru",
     "https://upload.wikimedia.org/wikipedia/commons/e/eb/Machu_Picchu%2C_Peru.jpg", 0.45),
    ("goldengate", "Golden Gate", "San Francisco",
     "https://upload.wikimedia.org/wikipedia/commons/0/0d/Golden_Gate_Bridge_Clear.JPG", 0.45),
    ("eiffel", "Eiffel Tower", "Paris",
     "https://upload.wikimedia.org/wikipedia/commons/7/7e/Eiffel_Tower_%26_Seine%2C_Paris_May_2014.jpg", 0.42),
    ("taj", "Taj Mahal", "Agra",
     "https://upload.wikimedia.org/wikipedia/commons/1/1d/Taj_Mahal_%28Edited%29.jpeg", 0.45),
    ("sydney", "Sydney Harbour", "Sydney",
     "https://upload.wikimedia.org/wikipedia/commons/5/53/Sydney_Opera_House_and_Harbour_Bridge_Dusk_%282%29_2019-06-21.jpg", 0.45),
    ("westminster", "Westminster", "London",
     "https://upload.wikimedia.org/wikipedia/commons/9/97/Palace_of_Westminster%2C_London_-_Feb_2007.jpg", 0.42),
    ("borobudur", "Borobudur", "Java",
     "https://upload.wikimedia.org/wikipedia/commons/a/ae/Borobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-04.jpg", 0.45),
    ("venice", "Grand Canal", "Venice",
     "https://upload.wikimedia.org/wikipedia/commons/8/88/Venice_%28grand_canal%29_-_panoramio.jpg", 0.45),
    ("santorini", "Oia", "Santorini",
     "https://upload.wikimedia.org/wikipedia/commons/9/9c/Santorini_Oia_View.jpg", 0.45),
    ("kyoto", "Fushimi Inari", "Kyoto",
     "https://upload.wikimedia.org/wikipedia/commons/9/90/Fushimi_Inari%2C_Kyoto_-_panoramio.jpg", 0.45),
    ("burano", "Burano from above", "Venice lagoon",
     "https://upload.wikimedia.org/wikipedia/commons/c/c4/Burano_Vendig_Aug_2021_4.jpg", 0.5),
    ("shibuya", "Shibuya Crossing", "Tokyo",
     "https://upload.wikimedia.org/wikipedia/commons/c/c5/Tokyo_Shibuya_Scramble_Crossing_2018-10-09.jpg", 0.45),
    ("colosseum", "Colosseum", "Rome",
     "https://upload.wikimedia.org/wikipedia/commons/5/53/Colosseum_in_Rome%2C_Italy_-_April_2007.jpg", 0.45),
    ("chureito", "Chureito Pagoda", "Mount Fuji",
     "https://upload.wikimedia.org/wikipedia/commons/3/3b/Chureito_Pagoda_and_Mount_Fuji_20241022.jpg", 0.42),
    ("hallstatt", "Hallstatt", "Austria",
     "https://upload.wikimedia.org/wikipedia/commons/4/41/Hallstatt_village_and_mountain_reflections_on_Lake_Hallstatt%2C_Austria.jpg", 0.45),
    ("amsterdam", "Damrak canal houses", "Amsterdam",
     "https://upload.wikimedia.org/wikipedia/commons/e/ef/Colorful_canal_houses_at_golden_hour_in_Damrak_avenue_Amsterdam_the_Netherlands.jpg", 0.45),
    ("hongkong", "Hong Kong Harbour", "Hong Kong",
     "https://upload.wikimedia.org/wikipedia/commons/a/a4/Hong_Kong_Harbour_Night_2019-06-11.jpg", 0.45),
    ("timessquare", "Times Square", "New York",
     "https://upload.wikimedia.org/wikipedia/commons/d/dc/Times_Square_at_night_20170313.jpg", 0.45),
]

KINDS = ["repaint", "vanish", "glow", "shade", "repaint", "vanish", "sign", "bird"]


def strength_for(stage):
    """Edit strength per stage (1-based): loud at first, whisper by 18."""
    if stage <= 12:
        return round(0.95 - 0.05 * (stage - 1), 2)
    return [0.37, 0.34, 0.31, 0.29, 0.27, 0.25][stage - 13]


def avg_radius_for(stage):
    """Mean hotspot radius in print pixels, shrinking every stage."""
    if stage <= 12:
        return round(36.0 - (36.0 - 20.375) * (stage - 1) / 11, 3)
    return [20.0, 19.6, 19.2, 18.9, 18.6, 18.3][stage - 13]


def hotspots_for(stage, slug):
    """Eight spread-out edit points from a jittered 4x2 grid, seeded."""
    rng = random.Random(f"dv18-{slug}")
    avg = avg_radius_for(stage)
    offsets = [-3, -2, -1, 0, 0, 1, 2, 3]
    rng.shuffle(offsets)
    points = []
    cells = [(c, r) for r in range(2) for c in range(4)]
    rng.shuffle(cells)
    for i, (col, row) in enumerate(cells):
        x = int((col + 0.5) * W / 4 + rng.uniform(-110, 110))
        y = int((row + 0.5) * H / 2 + rng.uniform(-130, 130))
        x = max(90, min(W - 90, x))
        y = max(90, min(H - 90, y))
        kind = KINDS[(i + stage) % len(KINDS)]
        if kind == "bird" and y > 430:
            kind = "glow"
        points.append({"x": x, "y": y, "r": round(avg + offsets[i], 1), "kind": kind})
    return points


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as resp:
        return resp.read()


def credit_for(url):
    """Author + licence for one Commons file, via the API."""
    name = urllib.parse.unquote(url.rsplit("/", 1)[-1])
    api = ("https://commons.wikimedia.org/w/api.php?action=query&format=json"
           "&prop=imageinfo&iiprop=extmetadata&titles="
           + urllib.parse.quote("File:" + name))
    data = json.loads(fetch(api))
    page = next(iter(data["query"]["pages"].values()))
    meta = page["imageinfo"][0]["extmetadata"]
    artist = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "unknown"))
    artist = re.sub(r"\s+", " ", artist).strip()
    artist = re.split(r"\. | at https?://| \(Flickr\)| from ", artist)[0]
    artist = artist.replace("This Photo was taken by ", "").strip(" .")[:60]
    licence = meta.get("LicenseShortName", {}).get("value", "CC")
    return {"file": name, "artist": artist, "licence": licence, "url": url}


def crop_print(img, focal_y):
    img = img.convert("RGB")
    target = W / H
    w, h = img.size
    if w / h > target:
        nw = int(h * target)
        left = (w - nw) // 2
        img = img.crop((left, 0, left + nw, h))
    else:
        nh = int(w / target)
        top = int((h - nh) * focal_y)
        img = img.crop((0, top, w, top + nh))
    return img.resize((W, H), Image.LANCZOS)


def ellipse_mask(size, feather):
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([feather, feather, size[0] - feather, size[1] - feather], fill=255)
    return mask.filter(ImageFilter.GaussianBlur(feather))


def hue_shift(patch, degrees):
    hsv = patch.convert("HSV")
    h, s, v = hsv.split()
    shift = int(degrees / 360 * 255)
    h = h.point(lambda p: (p + shift) % 256)
    return Image.merge("HSV", (h, s, v)).convert("RGB")


def apply_edit(base, twin, spot, strength):
    x, y, r, kind = spot["x"], spot["y"], int(spot["r"] * 2.1), spot["kind"]
    box = (x - r, y - r, x + r, y + r)
    patch = base.crop(box)
    # A hue shift on pale sky or stone reads as a coloured blob, not a
    # repainted object. On unsaturated patches, brighten or darken
    # instead: a lit window, a shadow that moved.
    if kind in ("repaint", "sign"):
        sat = patch.convert("HSV").split()[1]
        mean_sat = sum(sat.histogram()[i] * i for i in range(256)) / max(1, sat.width * sat.height)
        if mean_sat < 62:
            kind = "glow" if (x + y) % 2 == 0 else "shade"
            spot["kind"] = kind
    if kind == "repaint":
        patch = hue_shift(patch, 55 + 85 * strength)
        patch = ImageEnhance.Color(patch).enhance(1.15)
        alpha = 0.45 + 0.55 * strength
    elif kind == "vanish":
        dx = 3 * r if x < W // 2 else -3 * r
        src = base.crop((x + dx - r, y - r, x + dx + r, y + r)).transpose(Image.FLIP_LEFT_RIGHT)
        patch = src
        alpha = 0.55 + 0.45 * strength
    elif kind == "glow":
        patch = ImageEnhance.Brightness(patch).enhance(1 + 0.55 * strength)
        patch = ImageEnhance.Color(patch).enhance(1 + 0.35 * strength)
        alpha = 0.85
    elif kind == "shade":
        patch = ImageEnhance.Brightness(patch).enhance(1 - 0.5 * strength)
        alpha = 0.85
    elif kind == "sign":
        patch = ImageEnhance.Color(patch).enhance(1 + 0.9 * strength)
        patch = ImageEnhance.Contrast(patch).enhance(1 + 0.45 * strength)
        patch = hue_shift(patch, 30 * strength)
        alpha = 0.9
    elif kind == "bird":
        d = ImageDraw.Draw(patch, "RGBA")
        s = r * 0.55
        ink = (25, 25, 35, int(140 + 110 * strength))
        d.arc([r - s, r - s * 0.5, r, r + s * 0.5], 200, 340, fill=ink, width=max(3, r // 7))
        d.arc([r, r - s * 0.5, r + s, r + s * 0.5], 200, 340, fill=ink, width=max(3, r // 7))
        alpha = 1.0
    else:
        alpha = 0.8
    mask = ellipse_mask(patch.size, max(4, r // 4)).point(lambda p: int(p * alpha))
    twin.paste(patch, (x - r, y - r), mask)


def main():
    os.makedirs(PHOTOS, exist_ok=True)
    catalog, credits = [], {}
    for idx, (slug, name, place, url, focal) in enumerate(SCENES):
        stage = idx + 1
        print(f"stage {stage:2d} {slug} ...", flush=True)
        credits[slug] = credit_for(url)
        print("   credit:", credits[slug]["artist"], "|", credits[slug]["licence"])
        raw = Image.open(io.BytesIO(fetch(url)))
        base = crop_print(raw, focal)
        twin = base.copy()
        spots = hotspots_for(stage, slug)
        strength = strength_for(stage)
        for spot in spots:
            apply_edit(base, twin, spot, strength)
        base.save(os.path.join(PHOTOS, f"{slug}-a.webp"), quality=74, method=6)
        twin.save(os.path.join(PHOTOS, f"{slug}-b.webp"), quality=74, method=6)
        catalog.append({
            "slug": slug, "name": name, "place": place, "stage": stage,
            "strength": strength, "avgRadius": avg_radius_for(stage),
            "credit": f"{credits[slug]['artist']} ({credits[slug]['licence']})",
            "spots": spots,
        })
    with open(os.path.join(ROOT, "tools", "credits.json"), "w") as f:
        json.dump(credits, f, indent=1)
    lines = ["// Generated by tools/build-photos.py: stage data for the 18 prints.",
             "export const SCENES = ["]
    for c in catalog:
        lines.append("  " + json.dumps(c) + ",")
    lines.append("];")
    with open(os.path.join(ROOT, "game", "src", "scene-data.js"), "w") as f:
        f.write("\n".join(lines) + "\n")
    total = sum(os.path.getsize(os.path.join(PHOTOS, n)) for n in os.listdir(PHOTOS))
    print(f"done: {len(catalog)} scenes, photos {total/1e6:.1f} MB")


if __name__ == "__main__":
    main()
