#!/usr/bin/env python3
"""Generate web-optimized profile portrait and ECI Hall of Shame forensic plates.

Reads the local raw portrait photo and forensic PNG figures without modifying
or deleting any source files, writing compact web assets under assets/.
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PORTRAIT_SRC = ROOT / "amit_kumar_profile.jpg"
PORTRAIT_DST = ROOT / "assets" / "profile.jpg"
FAVICON_PNG_DST = ROOT / "assets" / "favicon.png"
APPLE_ICON_DST = ROOT / "assets" / "apple-touch-icon.png"
FAVICON_ICO_DST = ROOT / "favicon.ico"

HALL_SRC_DIR = ROOT.parent / "india_political_backend" / "docs" / "blog" / "figures"
HALL_DST_DIR = ROOT / "assets" / "hall-of-shame"

HALL_PLATES = [
    ("v11_eci_hall_of_shame_messy_scans.png", "eci-hall-of-shame-scans.webp"),
    ("v11_real_crops_blur_blotches_and_ro_bug.png", "eci-zoomed-form20-pathologies.webp"),
    ("v11_messy_before_after_real_scans.png", "eci-before-after-recovery.webp"),
]


def build_portrait() -> None:
    if not PORTRAIT_SRC.exists():
        raise FileNotFoundError(f"Missing portrait source: {PORTRAIT_SRC}")

    with Image.open(PORTRAIT_SRC) as raw:
        img = ImageOps.exif_transpose(raw).convert("RGB")
        w, h = img.size
        side = min(w, h)
        left = (w - side) // 2
        top = (h - side) // 2
        square = img.crop((left, top, left + side, top + side))
        resized = square.resize((560, 560), Image.Resampling.LANCZOS)
        PORTRAIT_DST.parent.mkdir(parents=True, exist_ok=True)
        resized.save(
            PORTRAIT_DST,
            format="JPEG",
            quality=88,
            optimize=True,
            progressive=True,
        )
    kb = PORTRAIT_DST.stat().st_size / 1024
    print(f"Portrait built: {PORTRAIT_DST.relative_to(ROOT)} (560x560, {kb:.1f} KB)")


def _render_circular_dp(base_square: Image.Image, size: int, ring_frac: float = 0.055) -> Image.Image:
    """Render a supersampled circular portrait icon with a subtle cyan-gold ring."""
    scale = 4
    hi = size * scale
    w, h = base_square.size

    # Slightly tighter head-and-shoulders crop so face reads clearly at 16px-32px
    crop_box = (
        int(w * 0.11),
        int(h * 0.04),
        int(w * 0.89),
        int(h * 0.82),
    )
    face = base_square.crop(crop_box).resize((hi, hi), Image.Resampling.LANCZOS)
    face = ImageEnhance.Contrast(face).enhance(1.06)
    face = ImageEnhance.Sharpness(face).enhance(1.15)
    face_rgba = face.convert("RGBA")

    # Supersampled circular mask
    outer_mask = Image.new("L", (hi, hi), 0)
    ImageDraw.Draw(outer_mask).ellipse((0, 0, hi - 1, hi - 1), fill=255)

    # Diagonal cyan -> gold ring background matching the hero portrait frame
    ring_img = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    px = ring_img.load()
    c1 = (88, 196, 221)   # #58C4DD cyan
    c2 = (244, 196, 48)   # #F4C430 gold
    denom = max(1, (hi - 1) * 2)
    for y in range(hi):
        for x in range(hi):
            t = (x + y) / denom
            r = int(c1[0] + (c2[0] - c1[0]) * t)
            g = int(c1[1] + (c2[1] - c1[1]) * t)
            b = int(c1[2] + (c2[2] - c1[2]) * t)
            px[x, y] = (r, g, b, 255)
    ring_img.putalpha(outer_mask)

    # Inner portrait circle inset by ring thickness
    inset = max(2, int(round(hi * ring_frac)))
    inner_mask = Image.new("L", (hi, hi), 0)
    ImageDraw.Draw(inner_mask).ellipse((inset, inset, hi - 1 - inset, hi - 1 - inset), fill=255)

    out = ring_img.copy()
    out.paste(face_rgba, (0, 0), inner_mask)
    return out.resize((size, size), Image.Resampling.LANCZOS)


def build_favicons() -> None:
    if not PORTRAIT_SRC.exists():
        raise FileNotFoundError(f"Missing portrait source: {PORTRAIT_SRC}")

    with Image.open(PORTRAIT_SRC) as raw:
        img = ImageOps.exif_transpose(raw).convert("RGB")
        w, h = img.size
        side = min(w, h)
        left = (w - side) // 2
        top = (h - side) // 2
        square = img.crop((left, top, left + side, top + side))

        fav64 = _render_circular_dp(square, 64, ring_frac=0.065)
        fav64.save(FAVICON_PNG_DST, format="PNG", optimize=True)

        apple180 = _render_circular_dp(square, 180, ring_frac=0.05)
        apple180.save(APPLE_ICON_DST, format="PNG", optimize=True)

        # Multi-size ICO (16, 32, 48) for broad browser tab support
        ico_src = _render_circular_dp(square, 128, ring_frac=0.07)
        ico_src.save(
            FAVICON_ICO_DST,
            format="ICO",
            sizes=[(16, 16), (32, 32), (48, 48)],
        )

    print(
        f"Favicons built: {FAVICON_PNG_DST.relative_to(ROOT)} ({FAVICON_PNG_DST.stat().st_size / 1024:.1f} KB), "
        f"{APPLE_ICON_DST.relative_to(ROOT)} ({APPLE_ICON_DST.stat().st_size / 1024:.1f} KB), "
        f"{FAVICON_ICO_DST.relative_to(ROOT)} ({FAVICON_ICO_DST.stat().st_size / 1024:.1f} KB)"
    )


def build_hall_of_shame() -> None:
    HALL_DST_DIR.mkdir(parents=True, exist_ok=True)
    for src_name, dst_name in HALL_PLATES:
        src = HALL_SRC_DIR / src_name
        dst = HALL_DST_DIR / dst_name
        if not src.exists():
            raise FileNotFoundError(f"Missing Hall of Shame source: {src}")

        with Image.open(src) as raw:
            img = ImageOps.exif_transpose(raw)
            if img.mode not in ("RGB", "RGBA"):
                img = img.convert("RGB")
            w, h = img.size
            max_w = 1600
            if w > max_w:
                new_h = round(h * (max_w / w))
                img = img.resize((max_w, new_h), Image.Resampling.LANCZOS)
            img.save(dst, format="WEBP", quality=85, method=6)
        kb = dst.stat().st_size / 1024
        print(f"Plate built: {dst.relative_to(ROOT)} ({img.size[0]}x{img.size[1]}, {kb:.1f} KB)")


def main() -> None:
    build_portrait()
    build_favicons()
    build_hall_of_shame()


if __name__ == "__main__":
    main()
