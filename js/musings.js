/**
 * Musings companion page script:
 * - Synced Dark/Light theme toggle
 * - Responsive mobile menu drawer
 * - Interactive Public Information Tax Waste Estimator
 * - Interactive 12-Essay & 4-Layer Reading Map Workbench
 */

import { mountConceptWorkbench } from "./concept-demos.js";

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
  if (!revEl || !teamsEl || !revVal || !teamsVal || !outEl) return;

  const update = () => {
    const revs = Number(revEl.value);
    const teams = Number(teamsEl.value);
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
