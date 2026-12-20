import { fuzzyTextScore } from "./fuzzy-search.js";
import { initGeoLibreRunner } from "./geolibre-runner.js";
import { initLibrary } from "./library.js";
import { initMarimoRunner, MARIMO_NOTEBOOKS } from "./marimo-runner.js";
/**
 * Main portfolio application bootstrapper:
 * - Hero 4-Layer Epistemological Coupling Canvas
 * - Dual Theme Toggle (Dark Obsidian default + Archival Light) + Mobile Menu Drawer
 * - 5 Flagship Interactive Labs (with real ECI scans embedded in Form20Former)
 * - 7 Living-Rights Animations & Full Preamble
 * - Filterable & Searchable Public Works Catalog + Cmd+K Command Palette
 * - On-demand Editable Marimo WASM Python Runner + Promoted Notebook Dispatches
 */

import {
  CATALOG_ITEMS,
  EPISTEMOLOGY_LAYERS,
  SOCIAL_ARCHITECTURE_CARDS,
  TIMELINE_ENTRIES,
} from "./catalog-data.js";
import { initHeroCanvas, initLivingRightsAnimations } from "./living-rights-animations.js";
import { StageController } from "./stage-engine.js";
import { createCoreStackTheatre } from "./theatres/corestack.js";
import { createBoundaryTheatre } from "./theatres/boundaries.js";
import { createDelimitationTheatre } from "./theatres/delimitation.js";
import { createDiscourseTheatre } from "./theatres/discourse.js";
import { createForm20Theatre } from "./theatres/form20.js";
import { createUnrollTheatre } from "./theatres/unroll.js";

function initTheme() {
  const saved = localStorage.getItem("amitportal-theme");
  if (saved === "light") document.documentElement.setAttribute("data-theme", "light");
  const btn = document.getElementById("theme-toggle");
  const sync = () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    btn.textContent = isLight ? "Dark Mode" : "Light Mode";
    btn.setAttribute("aria-pressed", String(isLight));
  };
  btn.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    if (isLight) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("amitportal-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("amitportal-theme", "light");
    }
    sync();
  });
  sync();
}

function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const drawer = document.getElementById("mobile-nav-drawer");
  if (!btn || !drawer) return;

  const close = () => {
    drawer.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };
  const toggle = () => {
    const willOpen = drawer.hidden;
    drawer.hidden = !willOpen;
    btn.setAttribute("aria-expanded", String(willOpen));
  };

  btn.addEventListener("click", toggle);
  drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) close();
  });
}

function initEpistemology(getLibraryApi) {
  const stackEl = document.getElementById("epist-stack");
  const detailEl = document.getElementById("epist-detail");

  const renderDetail = (layer, layerIdx) => {
    detailEl.innerHTML = `
      <span class="layer-tag">${layer.tag}</span>
      <h3>${layer.title}</h3>
      <p style="margin:10px 0 12px;color:var(--text-secondary)">${layer.summary}</p>
      <p class="layer-example">${layer.example}</p>
      <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;">
        <a class="mini-link" href="${layer.href}">${layer.action} →</a>
        <button type="button" class="lib-reset-btn" data-layer-constellation="${layerIdx + 1}">Explore in 3D Knowledge Map ↓</button>
      </div>
      <details class="layer-reading"><summary>Thinkers and courses</summary>
      <div class="chip-list">${layer.anchors.map((a) => `<span class="chip">${a}</span>`).join("")}</div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;">
        <button type="button" class="lib-reset-btn" data-layer-books="${layer.id}">Browse ${layer.tag.split("·")[0].trim()} books →</button>
        <button type="button" class="lib-reset-btn" data-layer-courses="${layer.id}">Browse ${layer.tag.split("·")[0].trim()} courses →</button>
      </div></details>
    `;
    detailEl.querySelector("[data-layer-constellation]")?.addEventListener("click", () => {
      const api = getLibraryApi && getLibraryApi();
      if (api && api.openConstellationLayer) api.openConstellationLayer(layerIdx + 1);
    });
    detailEl.querySelector("[data-layer-books]")?.addEventListener("click", () => {
      const api = getLibraryApi && getLibraryApi();
      if (api) api.openTab("books", { layer: layer.id });
    });
    detailEl.querySelector("[data-layer-courses]")?.addEventListener("click", () => {
      const api = getLibraryApi && getLibraryApi();
      if (api) api.openTab("courses", { layer: layer.id });
    });
  };

  EPISTEMOLOGY_LAYERS.forEach((layer, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `layer-btn${idx === 0 ? " active" : ""}`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(idx === 0));
    btn.innerHTML = `
      <span class="layer-btn-main">
        <span class="layer-tag">${layer.tag}</span>
        <span class="layer-title">${layer.question}</span>
      </span>
      <span class="layer-action">${idx === 0 ? "Viewing ✓" : "Explore →"}</span>
    `;
    btn.addEventListener("click", () => {
      stackEl.querySelectorAll(".layer-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
        const act = b.querySelector(".layer-action");
        if (act) act.textContent = "Explore →";
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      const act = btn.querySelector(".layer-action");
      if (act) act.textContent = "Viewing ✓";
      renderDetail(layer, idx);
    });
    stackEl.appendChild(btn);
  });
  renderDetail(EPISTEMOLOGY_LAYERS[0], 0);
}

