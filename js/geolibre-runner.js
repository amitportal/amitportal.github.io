/**
 * Separate, lazy-preloaded GeoLibre GIS companion workspace.
 *
 * Design goals:
 * - Never replaces existing portfolio sections, labs, or Marimo apps.
 * - Preloads quietly in the background after initial page load & idle time so
 *   GeoLibre is already warm if and when a visitor opens it.
 * - Keeps the iframe mounted off-screen (visibility: hidden + inert) when closed
 *   so WebGL boots cleanly in the background and preserves user work across toggles.
 * - Respects Save-Data / 2G connections and WebGL-disabled environments by skipping
 *   automatic background preloading while still supporting explicit on-click launch.
 */

import { fuzzyScore } from "./fuzzy-search.js";

const GEOLIBRE_ORIGIN = "https://web.geolibre.app";
const INDIA_VIEW = Object.freeze({ center: [79.0, 22.5], zoom: 4.2, bearing: 0, pitch: 0 });
const INDIA_BBOX = Object.freeze([68.18, 6.76, 97.41, 37.06]);
const CORESTACK_STAC_BASE =
  "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/";
const CORESTACK_STAC_API = "https://api.stac.core-stack.org/collections?limit=1000";
const DEFAULT_PLUGIN_MANIFEST_URLS = Object.freeze([
  "https://amitportal.github.io/plugins/geolibre-corestack/plugin.json",
  "https://plugins.geolibre.app/plugins/geolibre-digipin/plugin.json",
]);

function buildDefaultPluginsConfig(activePluginIds = ["geolibre-corestack"]) {
  return {
    manifestUrls: [...DEFAULT_PLUGIN_MANIFEST_URLS],
    activePluginIds: [...activePluginIds],
    mapControlPositions: {},
    settings: {},
  };
}

const STATE_CACHE = new Map();
const CORESTACK_BLOCK_CACHE = new Map();
let outlineCache = null;
let coreStackCatalogCache = null;
let coreStackCatalogPromise = null;

const CORESTACK_FALLBACK_BLOCKS = [
  { state: "bihar", district: "jamui", tehsil: "jamui" },
  { state: "bihar", district: "banka", tehsil: "banka" },
  { state: "bihar", district: "nalanda", tehsil: "hilsa" },
  { state: "jharkhand", district: "dumka", tehsil: "masalia" },
  { state: "uttar_pradesh", district: "lucknow", tehsil: "lucknow" },
];

function titleCaseSlug(slug) {
  return String(slug ?? "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

async function ensureIndiaOutline() {
  if (!outlineCache) {
    const res = await fetch("./data/india_outline.json");
    if (!res.ok) throw new Error(`Could not read india_outline.json (${res.status})`);
    outlineCache = await res.json();
  }
  return outlineCache;
}

async function ensureCoreStackCatalog() {
  if (coreStackCatalogCache) return coreStackCatalogCache;
  if (!coreStackCatalogPromise) {
    coreStackCatalogPromise = fetch(CORESTACK_STAC_API)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const seen = new Set();
        const list = [];
        for (const col of json?.collections || []) {
          const m = String(col.description || "").match(/for\s+(.+?)\s+block\s+data\s+in\s+(.+?),\s+(.+)$/i);
          if (!m) continue;
          const tehsil = m[1].trim().toLowerCase().replace(/\s+/g, "_");
          const district = m[2].trim().toLowerCase().replace(/\s+/g, "_");
          const state = m[3].trim().toLowerCase().replace(/\s+/g, "_");
          const key = `${state}/${district}/${tehsil}`;
          if (seen.has(key)) continue;
          seen.add(key);
          list.push({ state, district, tehsil });
        }
        coreStackCatalogCache = list.length ? list : [...CORESTACK_FALLBACK_BLOCKS];
        return coreStackCatalogCache;
      })
      .catch(() => {
        coreStackCatalogCache = [...CORESTACK_FALLBACK_BLOCKS];
        return coreStackCatalogCache;
      });
  }
  return coreStackCatalogPromise;
}

function isSaveDataOrSlowNetwork() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return false;
  if (conn.saveData === true) return true;
  return conn.effectiveType === "slow-2g" || conn.effectiveType === "2g";
}

