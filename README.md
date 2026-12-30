# amitportal.github.io

Public web portfolio for **Amit Kumar**, hosted at [https://amitportal.github.io/](https://amitportal.github.io/).

## Overview

This site brings together Amit Kumar's open-source engineering systems, scientific research, public datasets, open models, essays, and institutional work. A standalone [Profile](profile.html) page presents his personal trajectory, guiding convictions, capability pillars, work experience, and publications. A living [Notebook](notebook.html) hosts regular writings, book recommendations, research commentary, and editable browser-native Marimo WebAssembly Python labs. Two December 2026 EarthArXiv preprints (`GeoPlugin & NISAR-TESSERA`) pair a byte-range NISAR SDK with a live [bilingual EN/HI explorer](https://amitportal.github.io/geoplugin-explorer). An ongoing methodology note also documents the collaborative [Kiul River Living Book & Platform](https://amitportal.github.io/notebook.html#entry-kiul-river-living-book-and-commons-platform) built with Akhra. The main page publishes the full Preamble of *Expanded Human Rights* (book in development) with seven live animations. It also includes twelve policy essays, a 644-book reading list, and 67 open university courses. Side notes and Right to Information forensics sit on a separate [Musings](musings.html) page.

It features five interactive visual labs built on verified public data:

1. [**India Open Delimitation**](https://amitportal.github.io/#lab-delimitation) follows two fictional villages to a shared market in a Three.js valley. Try closing the bridge, moving a boundary and balancing two seats. Explore the Himachal Pradesh research map and compare proposals for all 36 states and union territories. Public report examples run locally with a keyword check.
   The second tab, [How we draw boundaries](https://amitportal.github.io/#lab-boundaries), restores the 8-chapter India-scale boundary builder across all 36 states and union territories.
2. [**Discourse Audit**](https://amitportal.github.io/#lab-discourse) compares parliamentary questions and Assembly debates. Explore the 543-seat and 824-seat scenarios and test the compact English text model locally.
3. [**Form20Former v2**](https://amitportal.github.io/#lab-form20) shows the Abdasa source row and a sideways Daskroi scan. Editing sample cells tests arithmetic and missing values. A paired browser-native Marimo WASM digitisation applet runs the trained Nano and VisualCellNetV2 weights directly in WebAssembly.
4. [**india-erolls-unroll**](https://amitportal.github.io/#lab-unroll) uses illustrated electoral roll covers in Gujarati, Hindi and English. Move the divider, stretch a section and check the voter count.
5. [**CoRE Stack Village Atlas**](https://amitportal.github.io/#lab-corestack) follows water through the valley. It pairs with five live Marimo WASM notebooks covering STAC discovery, micro-watersheds, waterbodies, village indicators, and QML styling.

Each Living Rights animation includes an interactive example and individual playback control. The Musings estimator compares independent processing with one shared pass per revision. A separate GeoLibre GIS workspace preloads quietly with `CoRE Stack Explorer v0.5.0` and `DIGIPIN v0.1.1` pre-wired by default. An animated showcase below the labs also highlights the official QGIS plugin (`corestack_qgis v0.4.2`).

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

## Living Notebook & Marimo WASM

The [Notebook](notebook.html) compiles rich multi-format entries from `writings/` into `data/writings_feed.json` and an RSS feed at `feed.xml`.
Entries support full HTML, inline web plots, book recommendations, research notes, and editable browser Python notebooks built with Marimo WebAssembly (`notebooks/` to `wasm/`).
The WASM suite includes the live `Form20Former v2` digitisation applet (`wasm/form20former_applet.html`) and four civic-policy labs.
It also hosts five CoRE Stack geospatial notebooks (`wasm/corestack_01_introduction.html` through `wasm/corestack_05_use_stac.html`).

```bash
uv run --no-project --with marimo python scripts/build_writings.py --export-wasm
```

## Repository Structure

```text
.
├── index.html                        # Main static portfolio page
├── notebook.html                     # Living writings, reading, research & Marimo WASM hub
├── profile.html                      # Standalone personal and institutional profile page
├── musings.html                      # Separate Musings and public-data forensics page
├── feed.xml                          # Generated RSS 2.0 feed for Notebook entries
├── .nojekyll                         # Serves static files directly on GitHub Pages
├── favicon.ico                       # Multi-size circular portrait favicon
├── assets/                           # Portrait, favicons, Form20Former plates, and GIS plugin animations
├── plugins/                          # Self-hosted GeoLibre plugin bundles (geolibre-corestack v0.5.0 & digipin)
├── css/styles.css                    # Dual-theme dark and light styles
├── data/
│   ├── commons_archive.json          # Twelve policy essays, 644 books, and 67 courses
│   ├── portfolio_benchmarks.json     # Compact verified public benchmark dataset
│   └── writings_feed.json            # Compiled living Notebook stream & promoted items
├── writings/                         # Source Markdown/HTML entries for notebook.html
├── notebooks/                        # Editable Python Marimo source notebooks
├── wasm/                             # Compiled standalone Marimo WASM HTML workspaces
├── js/
│   ├── app.js                        # Main portfolio navigation, lightbox, catalog, and search
│   ├── fuzzy-search.js               # Bilingual Indic-script and typo-tolerant fuzzy search engine
│   ├── geolibre-runner.js            # Separate lazy-preloaded GeoLibre browser GIS companion
│   ├── inline-plots.js               # Interactive native canvas plots embedded in essays
│   ├── library.js                    # Essays reader, 644-book list, and 67 open courses
│   ├── marimo-runner.js              # On-demand editable Marimo WASM modal launcher
│   ├── musings.js                    # Musings page controls and Public Info Tax estimator
│   ├── notebook.js                   # Living Notebook filters, search, and reader UI
│   ├── profile.js                    # Profile page controls and domain-lens filter
│   ├── catalog-data.js               # Public works, epistemology, and career timeline
│   ├── living-rights-animations.js   # Seven Canvas animations for Expanded Human Rights
│   ├── stage-engine.js               # Shared animation timeline and playback controls
│   └── theatres/                     # Five interactive project lab modules
└── scripts/
    ├── build_commons_archive.py      # Recompile books, courses, and treatises archive
    ├── build_image_assets.py         # Builds optimized web portrait and forensic WebP plates
    ├── build_portfolio_data.py       # Compiles public JSON benchmarks (Python 3.12 stdlib)
    ├── build_writings.py             # Compiles writings/ & exports notebooks/ to wasm/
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

The valley uses Three.js r160, loaded locally on demand under its [MIT license](assets/vendor/THREE-LICENSE).
Devices without WebGL use a top-down render of the same scene with animated routes.
The bundled Noto Sans [Devanagari](assets/fonts/devanagari-LICENSE), [Gujarati](assets/fonts/gujarati-LICENSE) and [Tamil](assets/fonts/tamil-LICENSE) fonts retain their SIL Open Font Licenses.