function initSocialArchitectureAndTimeline() {
  const archEl = document.getElementById("social-arch-grid");
  archEl.innerHTML = SOCIAL_ARCHITECTURE_CARDS.map(
    (c) => `
      <article class="arch-card" id="right-${c.animId}">
        <div class="arch-stage">
          <canvas class="arch-canvas" data-rights-anim="${c.animId}" aria-label="${c.animCaption}"></canvas>
        </div>
        <h3>${c.title}</h3>
        <p>${c.body}</p>
        <div class="arch-metric">${c.metric}</div>
        ${
          c.demoSlug
            ? `<div class="arch-links">
                 <a class="mini-link" href="#demo-${c.demoSlug}">Full 3D model ↓</a>
                 <a class="mini-link" href="#concept-${c.treatiseSlug}">${c.treatiseLabel} →</a>
               </div>`
            : ""
        }
      </article>
    `,
  ).join("");
  initLivingRightsAnimations();

  const related = [
    ["#lab-discourse", "Read the debate records"],
    ["#lab-corestack", "Open CoRE Stack Village Atlas lab"],
    ["#work-DIU-Mapping", "See the mapping tools"],
    ["#library-workbench", "Try the 2019–2023 3D essay models"],
    ["#books", "Browse all 644 books & 67 courses"],
    ["#epistemology", "See how physical laws anchor Layer 1"],
  ];
  const tlEl = document.getElementById("timeline-list");
  tlEl.innerHTML = TIMELINE_ENTRIES.map(
    (item, i) => `
      <article class="timeline-item" id="journey-${i}">
        <div class="timeline-period">${item.period}</div>
        <h3 class="timeline-role">${item.role}</h3>
        <div class="timeline-org">${item.org}</div>
        ${item.dropoutNote ? `<div class="dropout-badge">${item.dropoutNote}</div>` : ""}
        <p class="timeline-summary">${item.summary}</p>
        <details><summary>Work and milestones</summary><ul class="timeline-points">${item.points.map((pt) => `<li>${pt}</li>`).join("")}</ul></details>
        ${related[i] ? `<a href="${related[i][0]}">${related[i][1]} →</a>` : ""}
      </article>
    `,
  ).join("");
}