function hasWebGLSupport() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const lose = gl.getExtension && gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return true;
  } catch (_err) {
    return false;
  }
}

function getCurrentTheme() {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function getBasemapStyleUrl() {
  return getCurrentTheme() === "light"
    ? "https://tiles.openfreemap.org/styles/positron"
    : "https://tiles.openfreemap.org/styles/dark";
}

function buildViewerUrl() {
  const url = new URL("/", GEOLIBRE_ORIGIN);
  url.searchParams.set("embed", "1");
  url.searchParams.set("welcome", "0");
  url.searchParams.set("theme", getCurrentTheme());
  return url.toString();
}

function closeRing(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return null;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (!Array.isArray(first) || !Array.isArray(last)) return null;
  if (first[0] === last[0] && first[1] === last[1]) return ring;
  return [...ring, first];
}

function ringsToGeometry(rings) {
  const closed = (Array.isArray(rings) ? rings : []).map(closeRing).filter(Boolean);
  if (!closed.length) return null;
  if (closed.length === 1) {
    return { type: "Polygon", coordinates: [closed[0]] };
  }
  return { type: "MultiPolygon", coordinates: closed.map((r) => [r]) };
}

function computeBboxFromFeatures(features) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const visit = (coords) => {
    if (!Array.isArray(coords) || !coords.length) return;
    if (typeof coords[0] === "number" && typeof coords[1] === "number") {
      if (coords[0] < minX) minX = coords[0];
      if (coords[0] > maxX) maxX = coords[0];
      if (coords[1] < minY) minY = coords[1];
      if (coords[1] > maxY) maxY = coords[1];
      return;
    }
    for (const c of coords) visit(c);
  };
  for (const f of features || []) {
    if (f?.geometry?.coordinates) visit(f.geometry.coordinates);
  }
  return Number.isFinite(minX) && minX < maxX && minY < maxY ? [minX, minY, maxX, maxY] : null;
}

function resolveActiveDelimitationSlug() {
  const sel = document.querySelector("#bound-state-select");
  if (sel && sel.value) return sel.value;
  try {
    const saved = sessionStorage.getItem("delim-active-state");
    if (saved) return saved;
  } catch (_err) {}
  return "himachal";
}

function buildBlankIndiaProject(
  activePlugins = ["geolibre-corestack"],
  name = "GeoLibre Open GIS Workspace — India (CoRE Stack v0.5.0 + DIGIPIN)",
  preset = "blank",
) {
  return {
    version: "0.1.0",
    name,
    mapView: { ...INDIA_VIEW },
    basemapStyleUrl: getBasemapStyleUrl(),
    basemapVisible: true,
    basemapOpacity: 1,
    layers: [],
    styles: {},
    plugins: buildDefaultPluginsConfig(activePlugins),
    metadata: { source: "amitportal.github.io", preset },
  };
}

async function buildIndia36Project() {
  const outline = await ensureIndiaOutline();
  const features = [];
  for (const st of outline.states || []) {
    const geometry = ringsToGeometry(st.rings);
    if (!geometry) continue;
    features.push({
      type: "Feature",
      geometry,
      properties: {
        state: st.name,
        slug: st.slug,
        pop_2011: st.pop_2011,
        pop_2026: st.pop_2026,
        proposed_ac_2011: st.proposed_ac_2011,
        proposed_pc_2011: st.proposed_pc_2011,
        approx_ac_2026: st.approx_ac_2026,
        approx_pc_2026: st.approx_pc_2026,
        mean_district_iou: st.mean_district_iou,
        max_ac_dev_pct: st.max_ac_dev_pct,
        districts: st.districts,
      },
    });
  }
  const bbox = Array.isArray(outlineCache.bbox) && outlineCache.bbox.length === 4 ? outlineCache.bbox : [...INDIA_BBOX];
  return {
    version: "0.1.0",
    name: "India Open Delimitation — All 36 States & UTs",
    mapView: { ...INDIA_VIEW, bbox },
    basemapStyleUrl: getBasemapStyleUrl(),
    basemapVisible: true,
    basemapOpacity: 1,
    layers: [
      {
        id: "amitportal-india-36-states",
        name: "India Open Delimitation (36 States & UTs)",
        type: "geojson",
        source: { type: "geojson" },
        visible: true,
        opacity: 1,
        style: {
          fillColor: "#38bdf8",
          fillOpacity: 0.28,
          strokeColor: "#7dd3fc",
          strokeWidth: 1.5,
        },
        geojson: { type: "FeatureCollection", features },
        metadata: { source: "amitportal.github.io/data/india_outline.json" },
      },
    ],
    styles: {},
    plugins: buildDefaultPluginsConfig(["geolibre-corestack"]),
    metadata: { source: "amitportal.github.io", preset: "india-36" },
  };
}

