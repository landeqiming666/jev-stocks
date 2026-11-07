"""Export the generated source candidate with Pillow and NumPy; no API calls."""

from pathlib import Path
import hashlib
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent
original = Image.open(ROOT / "sentinel-generated-master.png").convert("RGB")
pixels = np.asarray(original).astype(np.float32)

# Copy NumPy-backed images before floodfill: their pixel buffers are read-only.
edge_mask = Image.fromarray(((pixels.min(axis=2) < 247) * 255).astype("uint8")).copy()
ImageDraw.floodfill(edge_mask, (0, 0), 128)
silhouette = np.asarray(edge_mask) != 128
alpha_image = Image.fromarray((silhouette * 255).astype("uint8")).filter(
    ImageFilter.GaussianBlur(0.65)
)
alpha = np.asarray(alpha_image)
assert (alpha == 0).sum() > 200_000, "Outside background must be transparent"
assert alpha[512, 512] == 255, "The center signal must remain opaque"
light = original.convert("RGBA")
light.putalpha(alpha_image)
light.save(ROOT / "sentinel-light-1024.png")

# Recolor the generated geometry, retaining the original red signal.
luminance = pixels.mean(axis=2)
red = (pixels[:, :, 0] - pixels[:, :, 1] > 40) & (
    pixels[:, :, 0] - pixels[:, :, 2] > 40
)
mark_weight = np.clip((165 - luminance) / 55, 0, 1)
mark_weight[red] = 0
shade = ((luminance - 241) * 0.35)[:, :, None]
dark_tile = np.clip(np.array([36, 39, 45]) + shade, 16, 68)
dark_rgb = dark_tile * (1 - mark_weight[:, :, None]) + np.array(
    [241, 236, 223]
) * mark_weight[:, :, None]
dark_rgb[red] = np.clip(
    pixels[red] * np.array([1.03, 1.11, 1.10]) + np.array([2, 3, 4]), 0, 255
)
dark = Image.fromarray(dark_rgb.astype("uint8")).convert("RGBA")
dark.putalpha(alpha_image)
dark.save(ROOT / "sentinel-dark-1024.png")

for name, icon in [("light", light), ("dark", dark)]:
    sizes_dir = ROOT / name
    sizes_dir.mkdir(exist_ok=True)
    for size in [16, 32, 64, 128, 256, 512]:
        icon.resize((size, size), Image.Resampling.LANCZOS).save(
            sizes_dir / f"icon-{size}.png"
        )
    icon.save(ROOT / f"sentinel-{name}.icns", format="ICNS")

font_path = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
title_font = ImageFont.truetype(font_path, 34)
small_font = ImageFont.truetype(font_path, 19)
label_font = ImageFont.truetype(font_path, 16)
background = np.zeros((880, 1440, 3), dtype=np.uint8)
for y in range(880):
    background[y, :720, :] = np.array([247, 245, 240]) + round(3 * y / 880)
    background[y, 720:, :] = np.array([25, 28, 33]) + round(8 * y / 880)
preview = Image.fromarray(background)
draw = ImageDraw.Draw(preview)
for x0, theme, icon, ink, muted in [
    (0, "Light", light, "#24272D", "#636873"),
    (720, "Dark", dark, "#F1ECDF", "#A1A7B0"),
]:
    draw.text((x0 + 64, 46), "Thesis Sentinel", font=title_font, fill=ink)
    draw.text((x0 + 64, 101), f"App icon / {theme}", font=small_font, fill=muted)
    large = icon.resize((430, 430), Image.Resampling.LANCZOS)
    preview.paste(large, (x0 + 145, 174), large)
    draw.line(
        (x0 + 64, 650, x0 + 656, 650),
        fill="#DBD7CF" if x0 == 0 else "#3E424A",
        width=1,
    )
    draw.text((x0 + 64, 674), "At actual size", font=small_font, fill=muted)
    for cx, size in [(x0 + 124, 32), (x0 + 282, 64), (x0 + 448, 128)]:
        small = icon.resize((size, size), Image.Resampling.LANCZOS)
        preview.paste(small, (cx - size // 2, 746 - size // 2), small)
        draw.text((cx, 827), f"{size} px", font=label_font, fill=muted, anchor="mm")
preview.save(ROOT / "sentinel-light-dark-preview.png")

manifest = []
for path in sorted(ROOT.rglob("*")):
    if path.is_file() and path.suffix in {".png", ".icns"}:
        with Image.open(path) as image:
            image.load()
            manifest.append(
                {
                    "file": str(path.relative_to(ROOT)),
                    "format": image.format,
                    "dimensions": list(image.size),
                    "mode": image.mode,
                    "bytes": path.stat().st_size,
                    "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                }
            )
(ROOT / "asset-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(json.dumps({"assets_verified": len(manifest), "transparent_pixels": int((alpha == 0).sum())}))