function searchable(item) {
  return [
    item.id,
    item.title,
    item.proof,
    item.badge,
    item.summary,
    ...item.links.flatMap((l) => [l.label, l.url]),
  ].join(" ");
}
function matches(query, text) {
  return fuzzyTextScore(query, text) > 0;
}
function initCatalog(switchTheatre) {
  const grid = document.getElementById("catalog-grid");
  const tabs = document.querySelectorAll(".filter-tab");
  const search = document.getElementById("catalog-search");
  const reset = document.getElementById("work-reset");
  const count = document.getElementById("work-count");
  let activeCategory = "all";
  const render = () => {
    const q = search.value.trim();
    const list = CATALOG_ITEMS.map((item) => ({
      item,
      sc: activeCategory === "all" || item.category === activeCategory ? fuzzyTextScore(q, searchable(item)) : 0,
    }))
      .filter((r) => r.sc > 0)
      .sort((a, b) => (q ? b.sc - a.sc : 0))
      .map((r) => r.item);
    tabs.forEach((tab) => {
      const active = tab.dataset.cat === activeCategory;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
    count.textContent = list.length + " of " + CATALOG_ITEMS.length + " works";
    reset.hidden = !q && activeCategory === "all";
    if (list.length === 0) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No matching public projects found. Clear the search query to inspect all ${CATALOG_ITEMS.length} works.</p>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (item) => `
          <article class="catalog-card" id="work-${item.id}" tabindex="-1">
            <div class="catalog-meta">
              <span class="badge ${item.badgeTone}">${item.badge}</span>
              ${item.theatreId ? `<button type="button" class="toggle-pill" data-open-lab="${item.theatreId}">Try lab →</button>` : ""}
            </div>
            <h3>${item.title}</h3>
            <p>${item.summary}</p>
            <div class="catalog-proof">${item.proof}</div>
            <div class="catalog-links">
              ${item.theatreId === "delimitation" ? '<a class="mini-link" href="#lab-boundaries">How we draw boundaries →</a>' : ""}
              ${item.id === "gender-inequality-research" ? '<a class="mini-link" href="#right-feminist-dpi">Try the DPI model →</a>' : ""}
              ${item.links
                .map((l) =>
                  l.url.startsWith("#")
                    ? `<a class="mini-link" href="${l.url}">${l.label}</a>`
                    : `<a class="mini-link" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label}</a>`,
                )
                .join("")}
            </div>
          </article>
        `,
      )
      .join("");

    grid.querySelectorAll("[data-open-lab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTheatre(btn.dataset.openLab);
        document.getElementById("labs")?.scrollIntoView();
      });
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeCategory = tab.dataset.cat;
      render();
    });
  });
  const clear = () => {
    activeCategory = "all";
    search.value = "";
    render();
  };
  reset.onclick = () => {
    clear();
    search.focus();
  };
  const reveal = () => {
    const id = location.hash.slice(1);
    if (!id.startsWith("work-")) return;
    if (!document.getElementById(id)) clear();
    document.getElementById(id)?.focus({ preventScroll: true });
    document.getElementById(id)?.scrollIntoView();
  };
  window.addEventListener("hashchange", reveal);
  search.addEventListener("input", render);
  render();
  reveal();
  return clear;
}

