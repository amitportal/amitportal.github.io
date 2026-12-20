import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "../portfolio-3d.js";
import { lerp } from "../stage-engine.js";
import { viewer, river, sites, roads } from "./valley.js";
import { story, chapter, text, box, line, dot, fmt, ink, dim, mint, gold, red, blue, purple } from "./story.js";

// Illustrative distances, in the same order as the facility categories.
const journeys = [
  [
    ["Primary school", 1.2],
    ["Upper primary", 3.6],
    ["Secondary school", 9.4],
  ],
  [
    ["Higher secondary", 6],
    ["College", 11.2],
    ["University", 18],
  ],
  [
    ["Sub-centre", 2.4],
    ["Primary health centre", 7.8],
  ],
  [
    ["Community health centre", 14],
    ["District hospital", 21],
    ["Tertiary hospital", 38],
  ],
  [["Fair price shop", 1.5]],
  [
    ["Service centre", 1.7],
    ["Bank agent", 2],
    ["Bank branch", 6],
    ["ATM", 4.6],
  ],
  [
    ["APMC mandi", 7.2],
    ["Regulated market", 2.6],
  ],
  [
    ["Warehouse", 8],
    ["Cold storage", 11.2],
    ["Processing unit", 14],
  ],
  [["Cooperative", 4.3]],
  [["Livestock service", 11.4]],
  [["Farm support", 5.1]],
];
const plans = [
  [
    "Water",
    "Fields",
    "River",
    "A farming village reports little irrigation. Which fields lose access to water first, and in what season?",
    "Compare irrigation and cultivation with the local water balance and livestock demand before choosing a site.",
  ],
  [
    "Dairy",
    "Herds",
    "Dairy service",
    "Where would a mobile veterinary visit help?",
    "Check the herd counts, pasture access and actual travel time to the closest livestock service.",
  ],
  [
    "Credit",
    "Village",
    "Bank",
    "A bank is nearby, but self-help groups report low access to credit. What stands in the way?",
    "Ask about opening hours, eligibility and paperwork before assuming the village needs a new branch.",
  ],
  [
    "School",
    "Village",
    "Secondary school",
    "Can a pupil reach secondary school as easily as primary school?",
    "Walk the route with families. Check seasonal crossings, bus schedules and safety before proposing transport.",
  ],
];
function pin(c, pt, name, col, w, lift) {
  const [x, y] = pt;
  const size = w < 520 ? 11 : 13;
  c.font = "600 " + size + 'px "Plus Jakarta Sans",system-ui,sans-serif';
  const width = c.measureText(name).width + 20;
  const cx = Math.min(w - width / 2 - 5, Math.max(width / 2 + 5, x));
  line(c, [pt, [cx, y - lift]], col, 2);
  dot(c, x, y, 4, col);
  box(c, cx - width / 2, y - lift - 14, width, 28, "#091b2eed", 6);
  text(c, name, cx, y - lift, size, col);
}
function terrain(c, { w, h, t, visible, small }, view, plan, orbit) {
  if (visible) viewer.load();
  const gl = viewer.scene;
  viewer.canvas.hidden = !gl;
  const scale = Math.min(w / 17, (h - 96) / 10);
  if (!gl && viewer.poster.naturalWidth)
    c.drawImage(viewer.poster, w / 2 - 8 * scale, h / 2 - 5 * scale, 16 * scale, 10 * scale);
  const project = gl
    ? gl.render({
        w,
        h,
        pitch: orbit.overhead ? 1.54 : Math.max(0.42, Math.min(1.42, orbit.pitch + (view === 1 ? 0.35 : 0))),
        yaw: orbit.overhead ? 0 : orbit.yaw + 0.06 * Math.sin(t * 6.28),
        closed: false,
      })
    : (x, z) => [w / 2 + x * scale, h / 2 + z * scale];
  const at = (pt) => project(...pt, 0.42);
  const path = Array.from({ length: 81 }, (_, i) => {
    const z = i / 8 - 5;
    return project(river(z), z, 0.16);
  });
  text(c, "Illustrative valley", 16, 24, 13, dim, w - 32, "left");
  if (view === 1 || view === 2) {
    // Schematic drainage, independent of village boundaries.
    for (let i = 0; i < 14; i++) {
      const z = (i % 7) - 4,
        x = i < 7 ? -6 : 6;
      const pts = Array.from({ length: 24 }, (_, j) => {
        const q = j / 23,
          zz = z + q * 1.5;
        return project(lerp(x, river(zz), q), zz, 0.14);
      });
      line(c, pts, "#a2e9fb8f", 1.5);
      dot(c, ...pts[Math.floor(((t * 5 + i * 0.31) % 1) * 24)], 2.2, "#ebfeff");
    }
    line(c, path, "#123853", 6);
    line(c, path, blue, 3.5);
    for (let j = 0; j < 7; j++) dot(c, ...path[Math.floor(((t * 3 + j / 7) % 1) * 80)], 3, ink);
  }
  if (view === 0 || view === 2) {
    c.lineDashOffset = -t * 125;
    const edge = path.map((_, i) => project(-0.58 + Math.sin(i / 13) * 0.51, i / 8 - 5, 0.24));
    line(c, edge, "#453627", 5, [6, 6]);
    line(c, edge, gold, 3, [6, 6]);
    c.lineDashOffset = 0;
  }
  if (view !== 3) {
    pin(c, at(sites[0]), "Rampur", ink, w, 36);
    pin(c, at(sites[2]), "Devpur", ink, w, 36);
    text(
      c,
      ["Dashed line · village boundary", "Blue lines · water flow", "Two villages share one catchment"][view],
      w / 2,
      h - 23,
      small ? 13 : 16,
      view === 0 ? gold : blue,
      w - 22,
    );
  } else {
    const route =
      plan === 0
        ? [
            [-4, 3.5],
            [-2.2, 3],
            [river(2.7), 2.7],
          ]
        : plan === 2
          ? roads[0]
          : [...roads[0], ...roads[1].slice(0, -1).reverse()];
    const pts = route.map(at);
    const col = [blue, gold, mint, purple][plan];
    line(c, pts, "#08182ca6", 7);
    c.lineDashOffset = -t * 150;
    line(c, pts, col, 3, [7, 4]);
    c.lineDashOffset = 0;
    pin(c, pts[0], plans[plan][1], ink, w, small ? 29 : 44);
    pin(c, pts.at(-1), plans[plan][2], col, w, plan === 2 ? 69 : 35);
    text(c, "Field question   /   " + plans[plan][0], w / 2, h - 23, 15, col);
  }
}