async function buildDelimitationStateProject(slugInput) {
  const slug = (slugInput || resolveActiveDelimitationSlug() || "himachal").replace(/[^a-z0-9-]/gi, "");
  let bundle = STATE_CACHE.get(slug);
  if (!bundle) {
    const res = await fetch(`./data/india-states/${slug}.json`);
    if (!res.ok) throw new Error(`Could not read state bundle for ${slug} (${res.status})`);
    bundle = await res.json();
    STATE_CACHE.set(slug, bundle);
  }

  const acFeatures = [];
  for (const ac of bundle.assembly || []) {
    const geometry = ringsToGeometry(ac.rings);
    if (!geometry) continue;
    acFeatures.push({
      type: "Feature",
      geometry,
      properties: {
        seat_id: ac.id,
        seat_name: ac.name,
        district: ac.district,
        parliament_id: ac.pc_id,
        population: ac.pop,
        deviation_pct: ac.dev_pct,
        category: ac.category,
        women_reserved_sample: Boolean(ac.women),
      },
    });
  }

  const pcFeatures = [];
  for (const pc of bundle.parliament || []) {
    const geometry = ringsToGeometry(pc.rings);
    if (!geometry) continue;
    pcFeatures.push({
      type: "Feature",
      geometry,
      properties: {
        parliament_id: pc.id,
        parliament_name: pc.name,
        assembly_seats: pc.ac_count,
        population: pc.pop,
        deviation_pct: pc.dev_pct,
        category: pc.category,
      },
    });
  }

  const riverFeatures = [];
  for (const segs of bundle.rivers || []) {
    if (!Array.isArray(segs) || !segs.length) continue;
    const validLines = segs.filter((ln) => Array.isArray(ln) && ln.length >= 2);
    if (!validLines.length) continue;
    riverFeatures.push({
      type: "Feature",
      geometry:
        validLines.length === 1
          ? { type: "LineString", coordinates: validLines[0] }
          : { type: "MultiLineString", coordinates: validLines },
      properties: { feature: "River", state: bundle.name },
    });
  }

  const bbox = Array.isArray(bundle.bbox) && bundle.bbox.length === 4 ? bundle.bbox : computeBboxFromFeatures(acFeatures);
  const center = bbox ? [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2] : INDIA_VIEW.center;
  const layers = [
    {
      id: `amitportal-${slug}-ac`,
      name: `${bundle.name} — Assembly Seats (${acFeatures.length})`,
      type: "geojson",
      source: { type: "geojson" },
      visible: true,
      opacity: 1,
      style: {
        fillColor: "#0ea5e9",
        fillOpacity: 0.34,
        strokeColor: "#bae6fd",
        strokeWidth: 1.3,
      },
      geojson: { type: "FeatureCollection", features: acFeatures },
      metadata: { source: `amitportal.github.io/data/india-states/${slug}.json` },
    },
    {
      id: `amitportal-${slug}-pc`,
      name: `${bundle.name} — Lok Sabha Boundaries (${pcFeatures.length})`,
      type: "geojson",
      source: { type: "geojson" },
      visible: true,
      opacity: 1,
      style: {
        fillColor: "#f4c430",
        fillOpacity: 0.04,
        strokeColor: "#f4c430",
        strokeWidth: 2.6,
      },
      geojson: { type: "FeatureCollection", features: pcFeatures },
      metadata: { source: `amitportal.github.io/data/india-states/${slug}.json` },
    },
  ];

  if (riverFeatures.length) {
    layers.push({
      id: `amitportal-${slug}-rivers`,
      name: `${bundle.name} — Major Rivers`,
      type: "geojson",
      source: { type: "geojson" },
      visible: true,
      opacity: 0.9,
      style: {
        strokeColor: "#22d3ee",
        strokeWidth: 1.8,
      },
      geojson: { type: "FeatureCollection", features: riverFeatures },
      metadata: { source: `amitportal.github.io/data/india-states/${slug}.json` },
    });
  }

  return {
    version: "0.1.0",
    name: `India Open Delimitation — ${bundle.name}`,
    mapView: { center, zoom: 7, bearing: 0, pitch: 0, ...(bbox ? { bbox } : {}) },
    basemapStyleUrl: getBasemapStyleUrl(),
    basemapVisible: true,
    basemapOpacity: 1,
    layers,
    styles: {},
    plugins: buildDefaultPluginsConfig(["geolibre-corestack"]),
    metadata: { source: "amitportal.github.io", preset: `delim-state:${slug}` },
  };
}

