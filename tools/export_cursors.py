"""Put Windows cursor packs (.cur / .ani) into the pond: one picture with every frame, and where each one is in it.

    python tools/export_cursors.py <bundled packs dir> <site dir>

It writes <site>/cursors.webp, the 32 px frames of every pack's arrow and hand, 32 in a row, and <site>/js/sets.js,
which says for each pack which frames are its own, how long each one stays and which dot of it points. Then it prints
the makers for the table in the README. Community sets are fetched from their rw-designer.com pages, the same way the
Cursors app finds them.
"""
import io
import json
import re
import struct
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image

PNG = b"\x89PNG\r\n\x1a\n"
SITE = "https://www.rw-designer.com"
UA = {"User-Agent": "Mozilla/5.0 (cursors landing page export)"}

# id, name, source: ("bundled", folder) or ("community", slug, author)
PACKS = [
    ("plasma", "Lightning Plasma", ("community", "lightning-plasma", "Censor_Not")),
    ("fire", "Internal Combustion", ("community", "internal-combustion-animated-", "Censor_Not")),
    ("glitch", "Glitch", ("community", "szubidub-s-glitch-pack", "Szubidub")),
    ("psychedelic", "Psychedelic", ("community", "psychedeliic-animated", "Censor_Not")),
    ("rainbow", "Rainbow Modern", ("bundled", "bibata-rainbow-modern")),
    ("bee", "Bee", ("bundled", "bibata-bee")),
    ("bear", "Kawaii Little Bear", ("community", "kawaiilitbearmimidestino", "NaLexnu")),
    ("bunny", "Sparkly Bunny", ("community", "bunnysparkle", "Lights")),
    ("banana", "Banana", ("bundled", "banana")),
    ("mocha", "Catppuccin Mocha", ("bundled", "catppuccin-mocha")),
    ("magenta", "Neon Magenta", ("bundled", "neon-magenta")),
    ("bluefire", "Electric Cyan Blue Fire", ("community", "electric-cyan-blue-fire", "TheCurGuy")),
    ("purple", "Purple Glowing", ("community", "purple-glowing", "Diamond")),
    ("pixel", "Pixel", ("bundled", "kenney-pixel")),
    ("terminal", "Retrosmart Terminal", ("bundled", "retrosmart-terminal")),
    ("steampunk", "Steampunk", ("community", "steampunk-cursors", "JDDellGuy")),
    ("space", "Space Theme", ("community", "space-theme", "nightklp")),
    ("macos", "macOS", ("bundled", "macos")),
    ("ghost", "Ghost", ("bundled", "bibata-ghost")),
]

BUNDLED_FILES = {"arrow": "Arrow", "hand": "Hand"}
COMMUNITY_CLASSES = {"arrow": "curarrow", "hand": "curlink"}
SIZE = 32  # a frame
ROW = 32  # frames in a row of the picture


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def decode_entry(w, h, blob):
    """One image from a .cur/.ico directory entry, as RGBA."""
    if blob[:8] == PNG:
        return Image.open(io.BytesIO(blob)).convert("RGBA")
    return decode_dib(blob)


