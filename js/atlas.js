// All measurements come from the source polygons, independent of the display geometry.
import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady, pickCachedGIS } from "./portfolio-3d.js";
import { box, dot, gold, ink, line, mint, text } from "./theatres/story.js";

const byId = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("en-IN");
const periods = Array.from({ length: 8 }, (_, i) => 2017 + i + "–" + (18 + i));
const hpPcPalette = ["#e19b57", "#43c7b4", "#6aaafa", "#bda2ef", "#db7a99", "#8fbf61", "#79cada"];

function computeGeoBbox(features) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const visit = (ring) => {
    for (const pt of ring) {
      if (pt[0] < minX) minX = pt[0];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[1] > maxY) maxY = pt[1];
    }
  };
  for (const f of features) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === "Polygon" && g.coordinates?.[0]) visit(g.coordinates[0]);
    else if (g.type === "MultiPolygon") g.coordinates.forEach((p) => p?.[0] && visit(p[0]));
  }
  return [minX, minY, maxX, maxY];
}
const metrics = [
  ["Precipitation", "Rainfall", 500, 1500, "Rain falling across this catchment."],
  ["RunOff", "Runoff", 0, 800, "Water flowing over the land, expressed as a depth across the catchment."],
  [
    "ET",
    "ET",
    0,
    1200,
    "Evapotranspiration includes water released by plants and water evaporating from the surface.",
  ],
];
const ramp = ["#fff5ab", "#91e3ce", "#3abbba", "#267abe", "#372778"];
const directory =
  "https://github.com/core-stack-org/core-stack-backend/blob/95c429d83d70a75f7021b2f930efead36ac65ca8/docs/challenges/core_stack_innovation_2025/";
const hpDir =
  "https://github.com/amitportal/india-open-delimitation/blob/df1630262a3c62b01cfc8f81904ac0d09c3e6238/web/data/himachal/";
const source = (href, label) =>
  '<a target="_blank" rel="noopener noreferrer" href="' + href + '">' + label + " ↗</a>";
function button(label, click) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  el.onclick = click;
  return el;
}
function mark(group, i) {
  Array.from(group.children).forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
}
function failure() {
  const state = byId("map-state");
  state.textContent = "The map couldn’t load. ";
  state.append(button("Try again", () => location.reload()));
}

export function initAtlas() {
  const here = byId("atlas");
  const load = () => import("../assets/vendor/leaflet/leaflet.js").then(() => build(window.L)).catch(failure);
  if (!("IntersectionObserver" in window) || ["#atlas", "#himachal"].includes(location.hash)) return load();
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        io.disconnect();
        load();
      }
    },
    { rootMargin: "0px" },
  );
  io.observe(here);
}