async function fetchCoreStackWfs(state, district, tehsil, suffix, maxFeatures = 250) {
  const itemName = `${state}_${district}_${tehsil}_${suffix}`;
  const itemUrl = `${CORESTACK_STAC_BASE}${state}/${district}/${tehsil}/${itemName}/${itemName}.json`;
  const metaRes = await fetch(itemUrl);
  if (!metaRes.ok) throw new Error(`STAC item lookup failed (${metaRes.status})`);
  const meta = await metaRes.json();
  const href = meta?.assets?.data?.href;
  if (!href) throw new Error("STAC item did not advertise a WFS data href");
  const sep = href.includes("?") ? "&" : "?";
  const wfsUrl = href.includes("maxFeatures=") ? href : `${href}${sep}maxFeatures=${maxFeatures}`;
  const dataRes = await fetch(wfsUrl);
  if (!dataRes.ok) throw new Error(`GeoServer WFS request failed (${dataRes.status})`);
  return dataRes.json();
}

async function buildCoreStackBlockProject(state = "bihar", district = "jamui", tehsil = "jamui") {
  const st = String(state || "bihar").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const dt = String(district || "jamui").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const th = String(tehsil || "jamui").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const cacheKey = `${st}/${dt}/${th}`;
  let cached = CORESTACK_BLOCK_CACHE.get(cacheKey);
  if (!cached) {
    const [mwsGj, drainageGj] = await Promise.all([
      fetchCoreStackWfs(st, dt, th, "terrain_vector", 250),
      fetchCoreStackWfs(st, dt, th, "drainage_lines_vector", 400).catch(() => ({
        type: "FeatureCollection",
        features: [],
      })),
    ]);
    cached = { mwsGj, drainageGj };
    CORESTACK_BLOCK_CACHE.set(cacheKey, cached);
  }

  const { mwsGj, drainageGj } = cached;
  const label = `${titleCaseSlug(th)}, ${titleCaseSlug(dt)}, ${titleCaseSlug(st)}`;
  const bbox = computeBboxFromFeatures(mwsGj.features) || computeBboxFromFeatures(drainageGj?.features) || [...INDIA_BBOX];
  const center = [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];
  const layers = [
    {
      id: `corestack-${st}-${dt}-${th}-mws`,
      name: `CoRE Stack — ${titleCaseSlug(th)} Micro-Watersheds`,
      type: "geojson",
      source: { type: "geojson" },
      visible: true,
      opacity: 1,
      style: {
        fillColor: "#10b981",
        fillOpacity: 0.28,
        strokeColor: "#6ee7b7",
        strokeWidth: 1.4,
      },
      geojson: mwsGj,
      metadata: { source: "CoRE Stack Public STAC/WFS (CC BY 4.0)" },
    },
  ];
  if (Array.isArray(drainageGj?.features) && drainageGj.features.length) {
    layers.push({
      id: `corestack-${st}-${dt}-${th}-drainage`,
      name: `CoRE Stack — ${titleCaseSlug(th)} Stream Drainage`,
      type: "geojson",
      source: { type: "geojson" },
      visible: true,
      opacity: 0.95,
      style: {
        strokeColor: "#38bdf8",
        strokeWidth: 1.8,
      },
      geojson: drainageGj,
      metadata: { source: "CoRE Stack Public STAC/WFS (CC BY 4.0)" },
    });
  }

  return {
    version: "0.1.0",
    name: `CoRE Stack Block — ${label}`,
    mapView: { center, zoom: 10.5, bearing: 0, pitch: 0, bbox },
    basemapStyleUrl: getBasemapStyleUrl(),
    basemapVisible: true,
    basemapOpacity: 1,
    layers,
    styles: {},
    plugins: buildDefaultPluginsConfig(["geolibre-corestack"]),
    metadata: { source: "CoRE Stack Public STAC/WFS", preset: `corestack:${cacheKey}` },
  };
}