def decode_dib(blob):
    """A cursor bitmap: a DIB whose height counts the colour rows and the 1-bit AND mask below them. 32-bit
    images carry their own alpha (the mask is only a fallback); the rest get transparency from the mask."""
    bsize, w, h2, _, bpp, _, _, _, _, used, _ = struct.unpack_from("<IiiHHIIiiII", blob, 0)
    h = abs(h2) // 2
    off = bsize
    pal = []
    if bpp <= 8:
        n = used or (1 << bpp)
        pal = [(blob[off + 4 * i + 2], blob[off + 4 * i + 1], blob[off + 4 * i]) for i in range(n)]
        off += 4 * n
    row = ((w * bpp + 31) // 32) * 4
    xor = blob[off:off + row * h]
    mrow = ((w + 31) // 32) * 4
    andm = blob[off + row * h:off + row * h + mrow * h]
    alpha = bpp == 32 and any(xor[i] for i in range(3, len(xor), 4))
    img = Image.new("RGBA", (w, h))
    px = img.load()
    for y in range(h):
        sy = h - 1 - y  # bottom-up
        r0 = sy * row
        for x in range(w):
            if bpp == 32:
                b, g, r, a = xor[r0 + 4 * x:r0 + 4 * x + 4]
            elif bpp == 24:
                b, g, r = xor[r0 + 3 * x:r0 + 3 * x + 3]
                a = 255
            else:
                if bpp == 8:
                    idx = xor[r0 + x]
                elif bpp == 4:
                    byte = xor[r0 + x // 2]
                    idx = byte >> 4 if x % 2 == 0 else byte & 15
                else:
                    idx = (xor[r0 + x // 8] >> (7 - x % 8)) & 1
                r, g, b = pal[idx] if idx < len(pal) else (0, 0, 0)
                a = 255
            if not alpha:
                masked = andm and (andm[sy * mrow + x // 8] >> (7 - x % 8)) & 1
                a = 0 if masked else 255
            px[x, y] = (r, g, b, a)
    return img


def read_cur(data):
    """Every image in a .cur/.ico with its hotspot: [(image, hx, hy)]."""
    _, kind, count = struct.unpack_from("<HHH", data, 0)
    out = []
    for i in range(count):
        w, h, _, _, hx, hy, size, off = struct.unpack_from("<BBBBHHII", data, 6 + 16 * i)
        w, h = w or 256, h or 256
        img = decode_entry(w, h, data[off:off + size])
        if kind != 2:
            hx = hy = 0  # an .ico has no hotspot
        out.append((img, hx, hy))
    return out


def read_ani(data):
    """An .ani as (frames, steps): frames are .cur byte strings, steps are (frame index, milliseconds)."""
    assert data[:4] == b"RIFF" and data[8:12] == b"ACON", "not an .ani"
    pos, frames, rate, seq, disp = 12, [], None, None, 6
    while pos + 8 <= len(data):
        cid, size = data[pos:pos + 4], struct.unpack_from("<I", data, pos + 4)[0]
        body = data[pos + 8:pos + 8 + size]
        if cid == b"anih" and size >= 36:
            disp = struct.unpack_from("<9I", body, 0)[7] or 6
        elif cid == b"rate":
            rate = list(struct.unpack_from("<%dI" % (size // 4), body))
        elif cid == b"seq ":
            seq = list(struct.unpack_from("<%dI" % (size // 4), body))
        elif cid == b"LIST" and body[:4] == b"fram":
            p = 4
            while p + 8 <= len(body):
                sid, ssz = body[p:p + 4], struct.unpack_from("<I", body, p + 4)[0]
                if sid == b"icon":
                    frames.append(body[p + 8:p + 8 + ssz])
                p += 8 + ssz + (ssz & 1)
        pos += 8 + size + (size & 1)
    order = seq or list(range(len(frames)))
    jiffies = rate or [disp] * len(order)
    steps = [(i, max(20, round(j * 1000 / 60))) for i, j in zip(order, jiffies)]
    return frames, steps


def pick(images, size):
    """The image for a size, with its hotspot: the exact size if the cursor has it, else a smaller one blown up by
    whole pixels (sharp, never soft), else the nearest larger one scaled down."""
    exact = [e for e in images if e[0].width == size]
    whole = sorted((e for e in images if e[0].width < size and size % e[0].width == 0), key=lambda e: -e[0].width)
    larger = sorted((e for e in images if e[0].width > size), key=lambda e: e[0].width)
    img, hx, hy = (exact or whole or larger or sorted(images, key=lambda e: -e[0].width))[0]
    if img.width > size:
        k = size / img.width
        img = img.resize((size, round(img.height * k)), Image.LANCZOS)
        return img, min(round(hx * k), size - 1), min(round(hy * k), img.height - 1)
    if img.width < size:
        k = size // img.width
        big = img.resize((img.width * k, img.height * k), Image.NEAREST)
        img = Image.new("RGBA", (size, max(size, big.height)))
        img.paste(big, (0, 0))
        return img, min(hx * k, size - 1), min(hy * k, img.height - 1)
    return img, min(hx, size - 1), min(hy, img.height - 1)


def frames_of(data):
    """A .cur or .ani file's bytes as (frames, steps): every frame at 32 px, and (frame index, milliseconds) in the
    order they play. The hotspot is the first frame's."""
    if data[:4] == b"RIFF":
        frames, steps = read_ani(data)
        picked = [pick(read_cur(f), SIZE) for f in frames]
    else:
        picked, steps = [pick(read_cur(data), SIZE)], [(0, 0)]
    return [p[0] for p in picked], steps, picked[0][1:]


def community_files(slug):
    html = fetch(f"{SITE}/cursor-set/{slug}").decode("utf-8", "replace")
    found = {}
    for cls, href in re.findall(r'class="itemteaser\s+([^"]*)"><a class="download" href="(/cursor-download/\d+/[^"]+)"', html):
        for role, want in COMMUNITY_CLASSES.items():
            if cls.split()[0] == want and role not in found:
                found[role] = SITE + href
    return found


def write(site_dir, packs):
    """The picture and what's where in it. packs: [(id, name, {role: (frames, steps, (hx, hy))})]"""
    every, lines = [], []
    for pid, name, roles in packs:
        entry = {"id": pid, "name": name}
        for role in BUNDLED_FILES:
            frames, steps, (hx, hy) = roles[role]
            r = entry[role] = {"at": len(every), "n": len(frames), "hx": hx, "hy": hy}
            if len(steps) > 1:
                even = [i for i, _ in steps] == list(range(len(frames))) and len({ms for _, ms in steps}) == 1
                r.update({"ms": steps[0][1]} if even else {"steps": steps})
            every += frames
        lines.append("  " + json.dumps(entry, ensure_ascii=False) + ",\n")
    sheet = Image.new("RGBA", (ROW * SIZE, -(-len(every) // ROW) * SIZE))
    for i, frame in enumerate(every):
        sheet.paste(frame.crop((0, 0, SIZE, SIZE)), (i % ROW * SIZE, i // ROW * SIZE))
    sheet.save(site_dir / "cursors.webp", lossless=True, quality=100, method=6)
    js = "// Written by tools/export_cursors.py, not by hand. For each pack, its arrow and its hand: the first frame in\n" \
         "// cursors.webp and how many follow, the dot that points, and how long a frame stays (or, where the frames\n" \
         "// don't simply play in order, every step as [frame, milliseconds]).\n" \
         "window.CURSOR_SETS = [\n" + "".join(lines) + "];\n"
    (site_dir / "js" / "sets.js").write_text(js, "utf-8", newline="\n")
    print(f"{len(every)} frames, {(site_dir / 'cursors.webp').stat().st_size // 1024} KB")


def main(bundled_dir, site_dir):
    bundled_dir, site_dir = Path(bundled_dir), Path(site_dir)
    packs, makers = [], []
    for pid, name, src in PACKS:
        blobs = {}
        if src[0] == "bundled":
            folder = bundled_dir / src[1]
            ini = dict(l.split("=", 1) for l in (folder / "pack.ini").read_text("utf-8").splitlines() if "=" in l)
            makers.append((name, ini.get("author", ""), ini.get("license", ""), ini.get("url", "")))
            for role, stem in BUNDLED_FILES.items():
                blobs[role] = next(f for f in (folder / f"{stem}.ani", folder / f"{stem}.cur") if f.exists()).read_bytes()
        else:
            _, slug, author = src
            makers.append((name, author, "Public domain", f"{SITE}/cursor-set/{slug}"))
            for role, url in community_files(slug).items():
                blobs[role] = fetch(url)
                time.sleep(0.4)
        packs.append((pid, name, {role: frames_of(data) for role, data in blobs.items()}))
    write(site_dir, packs)
    for name, author, license, url in makers:
        print(f"| [{name}]({url}) | {author} | {license} |")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