function initCommandPalette(switchTheatre, clearFilters, libraryApi, marimoRunner, geoLibreRunner) {
  const backdrop = document.getElementById("cmd-backdrop");
  const input = document.getElementById("cmd-input");
  const results = document.getElementById("cmd-results");
  const openBtn = document.getElementById("cmd-open-btn");

  function jump(hash) {
    // Make filtered-out targets available before the browser resolves the fragment.
    if (hash.startsWith("#work-") && !document.getElementById(hash.slice(1))) clearFilters();
    if (location.hash !== hash) location.hash = hash;
    else document.getElementById(hash.slice(1))?.scrollIntoView();
  }
  const entries = [
    {
      title: "Living Notebook: Writings, Research, Books & Editable Python Labs",
      sub: "Ongoing commentary, reading recommendations, RSS feed, and Marimo WASM workspaces",
      action: () => {
        window.location.href = "./notebook.html";
      },
    },
    {
      title: "Full Profile: Who I Am, Convictions, Experience & Publications",
      sub: "Social Architecture, CoRE Stack, DIU, open systems, publications & study",
      action: () => {
        window.location.href = "./profile.html";
      },
    },
    {
      title: "Open GIS Plugins Showcase: CoRE Stack Explorer for GeoLibre & QGIS (Animations)",
      sub: "Watch 6 live clips of 60 FPS GPU water flow, 3D groundwater skylines, QGIS C++ river flow, MWS gates, and seasonal ponds",
      keywords: "geolibre qgis plugin corestack digipin animations 3d water flow raindrop lulc swipe dpr",
      action: () => jump("#gis-plugins-lab"),
    },
    {
      title: "Launch GeoLibre With CoRE Stack Explorer v0.5.0 & DIGIPIN Pre-Wired",
      sub: "Opens the preloaded browser GIS with both official plugins ready (click Trust once on first visit)",
      keywords: "geolibre plugin corestack digipin 643 blocks stac 3d water balance",
      action: () => geoLibreRunner && geoLibreRunner.open("plugins-suite"),
    },
    {
      title: "CoRE Stack Explorer for QGIS (Official QGIS Plugins Portal)",
      sub: "Zero-dependency PyQGIS plugin for QGIS 3.28+ & 4.x across 720+ Indian blocks with 10 Processing algorithms",
      keywords: "qgis plugin corestack pyqgis processing toolbox temporal controller d8 runoff",
      action: () => jump("#work-qgis-plugin-corestack"),
    },
    {
      title: "GeoLibre GIS Workspace: Open Your Own Maps in the Browser",
      sub: "Separate preloaded browser GIS — drop GeoJSON, Shapefile, GeoPackage, GeoParquet, CSV, or GeoTIFF",
      keywords: "geolibre gis map qgis shapefile geojson geopackage geotiff cog pmtiles corestack",
      action: () => geoLibreRunner && geoLibreRunner.open("workspace"),
    },
    {
      title: "GeoLibre GIS: Load India Open Delimitation (All 36 States & UTs)",
      sub: "Inspect and restyle the 36-state boundary dataset directly inside GeoLibre",
      keywords: "geolibre gis india 36 states delimitation boundaries geojson",
      action: () => geoLibreRunner && geoLibreRunner.open("india-36"),
    },
    {
      title: "GeoLibre GIS: Load Active State Assembly & Lok Sabha Seats",
      sub: "Open the active Delimitation state (or Himachal Pradesh) with rivers and seat attributes",
      keywords: "geolibre gis himachal state assembly parliament seats delimitation",
      action: () => geoLibreRunner && geoLibreRunner.open("delim-state"),
    },
    {
      title: "GeoLibre GIS: Load CoRE Stack Sample Block (Jamui, Bihar)",
      sub: "Load live public CoRE Stack micro-watersheds and stream drainage into GeoLibre",
      keywords: "geolibre gis corestack watershed drainage jamui bihar stac wfs",
      action: () => geoLibreRunner && geoLibreRunner.open("corestack-jamui"),
    },
    ...Object.entries(MARIMO_NOTEBOOKS)
      .filter(([, meta]) => meta.mode === "app")
      .map(([slug, meta]) => ({
        title: `Interactive App: ${meta.title}`,
        sub: "Runs directly in your browser — click Edit Python Code inside the app any time",
        keywords: `marimo wasm python app code ${slug} ${meta.codeSlug}`,
        action: () => marimoRunner && marimoRunner.open(slug),
      })),
    {
      title: "India Open Delimitation · What is a constituency?",
      sub: "Two villages, a shared market and a map of Himachal Pradesh",
      action: () => {
        switchTheatre("delimitation");
        document.getElementById("labs")?.scrollIntoView();
      },
    },
    {
      title: "India Open Delimitation · How we draw boundaries",
      sub: "Watch open rules generate verified Assembly and Lok Sabha maps across all 36 States & Union Territories.",
      action: () => {
        switchTheatre("boundaries");
        document.getElementById("labs")?.scrollIntoView();
      },
    },
    {
      title: "Lab 2: Discourse Audit (3.28M Records)",
      sub: "Compare language, seats and representation in public debates",
      action: () => {
        switchTheatre("discourse");
        document.getElementById("labs")?.scrollIntoView();
      },
    },
    {
      title: "Lab 3: Form20Former v2 (india-boothresults)",
      sub: "Check a real booth total and try changing the sample votes",
      action: () => {
        switchTheatre("form20");
        document.getElementById("labs")?.scrollIntoView();
      },
    },
    {
      title: "Lab 4: india-erolls-unroll",
      sub: "Read electoral roll cover sheets in English, Hindi and Gujarati",
      action: () => {
        switchTheatre("unroll");
        document.getElementById("labs")?.scrollIntoView();
      },
    },
    {
      title: "Lab 5: CoRE Stack Village Atlas (5 parts)",
      sub: "Follow water, compare services and explore Mission Antyodaya and livestock data",
      action: () => {
        switchTheatre("corestack");
        document.getElementById("labs")?.scrollIntoView();
      },
    },
    {
      title: "Musings & Side Notes: Right to Information & Public Information Tax",
      sub: "Estimate the cost of reading the same pages twice, or browse writing and reading logs",
      action: () => {
        window.location.href = "./musings.html";
      },
    },
    {
      title: "Expanded Human Rights: Full Preamble & 7 Living-Rights Animations",
      sub: "Book in development — full verbatim Preamble, 5 principles, eRTM/eRTI/eRTF/eRTV, NYAY & DPI",
      action: () => {
        location.hash = "#social-architecture";
      },
    },
    ...SOCIAL_ARCHITECTURE_CARDS.map((c) => ({
      title: c.title,
      sub: c.body,
      action: () => jump("#right-" + c.animId),
    })),
    ...CATALOG_ITEMS.map((item) => ({
      title: item.title,
      sub: `${item.badge} · ${item.proof}`,
      keywords: searchable(item),
      action: () => jump("#work-" + item.id),
    })),
    ...TIMELINE_ENTRIES.map((t, i) => ({
      title: `${t.period} · ${t.role}`,
      sub: t.org,
      keywords: t.points.join(" "),
      action: () => {
        document.querySelector("#journey-" + i + " details").open = true;
        jump("#journey-" + i);
      },
    })),
    ...(libraryApi ? libraryApi.getCommandEntries() : []),
  ];

  const renderList = (query) => {
    const q = (query || "").trim();
    const hits = entries
      .map((e) => ({ e, sc: fuzzyTextScore(q, [e.title, e.sub, e.keywords].join(" ")) }))
      .filter((r) => r.sc > 0)
      .sort((a, b) => (q ? b.sc - a.sc : 0))
      .map((r) => r.e);
    results.innerHTML = "";
    if (!hits.length) results.textContent = "No matches. Try a place, subject or project name.";
    results.scrollTop = 0;
    hits.forEach((hit) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-item";
      btn.innerHTML = `<span class="cmd-item-title">${hit.title}</span><span class="cmd-item-sub">${hit.sub}</span>`;
      btn.addEventListener("click", () => {
        close();
        hit.action();
      });
      results.appendChild(btn);
    });
  };

  let opener;
  const open = () => {
    opener = document.activeElement;
    backdrop.classList.add("open");
    input.value = "";
    renderList("");
    input.focus();
  };
  const close = () => {
    backdrop.classList.remove("open");
    opener?.focus({ preventScroll: true });
  };
  document.getElementById("cmd-close").onclick = close;
  backdrop.addEventListener("keydown", (e) => {
    const items = [...results.querySelectorAll("button")];
    if (e.key === "Enter" && e.target === input) {
      e.preventDefault();
      items[0]?.click();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const targets = [input, ...items];
      const next = targets.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
      targets[(next + targets.length) % targets.length].focus();
    }
    if (e.key === "Tab") {
      const last = items.at(-1) || document.getElementById("cmd-close");
      if (e.shiftKey && e.target === input) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault();
        input.focus();
      }
    }
  });

  openBtn.addEventListener("click", open);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  input.addEventListener("input", () => renderList(input.value));
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop.classList.contains("open")) close();
      else open();
    } else if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
      e.preventDefault();
      open();
    } else if (e.key === "Escape" && backdrop.classList.contains("open")) {
      close();
    }
  });
}