function build(L) {
  const state = byId("map-state"),
    choices = byId("map-mode"),
    years = byId("map-years"),
    select = byId("map-area"),
    result = byId("map-result"),
    note = byId("map-note"),
    legend = byId("map-legend"),
    credit = byId("map-source");
  const holder = byId("field-map");
  const wrap3d = byId("field-map-3d-wrap");
  const canvas3d = byId("field-map-3d");
  const toggle3d = byId("map-3d-toggle");
  const ctx3d = canvas3d && canvas3d.getContext ? canvas3d.getContext("2d") : null;
  const orbit3d = createOrbitState({ yaw: -0.36, pitch: 0.68, dist: 14.8, minPitch: 0.28, maxPitch: 1.48 });
  let is3d = Boolean(wrap3d && canvas3d && ctx3d);
  let activeData = [];
  let activeBbox = [71.9, 21.6, 72.3, 22.2];
  let activeCacheKey = "";
  let pcIndexMap = new Map();
  let c3w = 640;
  let c3h = 460;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const map = L.map(holder, {
    scrollWheelZoom: false,
    zoomSnap: 0.25,
    maxZoom: 14,
    minZoom: 5,
    zoomAnimation: !motion.matches,
    fadeAnimation: !motion.matches,
    attributionControl: false,
  });
  L.control.scale({ imperial: false, maxWidth: 85 }).addTo(map);
  L.control.attribution({ prefix: false }).addTo(map);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    updateWhenIdle: true,
    maxZoom: 14,
  });
  const base = byId("map-roads");
  const warning = "Basemap unavailable. The project layers still work.";
  tiles.on("tileerror", () => {
    if (base.checked) state.textContent = warning;
  });
  base.onchange = () => {
    state.textContent = "";
    if (base.checked) tiles.addTo(map);
    else tiles.remove();
  };
  let region,
    layer,
    rows,
    bounds,
    mode = 0,
    year = 7,
    selected,
    shapes = new Map();
  const cache = {};
  const water = () => region === "bhavnagar";
  const key = (p) => p.uid || p.id || p.name;
  const name = (p) => (p.uid ? "Catchment " + p.uid : p.name);
  const reset = () => {
    if (bounds) map.fitBounds(bounds, { padding: [18, 18], animate: false });
    orbit3d.reset();
    render3D();
  };
  byId("map-reset").onclick = reset;

  function sync3DVisibility() {
    if (!wrap3d || !toggle3d) return;
    wrap3d.hidden = !is3d;
    toggle3d.setAttribute("aria-pressed", String(is3d));
    toggle3d.textContent = is3d ? "3D Relief" : "2D Map";
    if (!is3d) map.invalidateSize({ pan: false });
    else resize3D();
  }

  function resize3D() {
    if (!canvas3d || !ctx3d || !wrap3d || wrap3d.hidden) return;
    const rect = wrap3d.getBoundingClientRect ? wrap3d.getBoundingClientRect() : { width: 0, height: 0 };
    c3w = rect.width >= 40 ? rect.width : 640;
    c3h = rect.height >= 40 ? rect.height : 460;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas3d.width = Math.round(c3w * dpr);
    canvas3d.height = Math.round(c3h * dpr);
    if (typeof ctx3d.setTransform === "function") ctx3d.setTransform(dpr, 0, 0, dpr, 0, 0);
    render3D();
  }

  function render3D() {
    if (!is3d || !ctx3d || !activeData.length) return;
    const w = c3w;
    const h = c3h;
    const g = ctx3d.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.52, Math.max(w, h) * 0.8);
    g.addColorStop(0, "#15364a");
    g.addColorStop(0.65, "#0b1e33");
    g.addColorStop(1, "#06101f");
    ctx3d.fillStyle = g;
    ctx3d.fillRect(0, 0, w, h);

    const stage = beginStage3D(ctx3d, w, h, {
      yaw: orbit3d.yaw,
      pitch: orbit3d.pitch,
      dist: orbit3d.dist,
      overhead: orbit3d.overhead,
      target: [0, 0.35, 0],
    });
    stage.floorGrid(11.6, 10.2, -0.02, "#6ec6ea", 10);

    const [field, , minVal, maxVal] = metrics[mode] || metrics[0];
    const centers = stage.extrudeGIS(
      activeCacheKey,
      activeData,
      activeBbox,
      (feat, id) => {
        const p = feat.properties;
        const active = id === selected;
        if (water()) {
          const val = p[field][year];
          const frac = Math.max(0, Math.min(1, (val - minVal) / Math.max(1, maxVal - minVal)));
          const bin = Math.max(0, Math.min(4, Math.floor(frac * 5)));
          return {
            height: 0.16 + frac * 1.95 + (active ? 0.28 : 0),
            baseY: active ? 0.08 : 0,
            color: ramp[bin],
            active,
          };
        }
        if (mode === 0) {
          return {
            height: active ? 1.25 : 0.42,
            baseY: active ? 0.1 : 0,
            color: active ? "#ffc44f" : "#2c6786",
            active,
          };
        }
        const pcIdx = pcIndexMap.get(p.pc_name) || 0;
        const popFrac = Math.max(0.15, Math.min(1, (p.population || 150000) / 230000));
        return {
          height: p.is_esre ? 1.58 : 0.25 + popFrac * 0.95 + (active ? 0.25 : 0),
          baseY: active ? 0.1 : 0,
          color: active ? "#ffc44f" : hpPcPalette[pcIdx % hpPcPalette.length],
          active,
        };
      },
      10.2,
    );

    const res = stage.flush();
    const selCenter = centers.get(selected);
    const selShape = shapes.get(selected);
    if (selCenter && selShape) {
      const p = selShape.feature.properties;
      const [sx, sy] = res.project(selCenter[0], selCenter[1] + 0.15, selCenter[2]);
      const lbl = water()
        ? `${name(p)} · ${fmt(p[field][year])} mm`
        : mode === 0
          ? p.name
          : `${p.name} · ${fmt(p.population)}`;
      const tx = Math.max(88, Math.min(w - 88, sx));
      const ty = Math.max(36, sy - 34);
      line(ctx3d, [[sx, sy], [tx, ty + 13]], gold, 1.8);
      dot(ctx3d, sx, sy, 4, gold);
      box(ctx3d, tx - 84, ty - 12, 168, 26, "#081729ee", 6);
      text(ctx3d, lbl, tx, ty + 1, 11.5, gold, 158);
    }
    const header = water()
      ? `Bhavnagar 3D Relief · ${metrics[mode][1]} (${periods[year]})`
      : `Himachal Pradesh 3D Relief · ${mode === 0 ? "68 Baseline Seats" : "36 Proposed Seats (7 PCs)"}`;
    text(ctx3d, header, 14, 20, w < 460 ? 11 : 13, ink, w - 28, "left");
    if (!water() && mode === 1) {
      text(ctx3d, "Tall alpine ridge = ESRE frontier seat (Lahaul & Spiti · 31,564)", 14, h - 16, 10.5, mint, w - 28, "left");
    }
  }

  if (toggle3d) {
    toggle3d.onclick = () => {
      is3d = !is3d;
      sync3DVisibility();
    };
  }
  if (canvas3d) {
    bindOrbitDrag(canvas3d, orbit3d, render3D);
    canvas3d.addEventListener("click", (e) => {
      if (orbit3d.moved || !activeCacheKey) return;
      const rect = canvas3d.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hitId = pickCachedGIS(activeCacheKey, px, py);
      if (hitId && shapes.has(hitId)) choose(hitId, false);
    });
  }
  onPortfolio3DReady(render3D);
  let width = holder.clientWidth;
  new ResizeObserver(() => {
    map.invalidateSize({ pan: false });
    resize3D();
    if (width !== holder.clientWidth) {
      width = holder.clientWidth;
      reset();
    }
  }).observe(wrap3d || holder);
  sync3DVisibility();

  function style({ properties: p }) {
    const active = key(p) === selected;
    const [field, , min, max] = metrics[mode];
    const bin = water() ? Math.floor((5 * (p[field][year] - min)) / (max - min)) : 0;
    const fill = water() ? ramp[Math.max(0, Math.min(4, bin))] : mode === 0 ? "#2c6786" : "#20735f";
    return {
      color: active ? "#211334" : "#16384d",
      weight: active ? 3 : 1,
      fillColor: active && !water() ? "#ffc44f" : fill,
      fillOpacity: active ? 0.89 : water() ? 0.68 : 0.43,
    };
  }
  function show() {
    const shape = shapes.get(selected);
    const p = shape.feature.properties;
    select.value = selected;
    layer.setStyle(style);
    shape.bringToFront();
    if (water()) byId("map-area-label").textContent = "Selected catchment · " + fmt(p.hectares) + " hectares";
    if (water()) {
      const [field, label, min, max, explain] = metrics[mode];
      const values = p[field];
      const delta = values[year] - values[year - 1];
      const compare =
        year === 0
          ? "First year in this series"
          : delta === 0
            ? "Unchanged from the previous year"
            : fmt(+Math.abs(delta).toFixed(1)) +
              " mm " +
              (delta > 0 ? "more" : "less") +
              " than " +
              periods[year - 1];
      result.innerHTML =
        "<strong>" +
        fmt(values[year]) +
        " mm</strong> " +
        (field === "ET" ? "evapotranspiration" : label.toLowerCase()) +
        " · " +
        periods[year] +
        "<br>" +
        compare;
      if (!years.children.length) {
        periods.forEach((period, i) =>
          years.append(
            button("", () => {
              year = i;
              show();
            }),
          ),
        );
      }
      values.forEach((value, i) => {
        const b = years.children[i];
        b.title = periods[i] + " · " + fmt(value) + " mm";
        b.setAttribute("aria-label", b.title);
        b.innerHTML =
          '<span style="height:' +
          Math.max(1, Math.round((68 * value) / max)) +
          'px"></span>' +
          `<small>${periods[i].slice(2, 5)}<wbr>${18 + i}</small>`;
      });
      mark(years, year);
      note.textContent = explain + " Select a bar to change the year across all 116 catchments.";
      legend.innerHTML =
        "<span>" +
        label +
        " · mm</span>" +
        ramp
          .map(
            (c, i) => '<span><i style="background:' + c + '"></i>' + fmt(min + (i * (max - min)) / 5) + "+</span>",
          )
          .join("");
    } else {
      const area = mode === 0 ? "Baseline" : "Proposal";
      result.innerHTML =
        "<strong>" +
        p.name +
        "</strong> " +
        area +
        "<br>" +
        (mode === 0
          ? "One of 68 Assembly constituencies in the project’s reference map."
          : fmt(p.population) + " residents in the 2011 Census · " + p.pc_name + " parliamentary group");
      note.textContent =
        mode === 0
          ? "Switch to the research map to see how the boundaries change. The two maps cover the same state, but the seats do not correspond one to one."
          : p.is_esre
            ? "Long journeys and seasonal isolation make this an exception to the model’s usual population target."
            : "The project groups 36 proposed Assembly seats into seven parliamentary seats. Try selecting Lahaul & Spiti to see why it has fewer residents.";
      legend.innerHTML =
        '<span><i style="background:#ffc44f"></i>Selected seat</span><span><i style="background:' +
        (mode === 0 ? "#2c6786" : "#20735f") +
        '"></i>' +
        (mode === 0 ? "Baseline · 68" : "Research scenario · 36") +
        "</span>";
    }
    render3D();
  }
  function choose(id, pan) {
    selected = id;
    show();
    const center = shapes.get(id).getBounds().getCenter();
    if (pan && !map.getBounds().pad(-0.05).contains(center)) map.panTo(center, { animate: false });
  }
  select.onchange = () => choose(select.value, true);
  function draw(fit) {
    if (layer) layer.remove();
    shapes.clear();
    const data = water() ? rows : rows.filter((f) => Number(Boolean(f.properties.id)) === mode);
    activeData = data;
    activeBbox = computeGeoBbox(data);
    activeCacheKey = `atlas:${region}:${mode}`;
    pcIndexMap = new Map();
    if (!water() && mode === 1) {
      const pcs = [...new Set(data.map((f) => f.properties.pc_name).filter(Boolean))].sort();
      pcs.forEach((pc, i) => pcIndexMap.set(pc, i));
    }
    selected = water()
      ? "14_47481"
      : mode
        ? "HP-AC-002"
        : key(data.find((f) => /lahaul|lahul/i.test(f.properties.name))?.properties || data[0].properties);
    select.replaceChildren();
    const ordered = [...data].sort((a, b) => name(a.properties).localeCompare(name(b.properties)));
    ordered.forEach(({ properties: p }) => select.add(new Option(name(p), key(p))));
    layer = L.geoJSON(data, {
      style,
      smoothFactor: 0.4,
      onEachFeature: ({ properties: p }, shape) => {
        const id = key(p);
        shapes.set(id, shape);
        shape.on("click", () => choose(id, false));
        shape.bindTooltip(
          () => {
            if (!water()) return p.name + (p.population ? " · " + fmt(p.population) + " residents" : "");
            return name(p) + " · " + fmt(p[metrics[mode][0]][year]) + " mm";
          },
          { sticky: true },
        );
      },
    }).addTo(map);
    bounds = layer.getBounds();
    map.setMaxBounds(bounds.pad(1.1));
    if (fit) reset();
    if (base.checked && !map.hasLayer(tiles)) tiles.addTo(map);
    show();
  }
  async function open(next) {
    if (next === region) return;
    select.disabled = true;
    choices.replaceChildren();
    years.replaceChildren();
    if (layer) {
      layer.remove();
      layer = null;
      shapes.clear();
    }
    region = next;
    state.textContent = "Loading map…";
    document
      .querySelectorAll("[data-region]")
      .forEach((b) => b.setAttribute("aria-pressed", String(region === b.dataset.region)));
    result.textContent = note.textContent = credit.textContent = legend.textContent = "";
    if (!cache[next]) {
      const res = await fetch("./data/" + next + ".json");
      if (!res.ok) throw Error("Missing layer");
      cache[next] = await res.json();
    }
    if (region !== next) return;
    select.disabled = false;
    rows = cache[next];
    mode = 0;
    state.textContent = "";
    byId("map-question").textContent = water() ? "Where did the rain go?" : "How do the boundaries change?";
    if (!water()) byId("map-area-label").textContent = "Pick an Assembly seat";
    choices.replaceChildren();
    (water() ? metrics.map((m) => m[1]) : ["Baseline · 68", "Proposal · 36"]).forEach((label, i) => {
      choices.append(
        button(label === "ET" ? "Water to air" : label, () => {
          if (mode === i) return;
          mode = i;
          mark(choices, i);
          if (water()) show();
          else draw(false);
        }),
      );
    });
    mark(choices, mode);
    years.replaceChildren();
    credit.innerHTML = water()
      ? "CoRE Stack · Model estimates for Bhavnagar, Gujarat. Boundaries simplified for display. " +
        source(directory + "data/hydrology_Gujarat_Bhavnagar_Bhavnagar.geojson", "Water data") +
        " · " +
        source(directory + "core_stack_layer_load.py", "How the fields are read")
      : "India Open Delimitation · Research comparison only. No official changes. " +
        source(hpDir + "current_assembly.geojson", "Baseline") +
        " · " +
        source(hpDir + "assembly.geojson", "Proposal");
    draw(true);
  }
  function sync() {
    open(location.hash === "#himachal" ? "himachal" : "bhavnagar").catch(failure);
  }
  document.querySelectorAll("[data-region]").forEach(
    (b) =>
      (b.onclick = () => {
        history.replaceState(null, "", b.dataset.region === "himachal" ? "#himachal" : "#atlas");
        sync();
      }),
  );
  window.addEventListener("hashchange", () => {
    if (["#atlas", "#himachal"].includes(location.hash)) sync();
  });
  sync();
}
