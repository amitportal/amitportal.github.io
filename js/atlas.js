// All measurements come from the source polygons, independent of the display geometry.
const byId = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("en-IN");
const periods = Array.from({ length: 8 }, (_, i) => 2017 + i + "–" + (18 + i));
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
  };
  byId("map-reset").onclick = reset;
  let width = holder.clientWidth;
  new ResizeObserver(() => {
    map.invalidateSize({ pan: false });
    if (width !== holder.clientWidth) {
      width = holder.clientWidth;
      reset();
    }
  }).observe(holder);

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