function initLightbox() {
  const backdrop = document.getElementById("lightbox-backdrop");
  const img = document.getElementById("lightbox-img");
  const title = document.getElementById("lightbox-title");
  const caption = document.getElementById("lightbox-caption");
  const closeBtn = document.getElementById("lightbox-close");
  if (!backdrop || !img || !title || !caption || !closeBtn) return;

  let opener;
  const open = (btn) => {
    opener = btn;
    img.src = btn.dataset.lightboxSrc || "";
    img.alt = btn.dataset.lightboxTitle || "Forensic evidence plate";
    title.textContent = btn.dataset.lightboxTitle || "Forensic Evidence Plate";
    caption.textContent = btn.dataset.lightboxCaption || "";
    backdrop.classList.add("open");
    closeBtn.focus();
  };
  const close = () => {
    backdrop.classList.remove("open");
    opener?.focus({ preventScroll: true });
  };

  document.addEventListener("click", (e) => {
    const trigger = e.target && e.target.closest ? e.target.closest("[data-lightbox-src]") : null;
    if (trigger) open(trigger);
  });
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdrop.classList.contains("open")) close();
  });
}

function initActiveNavObserver() {
  const links = [...document.querySelectorAll('.nav-link[href^="#"]')];
  const sections = links.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
        }
      }
    },
    { rootMargin: "-35% 0px -55% 0px" },
  );
  sections.forEach((s) => io.observe(s));
}

