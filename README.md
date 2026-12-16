# amitportal.github.io

Public web portfolio for **Amit Kumar**, hosted at [https://amitportal.github.io/](https://amitportal.github.io/).

## Overview

This site brings together Amit Kumar's open-source engineering systems, scientific research, public datasets, open models, essays, and institutional work. It publishes the full Preamble of *Expanded Human Rights* (book in development) with seven live animations. It also includes twelve policy essays, a 644-book reading list, and 67 open university courses. Side notes and Right to Information forensics sit on a separate [Musings](musings.html) page.

It features five interactive visual labs built on verified public data:

1. [**India Open Delimitation**](https://amitportal.github.io/#lab-delimitation) follows two fictional villages to a shared market in a Three.js valley. Try closing the bridge, moving a boundary and balancing two seats. Explore the Himachal Pradesh research map and compare proposals for all 36 states and union territories. Public report examples run locally with a keyword check.
   The second tab, [How we draw boundaries](https://amitportal.github.io/#lab-boundaries), restores the 8-chapter India-scale boundary builder across all 36 states and union territories.
2. [**Discourse Audit**](https://amitportal.github.io/#lab-discourse) compares parliamentary questions and Assembly debates. Explore the 543-seat and 824-seat scenarios and test the compact English text model locally.
3. [**Form20Former v2**](https://amitportal.github.io/#lab-form20) shows the Abdasa source row and a sideways Daskroi scan. Editing sample cells tests arithmetic and missing values. The model evaluation is reported separately.
4. [**india-erolls-unroll**](https://amitportal.github.io/#lab-unroll) uses illustrated electoral roll covers in Gujarati, Hindi and English. Move the divider, stretch a section and check the voter count.
5. [**CoRE Stack Village Atlas**](https://amitportal.github.io/#lab-corestack) follows water through the valley. Explore illustrative facility distances, Mission Antyodaya survey groups, national livestock counts and field questions.

Each Living Rights animation includes an interactive example and individual playback control. The Musings estimator compares independent processing with one shared pass per revision.

## Boundary animation

The second tab connects directly from the first tab's constituency concepts into the eight-chapter India-scale boundary builder.
Chapters 2 and 3 keep the real Una close-up of 18 Census villages, neighbour links, and the traced boundary cut.
Chapters 4 through 8 scale up to all 36 states and union territories with live Assembly, Lok Sabha, reservation seal, and national maps.

To reproduce the Himachal village close-up, use an isolated checkout of [India Open Delimitation at df163026](https://github.com/amitportal/india-open-delimitation/tree/df1630262a3c62b01cfc8f81904ac0d09c3e6238).
To rebuild all 36 state map bundles and the national outline, run `python3 scripts/build_india_maps.py`.

```bash
# Run from the portfolio root. Set SOURCE to the isolated project checkout.
(cd "$SOURCE" && uv run open-delimitation run himachal && uv run open-delimitation verify runs/releases/himachal-v1 --datapack runs/datapacks/himachal)
uv run --project "$SOURCE" python scripts/build_boundaries.py "$SOURCE"
python3 scripts/verify_portfolio.py
```

The export checks the data pack and the SHA-256 fingerprint of the assignments.
The portfolio verifier checks the seat populations, local connections and parliamentary groups.

## Field maps

[Bhavnagar](https://amitportal.github.io/#atlas) shows eight annual estimates for 116 catchments.
Source data come from [CoRE Stack](https://github.com/core-stack-org/core-stack-backend/blob/95c429d83d70a75f7021b2f930efead36ac65ca8/docs/challenges/core_stack_innovation_2025/data/hydrology_Gujarat_Bhavnagar_Bhavnagar.geojson).
Each measure keeps the same colour scale across years.
Values are rounded to 0.1 mm and outlines are simplified for regional display.
[Himachal Pradesh](https://amitportal.github.io/#himachal) compares 68 baseline Assembly seats with 36 proposed seats. See the [source files](https://github.com/amitportal/india-open-delimitation/tree/df1630262a3c62b01cfc8f81904ac0d09c3e6238/web/data/himachal).
Both maps are for exploration only.

Run `uv run scripts/build_atlas.py` to regenerate the local layers from pinned public revisions.
The build checks Git blob hashes, geometries and counts before writing each layer.
Leaflet loads on demand. Visitors can turn off the [OpenStreetMap](https://www.openstreetmap.org/copyright) basemap and explore the project layers independently.

## Repository Structure

```text
.
├── index.html                        # Main static portfolio page
├── musings.html                      # Separate Musings and public-data forensics page
├── .nojekyll                         # Serves static files directly on GitHub Pages
├── favicon.ico                       # Multi-size circular portrait favicon
├── assets/                           # Portrait, favicons, and Form20Former scan plates
├── css/styles.css                    # Dual-theme dark and light styles
├── data/
│   ├── commons_archive.json          # Twelve policy essays, 644 books, and 67 courses
│   └── portfolio_benchmarks.json     # Compact verified public benchmark dataset
├── js/
│   ├── atlas.js                      # Bhavnagar water and Himachal constituency maps
│   ├── app.js                        # Main portfolio navigation, lightbox, catalog, and search
│   ├── library.js                    # Essays reader, 644-book list, and 67 open courses
│   ├── musings.js                    # Musings page controls and Public Info Tax estimator
│   ├── catalog-data.js               # Public works, epistemology, and career timeline
│   ├── living-rights-animations.js   # Seven Canvas animations for Expanded Human Rights
│   ├── stage-engine.js               # Shared animation timeline and playback controls
│   └── theatres/                     # Five interactive project lab modules
└── scripts/
    ├── build_atlas.py                # Rebuild regional layers from public sources
    ├── build_commons_archive.py      # Recompile books, courses, treatises, and WebP figures
    ├── build_image_assets.py         # Builds optimized web portrait and forensic WebP plates
    ├── build_portfolio_data.py       # Compiles public JSON benchmarks (Python 3.12 stdlib)
    ├── check_demos.py                # Optional Chromium interaction and layout checks
    └── verify_portfolio.py           # Checks privacy isolation, assets, and module integrity
```

## Local Preview

Start a local web server from the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/` in a browser.

## Verification

Run the verification script before committing changes:

```bash
python3 scripts/verify_portfolio.py
```

With the local preview running, exercise all 33 chapters, the Living Rights examples and the Musings estimator in Chromium.
These optional tests use Playwright and can also target a published URL.

```bash
uv run --no-project --with playwright playwright install chromium
uv run --no-project --with playwright python scripts/check_demos.py
uv run --no-project --with playwright python scripts/check_demos.py --no-webgl
```

## License

This website code is released into the public domain under [LICENSE](LICENSE). Linked open-source projects, models, and datasets retain their respective open licenses (`AGPL-3.0`, `CC-BY-4.0`, `Apache-2.0`).

The map viewer bundles [Leaflet 1.9.4](assets/vendor/leaflet/LICENSE). The map data retain their source projects’ terms.
The valley uses Three.js r160, loaded locally on demand under its [MIT license](assets/vendor/THREE-LICENSE).
Devices without WebGL use a top-down render of the same scene with animated routes.
The bundled Noto Sans [Devanagari](assets/fonts/devanagari-LICENSE), [Gujarati](assets/fonts/gujarati-LICENSE) and [Tamil](assets/fonts/tamil-LICENSE) fonts retain their SIL Open Font Licenses.
