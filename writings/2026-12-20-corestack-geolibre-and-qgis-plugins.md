---
title: Open GIS Plugins: CoRE Stack Explorer for GeoLibre & QGIS + India Post DIGIPIN
date: 2026-12-20
kind: lab
status: evergreen
slug: corestack-geolibre-and-qgis-plugins
summary: A Practitioner Workflow Automation methodology turning multi-step GIS, hydrology, and rural reporting tasks expected of non-technical practitioners into guided zero-setup workbenches — published for QGIS (v0.4.2 on plugins.qgis.org) and GeoLibre (v0.5.0 & DIGIPIN in the Official Registry) alongside 10 GeoLibre ecosystem PRs.
tags: [CoRE Stack, GeoLibre, QGIS, DIGIPIN, Workflow Automation, Open-Source GIS]
author_or_source: Amit Kumar · Open-Source GIS Plugins
external_url: https://plugins.qgis.org/plugins/corestack_qgis/
external_label: Official QGIS Plugin Portal
promote_to: [home]
---

### Why This Matters: A Reusable Practitioner Workflow Automation Methodology

Public rural earth-observation and watershed datasets only become practical when non-technical field practitioners, CSOs, researchers, and Gram Sabha facilitators can run regular analytical workloads themselves — without hunting down scattered files, parsing raw JSON fields, writing custom scripts, or applying manual GIS cartography. Building these three plugins unlocked a repeatable **Practitioner Workflow Automation Methodology** that I will apply across future work: translating multi-step domain tasks into zero-setup, guided, plain-language workbenches embedded directly inside open tools (**GeoLibre** in the browser and **QGIS 3.28+/4.x** on the desktop), backed by **10 pull requests across the GeoLibre ecosystem** (`7` core PRs in `opengeos/GeoLibre` `#2611, #2713, #2714, #4213, #4214, #4217, #4218` + `3` official `opengeos/geolibre-plugins` registry PRs `#162, #163, #164`). The GeoLibre plugins are also pre-wired by default inside this site's [GeoLibre GIS Workspace](./index.html#geolibre).

<div class="nb-plugin-video-grid">
<figure class="nb-plugin-video-card">
<video src="./assets/plugins/geolibre_3d_deltag_extrusion.mp4" poster="./assets/plugins/geolibre_3d_deltag_poster.webp" muted loop playsinline controls preload="metadata"></video>
<figcaption><strong>GeoLibre Plugin (v0.5.0):</strong> Fortnightly 3D extruded groundwater storage balance (<code>DeltaG</code>) across micro-watersheds directly in the browser.</figcaption>
</figure>
<figure class="nb-plugin-video-card">
<video src="./assets/plugins/qgis_rivers_canals_flow.mp4" muted loop playsinline controls preload="metadata"></video>
<figcaption><strong>QGIS Plugin (v0.4.2):</strong> Native C++ animated downhill river, canal, and Strahler stream flow over CLART groundwater recharge layers in QGIS.</figcaption>
</figure>
</div>

### 1. CoRE Stack Explorer for GeoLibre (`v0.5.0`, `AGPL-3.0-or-later`)

- **Coverage & Discovery:** Direct zero-API-key STAC client for **643 Indian blocks across 25 states plus 23 Pan-India collections**, featuring 9-script Indic phonetic fuzzy search and Plus Code / DIGIPIN / `CS-*` site handles.
- **Watershed & NRM Workbench:** Six Guided NRM Methodology Bundles, 3D extruded water-balance (`DeltaG`, `RunOff`) skylines, 60 FPS GPU water currents, DEM D8 raindrop tracer with a hover-synced elevation profile, 1,311-pond seasonal playback, 2017 vs 2024 land-use split-swipe, printable A4 Gram Sabha DPR HTML exports, and 8 GeoLibre AI Assistant tools.
- **Try or Install:** Pre-wired by default in this site's [GeoLibre Workspace](./index.html#gis-plugins-lab) · [Official GeoLibre Registry](https://plugins.geolibre.app/catalog/geolibre-corestack/) · [GitHub Repository & 3D Visual Demos](https://github.com/amitportal/geolibre-plugin-corestack) · [Download v0.5.0 ZIP](./plugins/geolibre-corestack/geolibre-corestack-0.5.0.zip).

### 2. CoRE Stack Explorer for QGIS (`v0.4.2`, `AGPL-3.0-or-later`)

- **Native Desktop GIS:** Zero-dependency PyQGIS plugin supporting **QGIS 3.28+ (Qt5) and QGIS 4.x (Qt6)**, auto-discovering **720+ blocks across 25+ states** with 6 Guided NRM Bundles and pre-flight cache manifests.
- **Hydrology & Automation:** Dedicated CoRE Stack Inspector map tool, native C++ downhill river/canal/stream flow, click-any-MWS inflow/outflow gates, Regional D8 DEM runoff tracing, Temporal Controller water-balance and 8–9 year crop animations, **10 native QGIS Processing Toolbox algorithms**, and A4 Print Layout PDF + standalone HTML DPR exports.
- **Install:** Search **CoRE Stack Explorer** inside QGIS Plugin Manager or visit the [Official QGIS Plugins Portal](https://plugins.qgis.org/plugins/corestack_qgis/) · [GitHub Repository & 18 HD Visual Demos](https://github.com/amitportal/qgis-plugin-corestack).

<div class="nb-plugin-video-grid">
<figure class="nb-plugin-video-card">
<video src="./assets/plugins/qgis_mws_inflow_outflow.mp4" muted loop playsinline controls preload="metadata"></video>
<figcaption><strong>QGIS MWS Gates:</strong> Click any micro-watershed to inspect upstream inflow and downstream outflow points.</figcaption>
</figure>
<figure class="nb-plugin-video-card">
<video src="./assets/plugins/qgis_cropping_9yr.mp4" muted loop playsinline controls preload="metadata"></video>
<figcaption><strong>9-Year Cropping Dynamics (2017–2025):</strong> Temporal playback of agricultural cropping intensity across rural blocks.</figcaption>
</figure>
</div>

### 3. DIGIPIN Grid & Search for GeoLibre (`v0.1.1`, `MIT`)

- **India Post 4×4 Grid:** Hierarchical DIGIPIN grid overlay (Levels 1–10 down to ~3.8 m), instant offline DIGIPIN and coordinate lookup, click-to-inspect cell cards, GeoJSON/CSV export, and `?digipin=` deep links.
- **Try or Install:** Pre-wired alongside CoRE Stack Explorer inside [GeoLibre](./index.html#gis-plugins-lab) · [Official GeoLibre Registry](https://plugins.geolibre.app/catalog/geolibre-digipin/) · [GitHub Repository & Demos](https://github.com/amitportal/geolibre-plugin-digipin).
