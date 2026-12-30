---
title: "GeoPlugin & NISAR-TESSERA: Two EarthArXiv Preprints on Frugal Satellite AI"
date: 2026-12-30
kind: research
status: evergreen
slug: geoplugin-and-nisar-tessera-preprints
summary: "Two December 2026 EarthArXiv preprints (10.31223/X5FV7Q & 10.31223/X51N89), a byte-range NISAR Python SDK, a Zenodo archive, and a bilingual English/Hindi explorer showing how 12 plain radar formulas beat a 752,545-parameter neural network on soil moisture while reporting all 25 unconfirmed tests openly."
tags: [EarthArXiv, NISAR, TESSERA, GeoPlugin, Frugal AI, Remote Sensing, Open Science]
author_or_source: "Amit Kumar · EarthArXiv Preprints & Bilingual Explorer"
external_url: https://amitportal.github.io/geoplugin-explorer
external_label: Bilingual EN/HI Explorer
promote_to: [home]
---

### Why This Matters: Unlocking Public Satellites Without Supercomputers

Public satellite archives are paid for by citizens, yet smallholder farmers, Farmer Producer Organisations (FPOs), district water offices, forestry teams, and small colleges are routinely locked out of geospatial AI by `30–50 GB` archives, cloud GPU bills, and monsoon cloud blindness. Across two December 2026 EarthArXiv preprints (`AGPL-3.0-or-later`), a standalone Python SDK, a credential-free Zenodo verification archive, and a phone-friendly English and Hindi browser explorer, this work tests how far frugal, verifiable satellite engineering can go on an ordinary laptop.

<div class="nb-plugin-video-grid">
<figure class="nb-plugin-video-card">
<img src="./assets/geoplugin/geoplugin_tile_boundary_stack.webp" alt="GeoPlugin tile-boundary physical layer stack over frozen 10 m TESSERA embeddings" loading="lazy" style="width:100%;height:auto;border-radius:10px;">
<figcaption><strong>GeoPlugin Open Standard (<code>.geoplugin.json</code>):</strong> Plug compact, account-free physical layers onto frozen <code>10 m</code> TESSERA v2.0 tiles without retraining a foundation model.</figcaption>
</figure>
<figure class="nb-plugin-video-card">
<img src="./assets/geoplugin/geoplugin_what_worked_and_nulls.webp" alt="Summary of Holm-confirmed multi-sensor wins and openly reported unconfirmed tests across 120 sites" loading="lazy" style="width:100%;height:auto;border-radius:10px;">
<figcaption><strong>Empirical Honesty Across 120 Sites:</strong> <code>10/26</code> Holm-confirmed wins with <code>0</code> losses alongside all <code>25</code> unconfirmed tests reported openly so rural teams are never misled.</figcaption>
</figure>
</div>

### 1. GeoPlugin Tile-Boundary Standard & 120-Site Benchmark (`EarthArXiv 10.31223/X5FV7Q`)

- **Zero-Retraining Modularity:** Built an open tile-boundary plugin standard (`.geoplugin.json`) that attaches compact physical layers (`6.20 MiB` median per `11 km` block; `3.7–13.1 KB` offline `.safetensors` readouts running in `<1 ms` on a budget laptop or phone) directly onto frozen `10 m` `TESSERA v2.0` representations.
- **Locked 120-Site Multi-Sensor Audit:** Tested across **120 sites** (`108` Indian landscapes across `21` states + `12` USCRN `5 cm` soil stations; `36` locked tests with `0.0`-diff deterministic CPU replay). Delivered **10/26 Holm-confirmed multi-sensor wins with 0 losses** (`p_holm <= 0.01`) while publishing every one of the **25 unconfirmed tests openly**: monsoon land cover (`45/48` sites), GEDI canopy height (`15/15`), `5 cm` soil moisture (`0.1249 → 0.0893 m³/m³`, `11/12`), `28.5 MB` laptop `2B-S` accuracy (`44/48`), and coarse-weather shortcut repair across a `756,000`-pixel site-ICC audit (`13/16`).
- **Read & Inspect:** [EarthArXiv Preprint (120-Site Study)](https://doi.org/10.31223/X5FV7Q) · [GeoPlugin GitHub Repository](https://github.com/amitportal/geoplugin).

### 2. Frugal NISAR L-Band SDK & Proof Against Neural Overhead (`EarthArXiv 10.31223/X51N89`)

- **Byte-Range Streaming Instead of 50 GB Downloads:** Built [`nisar-tessera-sdk` (`v0.4.0`)](https://github.com/amitportal/nisar-tessera-sdk) to stream 2026 NASA–ISRO NISAR L-band (`24.2 cm`) cloud-penetrating radar slices via byte-range HTTP (`46.56 MiB` live single-granule check instead of downloading `30–50 GB` raw archives).
- **12 Plain Radar Formulas Beat a 752,545-Parameter Neural Network:** Proved on `5 cm` soil moisture that 12 interpretable radar formulas outperform a `752,545`-parameter neural network (`0.1061` vs. `0.1319 m³/m³` RMSE across `11/12` stations, `p_holm = 0.00391`)—saving public agencies from wasteful neural training.
- **Credential-Free Replay Archive:** All `48` benchmark sites are archived permanently on [Zenodo (`10.5281/zenodo.25704963`)](https://doi.org/10.5281/zenodo.25704963) alongside the [EarthArXiv ATBD Preprint](https://doi.org/10.31223/X51N89).

### 3. Bilingual EN/HI Citizen Explorer & Open Letter to NASA and ISRO

- **Try It in Your Browser:** Explore the phone-friendly English and Hindi citizen platform at [amitportal.github.io/geoplugin-explorer](https://amitportal.github.io/geoplugin-explorer) — featuring a 60-second overview, plain-language glossary, 6-step WebAssembly Marimo tutorial, local browser region testing, 13 free visuals, rural and media guides, and a signable **Open Letter** urging NASA (ASF DAAC) and ISRO (NRSC Bhoonidhi) to publish ready-to-use `15–20 MB` seasonal `10 m` NISAR Cloud Optimized GeoTIFFs so public space data genuinely reaches Indian villages.
