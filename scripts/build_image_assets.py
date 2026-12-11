#!/usr/bin/env python3
"""Generate web-optimized profile portrait and ECI Hall of Shame forensic plates.

Reads the local raw portrait photo and forensic PNG figures without modifying
or deleting any source files, writing compact web assets under assets/.
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PORTRAIT_SRC = ROOT / "amit_kumar_profile.jpg"
PORTRAIT_DST = ROOT / "assets" / "profile.jpg"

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
    build_hall_of_shame()


if __name__ == "__main__":
    main()