export function createCoreStackTheatre({ corestack: d }) {
  let view = 2,
    need = 0,
    category = 17,
    profile = 0,
    herd = 0,
    plan = 0;
  const orbit = createOrbitState({ yaw: 0.14, pitch: 0.78, minPitch: 0.3, maxPitch: 1.44 });
  let unsub3d = null;
  let unbindDrag = null;
  let camBtn = null;
  const categories = d.antyodaya_21_categories;
  const animals = d.livestock_species;
  const needs = d.facility_needs_11;
  function target() {
    const ds = journeys[need].map((r) => r[1]);
    return needs[need].rollup === "max" ? Math.max(...ds) : Math.min(...ds);
  }
  const chapters = [
    chapter(
      "Water",
      "Where does rainwater go?",
      "Back in Rampur and Devpur, rain runs downhill from both villages into one river. The land that drains to the same outlet forms a catchment. Its edge can cross a village boundary.",
      "Compare the layers",
      "This is the fictional valley from the first lab. CoRE Stack connects village boundaries with smaller catchments, called micro-watersheds, so communities can study shared water.",
      ({ buttons, say, detail }) => {
        function update() {
          say(
            ["Village boundary", "Water flow", "One river, two villages"][view],
            [
              "The dashed line separates two administrative areas.",
              "Follow the drops from the slopes towards the river.",
              "A project upstream can affect water downstream. Both villages have a reason to plan together.",
            ][view],
          );
        }
        buttons(["Villages", "Drainage", "Both"], view, (v) => {
          view = v;
          update();
        });
        update();
        detail(
          "Map coverage",
          fmt(d.admin_standard_villages) +
            " village polygons form the geographic base. GeoLibre includes " +
            d.geolibre_rasters +
            " raster layers and " +
            d.geolibre_vectors +
            " vector layers in the project snapshot.",
        );
      },
      (c, f) => terrain(c, f, view, 0, orbit),
    ),
    chapter(
      "Access",
      "Is one nearby school enough?",
      "A child may live close to primary school but travel much farther for secondary school. Some needs require every service in a set. Others can be met by the nearest available option.",
      "Choose a service",
      "The distances here are examples. The project groups " +
        fmt(d.facilities_points) +
        " public facilities into 11 needs. Distance alone says little about opening hours, quality or seasonal access.",
      ({ select, say, detail }) => {
        function update() {
          const n = needs[need];
          say(
            target().toFixed(1) +
              " km · " +
              { max: "farthest required service", min: "nearest alternative", direct: "nearest service" }[
                n.rollup
              ],
            n.rule,
          );
        }
        select(
          "Public service",
          needs.map((n) => n.name),
          need,
          (i) => {
            need = i;
            update();
          },
        );
        update();
        detail(
          "How the distances are combined",
          "For a required set, take the maximum of the nearest distances to each service type. For alternatives, take the minimum. A direct measure uses one type.",
        );
      },
      (c, { w, h, small, p }) => {
        const rows = journeys[need];
        const maxDist = Math.max(...rows.map((r) => r[1]));
        const stage = beginStage3D(c, w, h, {
          yaw: orbit.overhead ? 0 : orbit.yaw - 0.35,
          pitch: orbit.overhead ? 1.48 : Math.max(0.32, Math.min(1.25, orbit.pitch * 0.76)),
          dist: 12.2,
          target: [0, 0.35, 0],
          fov: 35,
        });
        stage.floorGrid(9.6, 6.2, 0, "#78daff", 8);
        // Village origin cluster on left
        stage.box3D(-3.4, 0.32, 0, 0.72, 0.64, 0.72, mint);
        stage.cylinder3D(-3.4, 0.76, 0, 0.06, 0.56, 0.32, "#e16842");

        const markers = [];
        rows.forEach(([name, dist], i) => {
          const z = rows.length === 1 ? 0 : lerp(-1.8, 1.8, i / (rows.length - 1));
          const xEnd = -3.4 + (dist / maxDist) * 6.8 * Math.max(0.15, p);
          const col = dist === target() ? gold : blue;
          stage.tube3D([[-3.0, 0.08, 0], [lerp(-3.0, xEnd, 0.5), 0.12, z * 0.65], [xEnd, 0.08, z]], 0.045, col);
          const bh = dist === target() ? 1.25 : 0.72;
          stage.box3D(xEnd, bh * 0.5, z, 0.56, bh, 0.56, col);
          stage.sphere3D(xEnd, bh + 0.16, z, 0.14, col === gold ? ink : col);
          markers.push({ name, dist, col, xEnd, bh, z });
        });
        const res = stage.flush();
        text(c, needs[need].name, w / 2, 26, small ? 14 : 18, ink, w - 26);
        const [vx, vy] = res.project(-3.4, 1.1, 0);
        text(c, "Village", vx, Math.max(44, vy), 11, mint);
        markers.forEach((m) => {
          const [mx, my] = res.project(m.xEnd, m.bh + 0.42, m.z);
          text(c, `${m.name} (${m.dist.toFixed(1)} km)`, Math.max(76, Math.min(w - 76, mx)), Math.max(46, my), small ? 10 : 11.5, m.col, 152);
        });
        text(c, target().toFixed(1) + " km · " + (needs[need].rollup === "max" ? "farthest required" : "nearest option"), w / 2, h - 20, small ? 13 : 16, gold, w - 20);
      },
    ),
    chapter(
      "Survey",
      "What can a village survey tell us?",
      "Mission Antyodaya records conditions in villages. The project groups responses into 21 indicators. Compare the share of villages in each group, then explore combinations that raise a question.",
      "Compare an indicator and a multi-indicator profile",
      "The bars show national shares for the selected indicator; the highlight strip below shows the chosen multi-indicator profile across India.",
      ({ select, say, detail }) => {
        function update() {
          const cat = categories[category];
          const a = d.antyodaya_profiles[profile];
          say(
            `${cat.name}: ${cat.low_pct.toFixed(1)}% Low / ${cat.med_pct.toFixed(1)}% Med / ${cat.high_pct.toFixed(1)}% High`,
            `Profile (${a.title}): ${a.villages.toLocaleString("en-US")} villages (${a.pct}%) — ${a.rule}`,
          );
        }
        select(
          "Mission Antyodaya indicator",
          categories.map((c) => c.name),
          category,
          (i) => {
            category = i;
            update();
          },
        );
        select(
          "Multi-indicator profile",
          d.antyodaya_profiles.map((a) => a.title),
          profile,
          (i) => {
            profile = i;
            update();
          },
        );
        update();
        detail(
          "Behind the chart",
          "The project grouped roughly 250 survey fields into 21 indicators across " +
            fmt(d.villages_antyodaya) +
            " villages. Low, medium and high are clusters within an indicator. Displayed percentages are rounded.",
        );
      },
      (c, { w, h, p, small }) => {
        const a = categories[category];
        const values = [a.low_pct, a.med_pct, a.high_pct];
        const names = ["Low", "Medium", "High"];
        const cols = [red, gold, mint];
        const sumV = values.reduce((s, n) => s + n, 0) || 100;
        const pad = small ? 20 : 38;
        const barW = w - pad * 2;

        text(c, "Mission Antyodaya 2020 · 631,249 Surveyed Villages", w / 2, 24, 12.5, dim);
        text(c, a.name, w / 2, 50, small ? 16 : 21, ink, w - 28);

        // Exact 100%-stacked linear composition bar (zero O(n²) area×height distortion)
        const stackY = h * 0.27;
        const stackH = small ? 28 : 34;
        box(c, pad, stackY, barW, stackH, "#13293f", 6);
        let curX = pad;
        values.forEach((n, i) => {
          const segW = (barW * n * p) / sumV;
          if (segW > 0.5) box(c, curX, stackY, segW, stackH, cols[i], i === 0 || i === 2 ? 4 : 0);
          if (segW > 44) {
            text(c, n.toFixed(1) + "%", curX + segW / 2, stackY + stackH / 2, small ? 11 : 12.5, "#071525", segW - 6, "center", "mono");
          }
          curX += segW;
        });

        // Individual linear breakdown rows on identical 0..100% scale
        const labelW = small ? 70 : 90;
        const valW = small ? 62 : 76;
        const rowSpan = Math.max(60, barW - labelW - valW);
        values.forEach((n, i) => {
          const ry = h * (0.49 + i * 0.13);
          text(c, names[i], pad, ry, small ? 12.5 : 14.5, ink, labelW - 8, "left");
          box(c, pad + labelW, ry - 8, rowSpan, 16, "#13293f", 4);
          box(c, pad + labelW, ry - 8, (rowSpan * n * p) / 100, 16, cols[i], 4);
          text(c, n.toFixed(1) + "%", w - pad, ry, small ? 13 : 16, cols[i], valW - 4, "right", "mono");
        });
        const prof = d.antyodaya_profiles[profile];
        text(
          c,
          `Profile: ${prof.title} — ${prof.villages.toLocaleString("en-US")} villages (${prof.pct}%)`,
          w / 2,
          h - 18,
          small ? 10.5 : 12.5,
          blue,
          w - 20,
        );
      },
    ),
    chapter(
      "Herds",
      "Which animals do households keep?",
      "A count of all livestock can hide very different needs. A village with mostly goats may need different fodder, water and veterinary services from one with a large cattle herd.",
      "Explore livestock groups",
      "These are national counts from the 20th Livestock Census. The project matched " +
        fmt(d.livestock_villages) +
        " villages to its map. National shares include species outside the five shown.",
      ({ buttons, say, detail }) => {
        function update() {
          const rows = herd === 0 ? animals : herd === 1 ? animals.slice(0, 2) : animals.slice(2);
          say(
            rows.reduce((s, a) => s + a.millions, 0).toFixed(2) + " million animals",
            rows.map((a) => a.name).join(", ") +
              " together represent about " +
              rows.reduce((s, a) => s + a.share_pct, 0).toFixed(1) +
              "% of the national total.",
          );
        }
        buttons(["All five", "Large", "Small"], herd, (v) => {
          herd = v;
          update();
        });
        update();
        detail(
          "How to read the bars",
          "Each length shows millions of animals on the same scale. Each percentage uses all " +
            d.livestock_national_m +
            " million animals as the denominator.",
        );
      },
      (c, { w, h, small, p }) => {
        const padL = small ? 84 : 116;
        const padR = small ? 88 : 118;
        const span = Math.max(70, w - padL - padR);
        const maxM = 200;
        text(c, "20th Livestock Census · Millions Across 513,599 Villages", w / 2, 24, small ? 12 : 15, dim, w - 20);
        animals.forEach((a, i) => {
          const y = h * (0.22 + i * 0.135);
          const active = herd === 0 || herd === (i < 2 ? 1 : 2);
          const col = i < 2 ? gold : mint;
          const alpha = active ? "" : "40";
          const bw = (span * a.millions * p) / maxM;
          text(c, a.name, padL - 10, y, small ? 12 : 14, active ? ink : dim, padL - 16, "right");
          box(c, padL, y - 9, span, 18, "#13293f", 4);
          box(c, padL, y - 9, Math.max(2, bw), 18, col + alpha, 4);
          text(
            c,
            `${a.millions.toFixed(1)}M (${a.share_pct.toFixed(1)}%)`,
            padL + span + 8,
            y,
            small ? 10.5 : 12.5,
            active ? col : dim,
            padR - 12,
            "left",
            "mono",
          );
        });
        text(c, `Linear scale (0–200M) · Shares of all ${d.livestock_national_m}M national animals`, w / 2, h - 16, small ? 10.5 : 12, dim, w - 20);
      },
    ),
    chapter(
      "Plan",
      "What would you check on the ground?",
      "Choose a local decision. A map can suggest where to look. Residents can tell you whether the service works, who uses it and what is missing.",
      "Explore a planning question",
      "These examples combine geographic layers with survey and livestock information. The routes are sketches. Confirm local conditions before making a siting decision.",
      ({ buttons, say, detail }) => {
        function update() {
          say(plans[plan][3], plans[plan][4]);
        }
        buttons(
          plans.map((a) => a[0]),
          plan,
          (i) => {
            plan = i;
            update();
          },
        );
        update();
        detail(
          "Processing benchmarks",
          d.tehsil_validation
            .map((r) => r.pipeline + " — " + r.scopes + " tehsils, median " + r.median_s + " s.")
            .join(" "),
        );
      },
      (c, f) => terrain(c, f, 3, plan, orbit),
    ),
  ];
  function buildEvidence(container) {
    const notebooks = [
      {
        slug: "corestack_01_introduction",
        tag: "01 · APIs & STAC",
        title: "Introduction & Tehsil Discovery",
        desc: "Browse CoRE Stack REST API v2 operations, STAC collections, and live terrain layers across 600+ published blocks in 24 Indian states.",
      },
      {
        slug: "corestack_02_know_your_micro_watershed",
        tag: "02 · Hydrology",
        title: "Know Your Micro-Watershed",
        desc: "Plot fortnightly water balance (rain, evaporation, runoff), terrain shares, groundwater extraction stage, cropping intensity (2017–2024), and upstream/downstream links.",
      },
      {
        slug: "corestack_03_surface_waterbodies",
        tag: "03 · Storage",
        title: "Surface Waterbodies Analysis",
        desc: "Compare monsoon (Kharif), post-monsoon (Rabi), and year-round (Zaid) surface water spreads against each pond or tank's full historical footprint across 600+ blocks.",
      },
      {
        slug: "corestack_04_know_your_village",
        tag: "04 · Village Data",
        title: "Know Your Village",
        desc: "Inspect Mission Antyodaya 2020 tiers, travel distances to schools, health centres, and banks, 20th Livestock Census herds, and downloadable GeoJSON boundaries.",
      },
      {
        slug: "corestack_05_use_stac",
        tag: "05 · Map Catalog",
        title: "Search & Style Map Layers (STAC)",
        desc: "Search CoRE Stack's public map catalog by place or keyword, load official QGIS map style files (.qml), and render stream-order drainage maps live.",
      },
    ];
    container.innerHTML = `
      <div class="cs-marimo-panel">
        <div class="evidence-head">
          <div>
            <span class="badge cyan">5 Live Interactive Apps · 600+ Indian Blocks · Bilingual Indic Support</span>
            <h4>Explore Villages, Watersheds &amp; Waterbodies Across India</h4>
            <p>
              Browse 600+ published blocks across 24 Indian states or search by village, block, or district in English or Indian languages (with side-by-side Hindi, Gujarati, Bengali, Marathi, Tamil, and Telugu labels &amp; transliteration).
            </p>
          </div>
        </div>
        <div class="cs-marimo-grid">
          ${notebooks
            .map(
              (nb) => `
            <article class="cs-marimo-card">
              <span class="badge emerald">${nb.tag}</span>
              <h5>${nb.title}</h5>
              <p>${nb.desc}</p>
              <div class="catalog-links">
                <button type="button" class="btn btn-primary" data-open-marimo="${nb.slug}">Launch App</button>
                <button type="button" class="btn btn-secondary" data-open-marimo="${nb.slug}_code">Edit Code ✎</button>
                <a class="mini-link" href="./wasm/${nb.slug}.html" target="_blank" rel="noopener noreferrer">Full Screen ↗</a>
              </div>
            </article>
          `,
            )
            .join("")}
        </div>
        <div class="cs-geolibre-bar">
          <p class="cs-geolibre-copy">
            <strong>Explore with our official GeoLibre &amp; QGIS plugins:</strong> This site's preloaded <strong>GeoLibre GIS</strong> workspace now ships with <strong>CoRE Stack Explorer (v0.5.0)</strong> and <strong>DIGIPIN Grid &amp; Search</strong> pre-wired by default — or install the companion desktop plugin from the official QGIS repository.
          </p>
          <div class="catalog-links">
            <button type="button" class="btn btn-secondary" data-open-geolibre="plugins-suite">Open GeoLibre With Plugins</button>
            <button type="button" class="btn btn-secondary" data-open-geolibre="corestack-jamui">Load Sample Watersheds</button>
            <a class="mini-link" href="#gis-plugins-lab">Watch GeoLibre &amp; QGIS Animations ↓</a>
            <a class="mini-link" href="https://plugins.qgis.org/plugins/corestack_qgis" target="_blank" rel="noopener noreferrer">Install QGIS Plugin ↗</a>
          </div>
        </div>
      </div>
    `;
  }

  return story({
    id: "corestack",
    title: "CoRE Stack Village Atlas",
    subtitle: "Water, services and livelihoods across rural India",
    chapters,
    buildEvidence,
    mount(api) {
      viewer.mount(api);
      viewer.canvas.style.pointerEvents = "";
      unsub3d = onPortfolio3DReady(() => api.redraw());
      unbindDrag = bindOrbitDrag(api.wrap, orbit, () => api.redraw());
      camBtn = document.createElement("button");
      camBtn.type = "button";
      camBtn.className = "view-switch";
      camBtn.textContent = "View from above";
      camBtn.onclick = (e) => {
        e.stopPropagation();
        orbit.overhead = !orbit.overhead;
        camBtn.textContent = orbit.overhead ? "View in 3D" : "View from above";
        api.redraw();
      };
      api.wrap.prepend(camBtn);
    },
    enter(i) {
      if (i !== 0 && i !== 4) viewer.canvas.hidden = true;
      if (camBtn) camBtn.hidden = i === 2 || i === 3;
    },
    unmount() {
      if (unsub3d) {
        unsub3d();
        unsub3d = null;
      }
      if (unbindDrag) {
        unbindDrag();
        unbindDrag = null;
      }
      if (camBtn) {
        camBtn.remove();
        camBtn = null;
      }
      orbit.reset();
      viewer.canvas.style.pointerEvents = "";
      viewer.canvas.remove();
    },
    links: [
      { label: "5 CoRE Stack Marimo Labs ↗", url: "./notebook.html#corestack-marimo-labs" },
      { label: "Open GeoLibre GIS", url: "#geolibre", geolibrePreset: "corestack-jamui" },
      { label: "2022 Climate & Growers 3D ↓", url: "#demo-impact-of-climate-change-on-food-security-and-its-effect-on-food-growers-from-a-marginalized-background" },
      { label: "GeoLibre ↗", url: "https://www.explorer.core-stack.org/explore_data" },
      { label: "Backend ↗", url: "https://github.com/core-stack-org/core-stack-backend" },
      { label: "Explorer code ↗", url: "https://github.com/core-stack-org/landscape-explorer" },
      { label: "Docs ↗", url: "https://docs.core-stack.org/" },
    ],
  });
}