async function initPromotedNotebookStrip() {
  const host = document.getElementById("promoted-notebook-strip");
  if (!host) return;
  try {
    const res = await fetch("./data/writings_feed.json");
    if (!res.ok) return;
    const data = await res.json();
    const promoted = (data.entries || []).filter((e) => (e.promote_to || []).includes("home")).slice(0, 3);
    if (!promoted.length) return;
    host.hidden = false;
    host.innerHTML = `
      <div class="promoted-head">
        <div>
          <span class="badge emerald">From the Living Notebook</span>
          <strong>Recent writings, research notes &amp; interactive browser apps</strong>
        </div>
        <a class="mini-link" href="./notebook.html">Open full Notebook &amp; RSS →</a>
      </div>
      <div class="promoted-grid">
        ${promoted
          .map(
            (e) => `
          <article class="promoted-item">
            <div class="promoted-item-meta">${e.kind_label} · ${e.date}</div>
            <h4><a href="./notebook.html#entry-${e.slug}">${e.title}</a></h4>
            <p>${e.summary}</p>
            <div class="promoted-item-actions">
              <a class="mini-link" href="./notebook.html#entry-${e.slug}">Read note →</a>
              ${e.marimo_slug ? `<button type="button" class="mini-link" data-open-marimo="${e.marimo_slug}">Launch App ↗</button>` : ""}
            </div>
          </article>`,
          )
          .join("")}
      </div>
    `;
  } catch (_err) {
    // Optional progressive enhancement; stay silent if feed is absent.
  }
}

