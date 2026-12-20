---
title: Open GIS Plugins: CoRE Stack Explorer for GeoLibre & QGIS + India Post DIGIPIN
date: 2026-12-20
kind: lab
status: evergreen
slug: corestack-geolibre-and-qgis-plugins
summary: Three open-source GIS plugins bringing CoRE Stack's public watershed, waterbody, land-use, and village data plus India Post DIGIPIN grids directly into browser GIS (GeoLibre v0.5.0, pre-wired here) and desktop GIS (QGIS 3.28+/4.x v0.4.2 on plugins.qgis.org).
tags: [CoRE Stack, GeoLibre, QGIS, DIGIPIN, Hydrology, Open-Source GIS]
author_or_source: Amit Kumar · Open-Source GIS Plugins
external_url: https://plugins.qgis.org/plugins/corestack_qgis
external_label: Official QGIS Plugin Portal
promote_to: [home]
---

Public rural earth-observation and watershed datasets only become practical when field practitioners, researchers, and district planners can open them directly inside the mapping tools they already use — without API keys, custom scripts, or cloud subscriptions. I built and published three open-source GIS plugins covering both **browser GIS (GeoLibre)** and **desktop GIS (QGIS 3.28+ and QGIS 4.x)**, with the GeoLibre plugins pre-wired by default inside this site's [GeoLibre GIS Workspace](./index.html#geolibre).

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
- **Try or Install:** Pre-wired by default in this site's [GeoLibre Workspace](./index.html#gis-plugins-lab) · [Official GeoLibre Marketplace](https://plugins.geolibre.app/catalog/geolibre-corestack/) · [GitHub Repository](https://github.com/amitportal/geolibre-plugin-corestack) · [Download v0.5.0 ZIP](./plugins/geolibre-corestack/geolibre-corestack-0.5.0.zip).

### 2. CoRE Stack Explorer for QGIS (`v0.4.2`, `AGPL-3.0-or-later`)

- **Native Desktop GIS:** Zero-dependency PyQGIS plugin supporting **QGIS 3.28+ (Qt5) and QGIS 4.x (Qt6)**, auto-discovering **720+ blocks across 25+ states** with 6 Guided NRM Bundles and pre-flight cache manifests.
- **Hydrology & Automation:** Dedicated CoRE Stack Inspector map tool, native C++ downhill river/canal/stream flow, click-any-MWS inflow/outflow gates, Regional D8 DEM runoff tracing, Temporal Controller water-balance and 8–9 year crop animations, **10 native QGIS Processing Toolbox algorithms**, and A4 Print Layout PDF + standalone HTML DPR exports.
- **Install:** Search **CoRE Stack Explorer** inside QGIS Plugin Manager or visit the [Official QGIS Plugins Portal](https://plugins.qgis.org/plugins/corestack_qgis) · [GitHub Repository](https://github.com/amitportal/qgis-plugin-corestack).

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
- **Try or Install:** Pre-wired alongside CoRE Stack Explorer inside [GeoLibre](./index.html#gis-plugins-lab) · [GitHub Repository](https://github.com/amitportal/geolibre-plugin-digipin) · [Official Marketplace Manifest](https://plugins.geolibre.app/plugins/geolibre-digipin/plugin.json).
