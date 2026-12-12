/**
 * Musings companion page script:
 * - Synced Dark/Light theme toggle
 * - Responsive mobile menu drawer
 * - Interactive Public Information Tax Waste Estimator
 */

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
    revVal.textContent = `${revs} national revisions`;
    teamsVal.textContent = `${teams} siloed teams`;

    const pagesBillions = (revs * teams * 0.2).toFixed(1);
    const flashCroreLow = Math.round(revs * teams * 0.4);
    const flashCroreHigh = Math.round(revs * teams * 1.6);
    const gwhLow = (revs * teams * 0.04).toFixed(1);
    const gwhHigh = (revs * teams * 0.12).toFixed(1);
    const co2Tonnes = Math.round(revs * teams * 56);
    const pdfTb = Math.round(revs * teams * 8);

    outEl.innerHTML = `
      <div class="tax-stat">
        <div class="val">₹${flashCroreLow}–${flashCroreHigh} Cr</div>
        <div class="lbl">Redundant Flash-class VLM fees (${pagesBillions}B page parses)</div>
      </div>
      <div class="tax-stat">
        <div class="val">${gwhLow}–${gwhHigh} GWh</div>
        <div class="lbl">Avoidable electricity (~${co2Tonnes.toLocaleString()} tonnes CO₂)</div>
      </div>
      <div class="tax-stat">
        <div class="val">${pdfTb} TB</div>
        <div class="lbl">Duplicated scanned image-PDF bloat across silos</div>
      </div>
      <div class="tax-stat good">
        <div class="val">&lt;50 GB</div>
        <div class="lbl">Clean native Parquet/CSV export (99.9% savings)</div>
      </div>
    `;
  };

  revEl.addEventListener("input", update);
  teamsEl.addEventListener("input", update);
  update();
}

initTheme();
initMobileMenu();
initPublicInfoTaxCalculator();
