import { initGeoLibreRunner } from "./geolibre-runner.js";

/**
 * Standalone Profile page script:
 * - Synced Dark/Light theme toggle
 * - Responsive mobile navigation drawer
 * - Active in-page section indicator
 * - Interactive capability-domain lens highlighting pillars, roles, and systems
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

function initActiveNavObserver() {
  const links = [...document.querySelectorAll('.nav-link[href^="#"]')];
  const sections = links.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
        }
      }
    },
    { rootMargin: "-30% 0px -60% 0px" },
  );
  sections.forEach((s) => io.observe(s));
}

function initDomainLens() {
  const buttons = [...document.querySelectorAll("[data-domain-filter]")];
  const cards = [...document.querySelectorAll("[data-domains]")];
  const statusEl = document.getElementById("profile-filter-status");
  if (!buttons.length || !cards.length) return;

  const LABELS = {
    all: "all 4 pillars, 5 experience blocks, and 6 flagship systems",
    policy: "Policy & Mechanism Design",
    "frugal-ai": "Frugal & Verifiable AI",
    geospatial: "Geospatial, EO & Climate",
    institutions: "Institution Building & Systems",
  };

  const applyFilter = (domain) => {
    buttons.forEach((btn) => {
      const active = btn.dataset.domainFilter === domain;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    let matchedPillars = 0;
    let matchedRoles = 0;
    let matchedSystems = 0;

    cards.forEach((card) => {
      const domains = (card.dataset.domains || "").split(/\s+/).filter(Boolean);
      const isMatch = domain === "all" || domains.includes(domain);
      card.classList.toggle("is-dimmed", !isMatch);
      card.classList.toggle("is-highlighted", domain !== "all" && isMatch);
      if (isMatch) {
        if (card.classList.contains("pillar-card")) matchedPillars += 1;
        else if (card.classList.contains("role-card")) matchedRoles += 1;
        else if (card.classList.contains("system-card")) matchedSystems += 1;
      }
    });

    if (statusEl) {
      if (domain === "all") {
        statusEl.textContent = `Showing ${LABELS.all}`;
      } else {
        statusEl.textContent = `Highlighting ${LABELS[domain]}: ${matchedPillars} pillar · ${matchedRoles} experience entries · ${matchedSystems} flagship systems`;
      }
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => applyFilter(btn.dataset.domainFilter || "all"));
  });

  applyFilter("all");
}

initTheme();
initMobileMenu();
initActiveNavObserver();
initDomainLens();
initGeoLibreRunner();
