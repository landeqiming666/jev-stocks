# Sentinel app icon candidate

Created 2026-11-07 for the Thesis Sentinel interface refresh.

Two brackets surround a red signal: attention, evidence, and protecting an
investment thesis. Warm ivory and graphite follow the existing product palette.

## Files

- `sentinel-light-dark-preview.png`: side-by-side preview with small-size samples.
- `sentinel-light-1024.png`: transparent light icon master.
- `sentinel-dark-1024.png`: transparent dark icon master.
- `sentinel-light.icns` and `sentinel-dark.icns`: macOS icon containers.
- `light/` and `dark/`: PNG exports at 16, 32, 64, 128, 256, and 512 pixels.
- `sentinel-generated-master.png`: unchanged image API output.
- `generation-prompt.txt`: the complete generation prompt.
- `generation-metadata.json`: provider, model, and provider-reported usage.
- `asset-manifest.json`: decoded image dimensions and SHA-256 hashes.
- `prepare_assets.py`: reproducible local export; requires Pillow and NumPy.

## Provenance

One image was generated through `https://www.codeok.cc/v1/images/generations`
using the provider-listed `grok-imagine-image-quality` model and the installed
`api-imagegen` helper. No reference documents, holdings, or private product data
were sent. Credentials are absent from these assets.

The light icon removes the external white background. The dark icon is a local
palette conversion of the same generated geometry. Resizing, transparency,
ICNS containers, and the comparison preview are local post-processing.
The provider returned a usage value named `cost_in_usd_ticks`; its conversion
and final account charge have not been verified.

## Integration status

These are review candidates. The application icon configuration and running UI
have not been changed. A dark icon does not implement application dark mode or
automatic Dock icon switching.

The requested UI refresh should provide System / Light / Dark appearance,
persist the preference, follow OS changes in System mode, and apply the selected
theme before the first paint. Charts, evidence highlights, banners, focus rings,
and drawers need theme-aware colors; reduced-motion support must be preserved.
