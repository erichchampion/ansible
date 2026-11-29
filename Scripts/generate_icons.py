#!/usr/bin/env python3
"""Generate the AppIcon asset catalog for both iOS and macOS.

Requires Pillow: python3 -m pip install pillow
Run from anywhere: python3 Scripts/generate_icons.py
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ICONSET = ROOT / "Sources" / "Resources" / "Assets.xcassets" / "AppIcon.appiconset"
MASTER_SIZE = 1024
FONT_PATH = Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf")


def make_master() -> Image.Image:
    image = Image.new("RGB", (MASTER_SIZE, MASTER_SIZE))
    draw = ImageDraw.Draw(image)

    top = (44, 68, 140)
    bottom = (12, 20, 51)
    for y in range(MASTER_SIZE):
        t = y / (MASTER_SIZE - 1)
        color = tuple(round(a + (b - a) * t) for a, b in zip(top, bottom))
        draw.line((0, y, MASTER_SIZE, y), fill=color)

    font = ImageFont.truetype(str(FONT_PATH), 520)
    bounds = draw.textbbox((0, 0), "AW", font=font)
    width = bounds[2] - bounds[0]
    height = bounds[3] - bounds[1]
    draw.text(
        ((MASTER_SIZE - width) / 2 - bounds[0], (MASTER_SIZE - height) / 2 - bounds[1]),
        "AW",
        font=font,
        fill=(255, 255, 255),
    )
    return image


def entries() -> list[tuple[str, str, int, str]]:
    specs: list[tuple[str, list[tuple[str, list[int]]]]] = [
        ("iphone", [(20, [2, 3]), (29, [2, 3]), (40, [2, 3]), (60, [2, 3])]),
        ("ipad", [(20, [1, 2]), (29, [1, 2]), (40, [1, 2]), (76, [1, 2]), (83.5, [2])]),
        (
            "mac",
            [
                (16, [1, 2]),
                (32, [1, 2]),
                (128, [1, 2]),
                (256, [1, 2]),
                (512, [1, 2]),
            ],
        ),
        ("ios-marketing", [(1024, [1])]),
    ]

    result: list[tuple[str, str, int, str]] = []
    for idiom, groups in specs:
        for base, scales in groups:
            for scale in scales:
                filename = f"Icon-{base}x{base}@{scale}x.png"
                pixels = round(float(base) * scale)
                result.append((f"{base}x{base}", idiom, pixels, filename))
    return result


def main() -> None:
    ICONSET.mkdir(parents=True, exist_ok=True)
    master = make_master()

    contents = []
    for size, idiom, pixels, filename in entries():
        master.resize((pixels, pixels), Image.Resampling.LANCZOS).save(
            ICONSET / filename, "PNG", optimize=True
        )
        contents.append(
            {
                "size": size,
                "idiom": idiom,
                "scale": f"{filename.split('@')[-1].split('.')[0]}",
                "filename": filename,
            }
        )

    (ICONSET / "Contents.json").write_text(
        json.dumps(
            {
                "images": contents,
                "info": {"author": "xcode", "version": 1},
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(contents)} icons to {ICONSET}")


if __name__ == "__main__":
    main()