function initPluginsShowcase() {
  const video = document.getElementById("plugin-showcase-video");
  const caption = document.getElementById("plugin-showcase-caption");
  const toggleBtn = document.getElementById("plugin-video-toggle");
  const buttons = [...document.querySelectorAll("[data-plugin-clip]")];
  if (!video || !caption || !toggleBtn || !buttons.length) return;

  const CLIPS = [
    {
      src: "./assets/plugins/geolibre_60fps_water_flow.mp4",
      poster: "./assets/plugins/geolibre_raindrop_poster.webp",
      html: "<strong>GeoLibre Plugin (v0.5.0) — 60 FPS GPU Water Flow &amp; Raindrop Profile:</strong> Animated water currents along Strahler stream networks paired with a hover-synced DEM D8 raindrop elevation profile.",
    },
    {
      src: "./assets/plugins/geolibre_3d_deltag_extrusion.mp4",
      poster: "./assets/plugins/geolibre_3d_deltag_poster.webp",
      html: "<strong>GeoLibre Plugin (v0.5.0) — 3D Groundwater Balance (DeltaG) Skyline:</strong> Fortnightly 3D extruded micro-watershed groundwater recharge versus extraction across an agricultural year.",
    },
    {
      src: "./assets/plugins/geolibre_lulc_swipe_compare.mp4",
      poster: "./assets/plugins/geolibre_lulc_swipe_poster.webp",
      html: "<strong>GeoLibre Plugin (v0.5.0) — 2017 vs 2024 Land-Use Split-Swipe:</strong> One-click side-by-side comparison of 10 m cropping and land-cover transitions across eight years.",
    },
    {
      src: "./assets/plugins/qgis_rivers_canals_flow.mp4",
      poster: "",
      html: "<strong>QGIS Plugin (v0.4.2) — Native C++ Rivers, Canals &amp; Streams Flow:</strong> Live downhill water-flow arrows overlaid on CLART recharge layers across QGIS 3.28+ and QGIS 4.x.",
    },
    {
      src: "./assets/plugins/qgis_mws_inflow_outflow.mp4",
      poster: "",
      html: "<strong>QGIS Plugin (v0.4.2) — Watershed Inflow &amp; Outflow Gates:</strong> Click any micro-watershed to highlight upstream entry points, downstream outlet gates, and D8 terrain flow corridors.",
    },
    {
      src: "./assets/plugins/qgis_waterbodies_seasons.mp4",
      poster: "",
      html: "<strong>QGIS Plugin (v0.4.2) — Kharif, Rabi &amp; Zaid Surface Waterbodies:</strong> Temporal Controller playback tracking seasonal pond storage alongside 9-year cropping intensity trends.",
    },
  ];

  const reducedMotion =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let userPaused = reducedMotion;

  const syncToggle = (playing) => {
    toggleBtn.setAttribute("aria-pressed", String(playing));
    toggleBtn.textContent = playing ? "Pause" : "Play";
  };

  const tryPlay = () => {
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => syncToggle(true)).catch(() => syncToggle(false));
    } else {
      syncToggle(!video.paused);
    }
  };

  const selectClip = (idx, autoStart = true) => {
    const clip = CLIPS[idx] || CLIPS[0];
    buttons.forEach((b, i) => {
      const active = i === idx;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    if (video.getAttribute("src") !== clip.src) {
      video.setAttribute("src", clip.src);
      if (clip.poster) video.setAttribute("poster", clip.poster);
      else video.removeAttribute("poster");
      video.load();
    }
    caption.innerHTML = clip.html;
    if (autoStart && !userPaused) {
      tryPlay();
    } else {
      video.pause();
      syncToggle(false);
    }
  };

  buttons.forEach((btn, idx) => {
    btn.addEventListener("click", () => selectClip(idx, true));
  });

  toggleBtn.addEventListener("click", () => {
    if (video.paused) {
      userPaused = false;
      tryPlay();
    } else {
      userPaused = true;
      video.pause();
      syncToggle(false);
    }
  });

  video.addEventListener("play", () => syncToggle(true));
  video.addEventListener("pause", () => syncToggle(false));

  if (!reducedMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !userPaused) tryPlay();
          else if (!entry.isIntersecting && !video.paused) video.pause();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(video);
  }

  selectClip(0, false);
}