export function initGeoLibreRunner() {
  const backdrop = document.getElementById("geolibre-modal-backdrop");
  const iframe = document.getElementById("geolibre-iframe");
  const closeBtn = document.getElementById("geolibre-modal-close");
  const resetBtn = document.getElementById("geolibre-reset-btn");
  const statusEl = document.getElementById("geolibre-status-text");
  const loadingEl = document.getElementById("geolibre-loading");
  const presetSelect = document.getElementById("geolibre-preset-select");
  const loadPresetBtn = document.getElementById("geolibre-load-preset");
  const placeSearchEl = document.getElementById("geolibre-place-search");
  const searchResultsEl = document.getElementById("geolibre-search-results");
  const navBtn = document.getElementById("geolibre-open-btn");
  if (!backdrop || !iframe || !closeBtn) {
    return { open: () => false, close: () => {}, preload: () => {}, getState: () => "unavailable" };
  }

  let state = "idle"; // "idle" | "warming" | "ready" | "fallback"
  let viewerVersion = "";
  let opener = null;
  let idleTimer = null;
  let idleHandle = null;
  let readyTimeout = null;
  let seq = 0;
  let cmdSeq = 0;
  let pendingPreset = null;
  let initialCentered = false;
  let iframeLoaded = false;

  const setInert = (closed) => {
    backdrop.setAttribute("aria-hidden", String(closed));
    if (closed) backdrop.setAttribute("inert", "");
    else backdrop.removeAttribute("inert");
  };

  const syncIndicators = (noteText = "") => {
    const dots = document.querySelectorAll("[data-geolibre-dot]");
    dots.forEach((dot) => {
      dot.dataset.state = state;
    });
    const labels = document.querySelectorAll("[data-geolibre-state-label]");
    labels.forEach((el) => {
      if (state === "ready") el.textContent = viewerVersion ? `Ready (v${viewerVersion})` : "Ready";
      else if (state === "warming") el.textContent = "Warming up in background…";
      else if (state === "fallback") el.textContent = "Open in workspace";
      else el.textContent = "Ready on demand";
    });
    if (navBtn) {
      if (state === "ready") {
        navBtn.title = `GeoLibre GIS is ready${viewerVersion ? ` (v${viewerVersion})` : ""} — click to open instantly`;
      } else if (state === "warming") {
        navBtn.title = "GeoLibre GIS is warming up quietly in the background — click to open";
      } else {
        navBtn.title = "Open GeoLibre GIS workspace (preloads quietly after page load)";
      }
    }
    if (statusEl) {
      if (noteText) {
        statusEl.textContent = noteText;
      } else if (state === "ready") {
        statusEl.textContent = `GeoLibre${viewerVersion ? ` v${viewerVersion}` : ""} ready with CoRE Stack Explorer v0.5.0 & DIGIPIN pre-wired (click Trust once inside GeoLibre on first visit to enable them, or drop in your own files).`;
      } else if (state === "warming") {
        statusEl.textContent = "Starting GeoLibre in your browser — your files stay local and private.";
      } else if (state === "fallback") {
        statusEl.textContent = "GeoLibre viewer loaded. If controls are still starting, wait a moment or open Full Screen.";
      } else {
        statusEl.textContent = "GeoLibre GIS workspace — runs locally in your browser with no account required.";
      }
    }
  };

  const showLoading = (msg) => {
    if (!loadingEl) return;
    loadingEl.textContent = msg;
    loadingEl.hidden = false;
  };

  const hideLoading = () => {
    if (loadingEl) loadingEl.hidden = true;
  };

  const postToViewer = (msg) => {
    try {
      iframe.contentWindow?.postMessage(msg, GEOLIBRE_ORIGIN);
      return true;
    } catch (_err) {
      return false;
    }
  };

  const sendCommand = (method, params) => {
    cmdSeq += 1;
    return postToViewer({
      type: "geolibre:command",
      requestId: `amitportal-${seq}-${method}-${cmdSeq}`,
      method,
      params,
    });
  };

  const cancelScheduledPreload = () => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (idleHandle && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleHandle);
      idleHandle = null;
    }
  };

  const bootIframe = (forceReload = false) => {
    cancelScheduledPreload();
    if (!forceReload && (state === "warming" || state === "ready")) return;
    clearTimeout(readyTimeout);
    state = "warming";
    viewerVersion = "";
    iframeLoaded = false;
    initialCentered = false;
    syncIndicators();
    showLoading("Loading GeoLibre GIS workspace in your browser…");
    const targetUrl = buildViewerUrl();
    iframe.src = forceReload ? `${targetUrl}&_r=${Date.now()}` : targetUrl;
    readyTimeout = setTimeout(() => {
      if (state === "warming") {
        state = "fallback";
        hideLoading();
        syncIndicators(
          iframeLoaded
            ? "GeoLibre is open. If the bridge is still settling, you can drop files straight onto the map or click Reset."
            : "GeoLibre is taking longer than usual to load. Check your connection, click Reset, or open Full Screen.",
        );
      }
    }, 35000);
  };

  const applyPreset = async (presetKey) => {
    if (!presetKey || presetKey === "workspace") return;
    if (state !== "ready") {
      pendingPreset = presetKey;
      if (state === "idle") bootIframe(false);
      syncIndicators("Waiting for GeoLibre to finish starting before loading the selected layer…");
      return;
    }
    pendingPreset = null;
    let project = null;
    try {
      syncIndicators("Preparing geospatial layers for GeoLibre…");
      if (presetKey === "plugins-suite") {
        project = buildBlankIndiaProject(
          ["geolibre-corestack", "geolibre-digipin"],
          "GeoLibre India — CoRE Stack Explorer v0.5.0 + DIGIPIN Grid",
          "plugins-suite",
        );
      } else if (presetKey === "plugins-digipin") {
        project = buildBlankIndiaProject(
          ["geolibre-digipin", "geolibre-corestack"],
          "GeoLibre India — DIGIPIN 4x4 Grid & CoRE Stack Explorer",
          "plugins-digipin",
        );
      } else if (presetKey === "blank") {
        project = buildBlankIndiaProject(["geolibre-corestack"]);
      } else if (presetKey === "india-36") {
        project = await buildIndia36Project();
      } else if (presetKey === "delim-state" || presetKey.startsWith("delim-state:")) {
        const slug = presetKey.includes(":") ? presetKey.split(":")[1] : resolveActiveDelimitationSlug();
        project = await buildDelimitationStateProject(slug);
      } else if (presetKey === "corestack-jamui") {
        project = await buildCoreStackBlockProject("bihar", "jamui", "jamui");
      } else if (presetKey.startsWith("corestack:")) {
        const parts = presetKey.slice("corestack:".length).split("/");
        if (parts.length === 3) {
          project = await buildCoreStackBlockProject(parts[0], parts[1], parts[2]);
        }
      }
      if (!project) return;
      seq += 1;
      postToViewer({ type: "geolibre:load-project", project, seq });
      if (project.mapView?.bbox?.length === 4) {
        setTimeout(() => sendCommand("fitBounds", { bounds: project.mapView.bbox }), 350);
      } else if (project.mapView?.center) {
        setTimeout(() => sendCommand("setView", project.mapView), 350);
      }
      syncIndicators(`Loaded "${project.name}" into GeoLibre. Add your own files, restyle, or export anytime.`);
    } catch (err) {
      syncIndicators(`Could not load starter layer (${err.message}). You can still drop any file onto GeoLibre directly.`);
    }
  };

  iframe.addEventListener("load", () => {
    iframeLoaded = true;
    // Give the postMessage bridge a brief window to fire geolibre:ready; if it does not,
    // still uncover the iframe shortly so users are never stuck behind an overlay.
    setTimeout(() => {
      if (state === "warming" && iframeLoaded) {
        hideLoading();
      }
    }, 2500);
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== GEOLIBRE_ORIGIN || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "geolibre:ready") {
      clearTimeout(readyTimeout);
      state = "ready";
      viewerVersion = data.version ? String(data.version) : "";
      hideLoading();
      syncIndicators();
      if (pendingPreset) {
        const queued = pendingPreset;
        pendingPreset = null;
        applyPreset(queued);
      } else if (!initialCentered) {
        initialCentered = true;
        const defaultProject = buildBlankIndiaProject(["geolibre-corestack"]);
        seq += 1;
        postToViewer({ type: "geolibre:load-project", project: defaultProject, seq });
        setTimeout(() => sendCommand("setView", { ...INDIA_VIEW }), 350);
      }
    }
  });

  const open = (preset = "workspace", triggerEl = null) => {
    if (triggerEl) opener = triggerEl;
    else if (!backdrop.classList.contains("open")) opener = document.activeElement;

    if (state === "idle") {
      bootIframe(false);
    }

    setInert(false);
    backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
    closeBtn.focus();

    if (preset && preset !== "workspace") {
      const normalized = preset.startsWith("delim-state:") ? "delim-state" : preset;
      if (presetSelect && [...presetSelect.options].some((o) => o.value === normalized)) {
        presetSelect.value = normalized;
      }
      applyPreset(preset);
    }
    return true;
  };

  const close = () => {
    if (!backdrop.classList.contains("open")) return;
    backdrop.classList.remove("open");
    setInert(true);
    const otherModalOpen = Boolean(
      document.querySelector(".concept-modal-backdrop.open, .marimo-backdrop.open, .lightbox-backdrop.open"),
    );
    if (!otherModalOpen) document.body.style.overflow = "";
    opener?.focus({ preventScroll: true });
  };

  if (loadPresetBtn && presetSelect) {
    loadPresetBtn.addEventListener("click", () => {
      applyPreset(presetSelect.value || "blank");
    });
  }

  // Bilingual typo-tolerant fuzzy search across all 36 Indian States/UTs + 600+ published CoRE Stack blocks
  let searchIndexReady = false;
  let searchStates = [];
  let searchBlocks = [];
  let searchDebounce = null;
  let currentHits = [];

  const ensureSearchIndex = async () => {
    if (searchIndexReady) return;
    const [outline, blocks] = await Promise.all([
      ensureIndiaOutline().catch(() => null),
      ensureCoreStackCatalog().catch(() => CORESTACK_FALLBACK_BLOCKS),
    ]);
    searchStates = (outline?.states || []).map((st) => ({
      kind: "state",
      preset: `delim-state:${st.slug}`,
      title: st.name,
      sub: `India Open Delimitation · ${st.proposed_ac_2011} AC / ${st.proposed_pc_2011} PC`,
      key: `${st.name} ${st.slug}`,
    }));
    searchBlocks = (blocks || []).map((b) => {
      const th = titleCaseSlug(b.tehsil);
      const dt = titleCaseSlug(b.district);
      const st = titleCaseSlug(b.state);
      return {
        kind: "block",
        preset: `corestack:${b.state}/${b.district}/${b.tehsil}`,
        title: `${th} (${dt}, ${st})`,
        sub: "CoRE Stack Block · Live Watersheds & Drainage",
        th,
        dt,
        st,
      };
    });
    searchIndexReady = true;
  };

  const hideSearchResults = () => {
    if (searchResultsEl) searchResultsEl.hidden = true;
  };

  const renderPlaceMatches = async () => {
    if (!placeSearchEl || !searchResultsEl) return;
    const q = placeSearchEl.value.trim();
    if (q.length < 2) {
      currentHits = [];
      hideSearchResults();
      return;
    }
    await ensureSearchIndex();
    const scored = [];
    for (const s of searchStates) {
      const sc = fuzzyScore(q, s.title);
      if (sc >= 0.48) scored.push({ sc, item: s });
    }
    for (const b of searchBlocks) {
      const sc = Math.max(
        fuzzyScore(q, b.th),
        fuzzyScore(q, b.dt) * 0.96,
        fuzzyScore(q, `${b.th} ${b.dt}`),
        fuzzyScore(q, b.st) * 0.82,
      );
      if (sc >= 0.48) scored.push({ sc, item: b });
    }
    scored.sort((a, b) => b.sc - a.sc || a.item.title.localeCompare(b.item.title));
    currentHits = scored.slice(0, 8);
    searchResultsEl.innerHTML = "";
    if (!currentHits.length) {
      const empty = document.createElement("div");
      empty.className = "geolibre-search-empty";
      empty.textContent = "No matching Indian state or published CoRE Stack block.";
      searchResultsEl.appendChild(empty);
      searchResultsEl.hidden = false;
      return;
    }
    currentHits.forEach(({ sc, item }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "geolibre-search-hit";
      btn.setAttribute("role", "option");
      const pct = Math.min(100, Math.round(sc * 100));
      const tag = item.kind === "state" ? "State" : "CoRE Stack";
      btn.innerHTML = `<span class="geolibre-hit-main"><strong>${item.title}</strong><small>${item.sub}</small></span><span class="geolibre-hit-meta">${tag} · ${pct}%</span>`;
      btn.addEventListener("click", () => {
        hideSearchResults();
        placeSearchEl.value = item.title;
        applyPreset(item.preset);
      });
      searchResultsEl.appendChild(btn);
    });
    searchResultsEl.hidden = false;
  };

  if (placeSearchEl && searchResultsEl) {
    placeSearchEl.addEventListener("focus", () => {
      ensureSearchIndex();
      if (placeSearchEl.value.trim().length >= 2) renderPlaceMatches();
    });
    placeSearchEl.addEventListener("input", () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(renderPlaceMatches, 110);
    });
    placeSearchEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && currentHits.length) {
        ev.preventDefault();
        const top = currentHits[0].item;
        hideSearchResults();
        placeSearchEl.value = top.title;
        applyPreset(top.preset);
      } else if (ev.key === "Escape" && !searchResultsEl.hidden) {
        ev.stopPropagation();
        hideSearchResults();
      }
    });
    backdrop.addEventListener("click", (ev) => {
      if (!ev.target.closest(".geolibre-search-wrap")) hideSearchResults();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      pendingPreset = null;
      bootIframe(true);
    });
  }

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && backdrop.classList.contains("open")) {
      ev.stopImmediatePropagation();
      close();
    }
  });

  document.addEventListener("click", (ev) => {
    const trigger = ev.target && ev.target.closest ? ev.target.closest("[data-open-geolibre]") : null;
    if (!trigger) return;
    ev.preventDefault();
    const preset = trigger.dataset.openGeolibre || "workspace";
    open(preset, trigger);
  });

  const checkHashOpen = () => {
    if (location.hash === "#geolibre") {
      open("workspace");
    }
  };
  window.addEventListener("hashchange", checkHashOpen);

  // Schedule quiet background preload only after initial page load + browser idle time.
  const scheduleLazyPreload = () => {
    if (state !== "idle") return;
    if (isSaveDataOrSlowNetwork() || !hasWebGLSupport()) return;
    const queueIdle = () => {
      if (state !== "idle") return;
      if (document.hidden) {
        const onVisible = () => {
          if (!document.hidden) {
            document.removeEventListener("visibilitychange", onVisible);
            scheduleLazyPreload();
          }
        };
        document.addEventListener("visibilitychange", onVisible);
        return;
      }
      idleTimer = setTimeout(() => {
        idleTimer = null;
        if (state !== "idle") return;
        if (typeof window.requestIdleCallback === "function") {
          idleHandle = window.requestIdleCallback(
            () => {
              idleHandle = null;
              if (state === "idle") bootIframe(false);
            },
            { timeout: 4500 },
          );
        } else {
          bootIframe(false);
        }
      }, 2200);
    };

    if (document.readyState === "complete") {
      queueIdle();
    } else {
      window.addEventListener("load", queueIdle, { once: true });
    }
  };

  setInert(true);
  syncIndicators();
  scheduleLazyPreload();
  checkHashOpen();

  return {
    open,
    close,
    preload: () => bootIframe(false),
    getState: () => state,
  };
}
