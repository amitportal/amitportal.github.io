/**
 * Musings companion page script:
 * - Synced Dark/Light theme toggle
 * - Responsive mobile menu drawer
 * - Interactive Public Information Tax Waste Estimator
 * - Interactive 12-Essay & 4-Layer Reading Map Workbench
 */

import { mountConceptWorkbench } from "./concept-demos.js";
import { initGeoLibreRunner } from "./geolibre-runner.js";
import { initMarimoRunner } from "./marimo-runner.js";
import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "./portfolio-3d.js";
import { dim, ink, mint, red, text } from "./theatres/story.js";

function initTheme() {
  const saved = localStorage.getItem("amitportal-theme");
  if (saved === "light") document.documentElement.setAttribute("data-theme", "light");
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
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

function initPublicInfoTaxCalculator() {
  const revEl = document.getElementById("tax-revisions");
  const teamsEl = document.getElementById("tax-teams");
  const revVal = document.getElementById("tax-revisions-val");
  const teamsVal = document.getElementById("tax-teams-val");
  const outEl = document.getElementById("tax-outputs");
  const canvas3d = document.getElementById("tax-3d-canvas");
  if (!revEl || !teamsEl || !revVal || !teamsVal || !outEl) return;

  const ctx3d = canvas3d && canvas3d.getContext ? canvas3d.getContext("2d") : null;
  const orbit = createOrbitState({ yaw: -0.46, pitch: 0.56, minPitch: 0.24, maxPitch: 1.46 });
  let curRevs = Number(revEl.value) || 5;
  let curTeams = Number(teamsEl.value) || 10;

  const paint3D = () => {
    if (!canvas3d || !ctx3d) return;
    const rect = canvas3d.getBoundingClientRect ? canvas3d.getBoundingClientRect() : { width: 0, height: 0 };
    const w = rect.width >= 40 ? rect.width : 520;
    const h = rect.height >= 40 ? rect.height : 228;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas3d.width !== Math.round(w * dpr) || canvas3d.height !== Math.round(h * dpr)) {
      canvas3d.width = Math.round(w * dpr);
      canvas3d.height = Math.round(h * dpr);
    }
    if (typeof ctx3d.setTransform === "function") ctx3d.setTransform(dpr, 0, 0, dpr, 0, 0);

    const g = ctx3d.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.54, Math.max(w, h) * 0.78);
    g.addColorStop(0, "#163549");
    g.addColorStop(0.65, "#0b1e33");
    g.addColorStop(1, "#06101f");
    ctx3d.fillStyle = g;
    ctx3d.fillRect(0, 0, w, h);

    const stage = beginStage3D(ctx3d, w, h, {
      yaw: orbit.yaw,
      pitch: orbit.pitch,
      dist: 13.8,
      target: [0, 0.85, 0],
      fov: 35,
    });
    stage.floorGrid(10.6, 5.4, 0, "#78daff", 8);

    // Every single pass reads the exact same 20 crore pages (8 TB) -> strict 1:1 unit slab volume!
    const unitH = 0.24;
    const slabGap = 0.035;
    // Left column (x = -3.4): Shared Commons stack (1 pass per revision = curRevs unit slabs)
    for (let r = 0; r < curRevs; r++) {
      const sy = r * (unitH + slabGap) + unitH * 0.5;
      stage.box3D(-3.4, sy, 0, 1.35, unitH, 1.35, mint);
    }

    // Right grid (x = -1.3 .. +4.3): Avoidable duplicate stacks ((curTeams - 1) columns, each curRevs unit slabs tall)
    const dupTeams = Math.max(0, curTeams - 1);
    if (dupTeams > 0) {
      const cols = Math.min(dupTeams, 10);
      const rowsZ = Math.ceil(dupTeams / cols);
      const stepX = 5.8 / Math.max(1, cols);
      const stepZ = 3.4 / Math.max(1, rowsZ);
      const bw = Math.min(0.52, stepX * 0.78);
      const bd = Math.min(0.95, stepZ * 0.78);
      for (let d = 0; d < dupTeams; d++) {
        const cIdx = d % cols;
        const rIdx = Math.floor(d / cols);
        const x = -1.35 + (cIdx + 0.5) * stepX;
        const z = rowsZ === 1 ? 0 : -1.5 + (rIdx + 0.5) * stepZ;
        for (let r = 0; r < curRevs; r++) {
          const sy = r * (unitH + slabGap) + unitH * 0.5;
          stage.box3D(x, sy, z, bw, unitH, bd, red);
        }
      }
    }

    const res = stage.flush();
    const extra = curRevs * dupTeams;
    const small = w < 420;
    const sharedTop = curRevs * (unitH + slabGap) + 0.28;
    const [sx, sy] = res.project(-3.4, sharedTop, 0);
    text(ctx3d, `Shared: ${curRevs} (${curRevs * 8} TB)`, sx, Math.max(22, sy), small ? 9.5 : 11, mint, 130, "center", "mono");
    if (extra > 0) {
      const [ex, ey] = res.project(1.55, sharedTop + 0.22, 0);
      text(ctx3d, `Avoidable: ${extra} (${(extra * 8).toLocaleString("en-IN")} TB · ${dupTeams}× waste)`, ex, Math.max(22, ey), small ? 9.5 : 11, red, 230, "center", "mono");
    } else {
      text(ctx3d, "1 team = zero duplicate PDF scans", w * 0.62, h * 0.48, 11.5, mint);
    }
    text(ctx3d, `1 slab = 1 pass (20 Cr pages · 8 TB)`, w - 12, h - 12, 9.5, dim, 220, "right", "mono");
  };

  if (canvas3d) {
    bindOrbitDrag(canvas3d, orbit, paint3D);
    onPortfolio3DReady(paint3D);
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(paint3D).observe(canvas3d);
    }
  }

  const update = () => {
    const revs = Number(revEl.value);
    const teams = Number(teamsEl.value);
    curRevs = revs;
    curTeams = teams;
    revVal.textContent = revs + (revs === 1 ? " revision" : " revisions");
    teamsVal.textContent = teams + (teams === 1 ? " team" : " teams");
    const total = revs * teams;
    const extra = total - revs;
    document.getElementById("tax-counts").textContent =
      total + " independent " + (total === 1 ? "pass" : "passes") + " · " + revs +
      " shared · " + extra + " avoidable";
    const matrix = document.getElementById("tax-matrix");
    matrix.style.gridTemplateColumns = "repeat(20, 1fr)";
    matrix.replaceChildren(...Array.from({length:total}, (_, i) => {
      const tile = document.createElement("span");
      tile.style.gridColumn = String(1 + i % teams);
      tile.style.gridRow = String(1 + Math.floor(i / teams));
      if (i % teams === 0) tile.className = "shared";
      return tile;
    }));
    const amount = n => Number(n.toFixed(2)).toLocaleString("en-IN");
    const range = (low, high) => extra ? amount(extra*low) + "–" + amount(extra*high) : "0";
    outEl.innerHTML = `
      <div class="tax-stat">
        <div class="val">${amount(extra * 20)} crore</div>
        <div class="lbl">Repeated page reads</div>
      </div>
      <div class="tax-stat">
        <div class="val">₹${range(.4,1.6)} Cr</div>
        <div class="lbl">Extra processing fees</div>
      </div>
      <div class="tax-stat">
        <div class="val">${range(.04,.12)} GWh</div>
        <div class="lbl">Extra electricity · about ${amount(extra * 56)} tonnes of CO₂</div>
      </div>
      <div class="tax-stat">
        <div class="val">${amount(extra * 8)} TB</div>
        <div class="lbl">Extra PDF copies if every team stores its own scans</div>
      </div>
    `;
    paint3D();
  };

  revEl.addEventListener("input", update);
  teamsEl.addEventListener("input", update);
  update();
}

function initMusingsWorkbench() {
  const host = document.getElementById("musings-workbench");
  if (!host) return;
  fetch("./data/commons_archive.json")
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((archive) => {
      mountConceptWorkbench(host, {
        archive,
        mode: "full",
        initialId: "reimagining-instant-delivery-economy-and-infrastructure-futuristic-ideas",
        onOpenConcept: (slug) => {
          window.location.href = `./index.html#concept-${slug}`;
        },
        onFilterLibrary: (tab) => {
          const hash = tab === "arc" ? "synthesis-arc" : tab;
          window.location.href = `./index.html#${hash}`;
        },
        onJumpAnchor: (href) => {
          if (href) window.location.href = `./index.html${href}`;
        },
      });
    })
    .catch((err) => {
      host.innerHTML = `<p class="lib-empty">Could not load interactive essay models (${err.message}).</p>`;
    });
}

initTheme();
initMobileMenu();
initMarimoRunner();
initGeoLibreRunner();
initPublicInfoTaxCalculator();
initMusingsWorkbench();
