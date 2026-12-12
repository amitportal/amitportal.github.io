# amitportal.github.io

Public web portfolio for **Amit Kumar**, hosted at [https://amitportal.github.io/](https://amitportal.github.io/).

## Overview

This site brings together Amit Kumar's open-source engineering systems, scientific research, public datasets, open models, essays, and institutional work. It publishes the full Preamble of *Expanded Human Rights* (book in development) with seven live animations. Side notes and Right to Information forensics sit on a separate [Musings](musings.html) page.

It features five interactive visual labs built on verified public data:

1. **India Open Delimitation:** Starts from what makes an ideal constituency—open cryptographic trust, Coase–Hidalgo civic link costs, and human carrying capacity. Walks through 8 animated acts over real Himachal Pradesh and 36-state data with a live 13-language firewall and 4-gate physical isolation inspector.
2. **India Delimitation Discourse Audit:** Audits 3.28M parliamentary and 8-language press records, exposing the 65x Cross-Silo Collapse. Includes the 1971–2051 malapportionment ledger and a live in-browser linear CIIS classifier.
3. **india-boothresults (Form20Former v2):** Shows Returning Officer `=SUM()` forensics and 7.03 MB pure-NumPy 2D Axial Attention. Includes a live Split-Conformal fault-injection table.
4. **india-erolls-unroll:** Demonstrates elastic 10/11-rule layout locking, zero-OCR visual anchors, and 9-script ONNX CPU readers. Includes live deformation stress controls across 48,211 Gujarat covers.
5. **CoRE Stack (Pan-India Village Mapping & Analysis):** Connects Pan-India village boundaries (`630,898` polygons) with public facilities proximity across 11 categorical needs (`4.21M` points). Combines Mission Antyodaya cluster analysis (~250 categories squashed into 21 indicators across `631,249` villages) with 20th Livestock Census village mapping (`513,599` villages). Links directly to `core-stack-backend` and `landscape-explorer` (`/explore_data` GeoLibre).

## Repository Structure

```text
.
├── index.html                        # Main static portfolio page
├── musings.html                      # Separate Musings and public-data forensics page
├── .nojekyll                         # Serves static files directly on GitHub Pages
├── favicon.ico                       # Multi-size circular portrait favicon
├── assets/                           # Portrait, favicons, and Form20Former scan plates
├── css/styles.css                    # Dual-theme dark and light styles
├── data/portfolio_benchmarks.json    # Compact verified public benchmark dataset
├── js/
│   ├── app.js                        # Main portfolio navigation, lightbox, catalog, and search
│   ├── musings.js                    # Musings page controls and Public Info Tax estimator
│   ├── catalog-data.js               # Public works, epistemology, and career timeline
│   ├── living-rights-animations.js   # Seven Canvas animations for Expanded Human Rights
│   ├── stage-engine.js               # Retina 60fps Canvas animation and timeline engine
│   └── theatres/                     # Five interactive project lab modules
└── scripts/
    ├── build_image_assets.py         # Builds optimized web portrait and forensic WebP plates
    ├── build_portfolio_data.py       # Compiles public JSON benchmarks (Python 3.12 stdlib)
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

## License

This website code is released into the public domain under [LICENSE](LICENSE). Linked open-source projects, models, and datasets retain their respective open licenses (`AGPL-3.0`, `CC-BY-4.0`, `Apache-2.0`).
