/**
 * Musings companion page script:
 * - Synced Dark/Light theme toggle
 * - Responsive mobile menu drawer
 * - Interactive Public Information Tax Waste Estimator
 * - Interactive 12-Essay & 4-Layer Reading Map Workbench
 */

import { mountConceptWorkbench } from "./concept-demos.js";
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
      dist: 14.0,
      target: [0, 0.9, 0],
      fov: 35,
    });
    stage.floorGrid(10.6, 5.8, 0, "#78daff", 8);

    const stepX = 9.0 / Math.max(1, curTeams);
    const stepZ = 4.6 / Math.max(1, curRevs);
    const bw = Math.min(0.68, stepX * 0.74);
    const bd = Math.min(0.68, stepZ * 0.74);

    for (let r = 0; r < curRevs; r++) {
      const z = -2.3 + (r + 0.5) * stepZ;
      for (let t = 0; t < curTeams; t++) {
        const x = -4.5 + (t + 0.5) * stepX;
        const shared = t === 0;
        const bh = shared ? 0.55 : 1.35 + ((t % 4) * 0.14 + (r / Math.max(1, curRevs)) * 0.45);
        stage.box3D(x, bh * 0.5, z, bw, bh, bd, shared ? mint : red);
      }
    }

    const res = stage.flush();
    const extra = curRevs * (curTeams - 1);
    const small = w < 420;
    const [sx, sy] = res.project(-4.5 + stepX * 0.5, 1.05, 0);
    text(ctx3d, `${curRevs} shared`, sx, Math.max(22, sy), small ? 9.5 : 11, mint, 92, "center", "mono");
    if (extra > 0) {
      const [ex, ey] = res.project(0.8, 2.35, 0);
      text(ctx3d, `${extra} avoidable (${(extra * 8).toLocaleString("en-IN")} TB)`, ex, Math.max(22, ey), small ? 9.5 : 11, red, 180, "center", "mono");
    } else {
      text(ctx3d, "Zero duplicate PDF scans", w / 2, 22, 11, mint);
    }
    text(ctx3d, `${curRevs} rev × ${curTeams} ${curTeams === 1 ? "team" : "teams"}`, w - 12, h - 12, 9.5, dim, 120, "right", "mono");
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
initPublicInfoTaxCalculator();
initMusingsWorkbench();