async function boot() {
  let libraryApi = null;
  initTheme();
  initMobileMenu();
  initHeroCanvas();
  const marimoRunner = initMarimoRunner();
  const geoLibreRunner = initGeoLibreRunner();
  initPluginsShowcase();
  initEpistemology(() => libraryApi);
  initLightbox();
  initSocialArchitectureAndTimeline();
  initActiveNavObserver();
  initPromotedNotebookStrip();
  document.querySelectorAll('[role="tablist"]').forEach(group=>{
    group.addEventListener("keydown", e=>{
      const tabs = [...group.querySelectorAll('[role="tab"]')];
      const i = tabs.indexOf(e.target);
      if (i < 0) return;
      const next = {ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1}[e.key];
      if (typeof next !== "number") return;
      e.preventDefault();
      const tab = tabs[(next+tabs.length)%tabs.length];
      tab.focus();
      tab.click();
    });
  });

  const res = await fetch("./data/portfolio_benchmarks.json");
  if (!res.ok) throw new Error(`Failed to load portfolio benchmarks (${res.status})`);
  const benchmarks = await res.json();

  const theatres = {
    delimitation: createDelimitationTheatre(benchmarks),
    boundaries: createBoundaryTheatre(benchmarks),
    discourse: createDiscourseTheatre(benchmarks),
    form20: createForm20Theatre(benchmarks),
    unroll: createUnrollTheatre(benchmarks),
    corestack: createCoreStackTheatre(benchmarks),
  };

  const controller = new StageController({
    canvas: document.getElementById("theatre-canvas"),
    actBadge: document.getElementById("theatre-act-badge"),
    formula: document.getElementById("theatre-formula"),
    narration: document.getElementById("theatre-narration"),
    scrubber: document.getElementById("theatre-scrubber"),
    playBtn: document.getElementById("theatre-play"),
    speedBtn: document.getElementById("theatre-speed"),
    actPills: document.getElementById("theatre-act-pills"),
    sandbox: document.getElementById("theatre-sandbox"),
    evidence: document.getElementById("theatre-evidence"),
    title: document.getElementById("theatre-title"),
    subtitle: document.getElementById("theatre-subtitle"),
    links: document.getElementById("theatre-links"),
  });

  document.getElementById("theatre-prev").addEventListener("click", () => controller.stepAct(-1));
  document.getElementById("theatre-replay").addEventListener("click", () => {
    controller.goToAct(controller.actIndex, 0);
    controller.setPlaying(true);
  });
  document.getElementById("theatre-next").addEventListener("click", () => controller.stepAct(1));

  const tabBtns = document.querySelectorAll(".theatre-tab");
  const parts = document.getElementById("delimitation-tabs");
  const panel = document.getElementById("lab-content");
  const partBtns = parts.querySelectorAll("[data-part]");
  const switchTheatre = (id, updateHash = true) => {
    const target = theatres[id] ? id : "delimitation";
    const project = target === "boundaries" ? "delimitation" : target;
    parts.hidden = project !== "delimitation";
    if (parts.hidden) {
      panel.removeAttribute("role");
      panel.removeAttribute("aria-labelledby");
    } else {
      panel.setAttribute("role", "tabpanel");
      partBtns.forEach((btn) => {
        const active = btn.dataset.part === target;
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
        if (active) panel.setAttribute("aria-labelledby", btn.id);
      });
    }
    tabBtns.forEach((btn) => {
      const isAct = btn.dataset.theatre === project;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
      const actionEl = btn.querySelector(".theatre-tab-action");
      if (actionEl) actionEl.textContent = isAct ? "● Active" : "Open ▶";
    });
    controller.mount(theatres[target]);
    if (updateHash) history.replaceState(null, "", "#lab-" + target);
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTheatre(btn.dataset.theatre));
  });

  partBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.part !== controller.theatre.id) switchTheatre(btn.dataset.part);
    });
  });

  function routeLab() {
    const match = location.hash.match(/^#lab-(delimitation|boundaries|discourse|form20|unroll|corestack)$/);
    if (!match) return false;
    switchTheatre(match[1], false);
    document.getElementById("labs")?.scrollIntoView();
    return true;
  }
  if (!routeLab()) switchTheatre("delimitation", false);
  window.addEventListener("hashchange", routeLab);
  const clearFilters = initCatalog(switchTheatre);
  libraryApi = await initLibrary();
  initCommandPalette(switchTheatre, clearFilters, libraryApi, marimoRunner, geoLibreRunner);
  if (
    location.hash &&
    !location.hash.startsWith("#lab-") &&
    !location.hash.startsWith("#concept-") &&
    !["#concepts", "#books", "#courses", "#synthesis-arc", "#geolibre"].includes(location.hash)
  ) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
}

boot().catch((err) => {
  console.error("Portfolio initialization failed:", err);
  const el = document.getElementById("theatre-narration");
  if (el) el.textContent = `Interactive dataset failed to load: ${err.message}`;
});
