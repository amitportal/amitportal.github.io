/**
 * Main portfolio application bootstrapper:
 * - Hero 4-Layer Epistemological Coupling Canvas
 * - Dual Theme Toggle (Dark Obsidian default + Archival Light) + Mobile Menu Drawer
 * - 5 Flagship 3Blue1Brown Interactive Labs (with real ECI scans embedded in Form20Former)
 * - 7 Living-Rights Animations & Full Preamble
 * - Filterable & Searchable Public Works Catalog + Cmd+K Command Palette
 */

import {
  CATALOG_ITEMS,
  EPISTEMOLOGY_LAYERS,
  SOCIAL_ARCHITECTURE_CARDS,
  TIMELINE_ENTRIES,
} from "./catalog-data.js";
import { initLivingRightsAnimations } from "./living-rights-animations.js";
import { PALETTE, StageController, drawGlowCircle, drawGrid } from "./stage-engine.js";
import { createCoreStackTheatre } from "./theatres/corestack.js";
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

function initHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const layers = [
    { name: "IV · Normative Non-Domination", color: PALETTE.emerald, yFrac: 0.18 },
    { name: "III · Political Economy & Commons", color: PALETTE.gold, yFrac: 0.40 },
    { name: "II · Cognitive Architecture", color: PALETTE.violet, yFrac: 0.62 },
    { name: "I · Physics & Conservation Laws", color: PALETTE.cyan, yFrac: 0.84 },
  ];

  const nodes = [];
  layers.forEach((l, li) => {
    for (let i = 0; i < 6; i += 1) {
      nodes.push({
        li,
        baseX: 0.12 + i * 0.152,
        baseY: l.yFrac,
        phase: li * 1.4 + i * 0.9,
        color: l.color,
      });
    }
  });

  let w = 480;
  let h = 360;
  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(260, rect.width);
    h = canvas.clientHeight || 360;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  let visible = true;

  let t = 0;
  const render = () => {
    drawGrid(ctx, w, h, 32);

    // Subtle airfoil curve morphing across the four epistemological bands
    ctx.save();
    ctx.strokeStyle = "rgba(88, 196, 221, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 48; i += 1) {
      const u = i / 48;
      const x = 24 + u * (w - 48);
      const lift = Math.sin(u * Math.PI) * 34 * Math.cos(t * 0.7);
      const y = h * 0.52 - lift - u * 48 + 24;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    const coords = nodes.map((n) => ({
      ...n,
      x: n.baseX * w + Math.sin(t * 0.9 + n.phase) * 9,
      y: n.baseY * h + Math.cos(t * 1.1 + n.phase) * 6,
    }));

    // Cross-layer causal couplings
    ctx.save();
    for (let i = 0; i < coords.length; i += 1) {
      for (let j = i + 1; j < coords.length; j += 1) {
        const a = coords[i];
        const b = coords[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 105 && Math.abs(a.li - b.li) <= 1) {
          ctx.strokeStyle = a.li === b.li ? "rgba(148,163,184,0.22)" : "rgba(88,196,221,0.28)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Draw nodes and layer labels
    coords.forEach((n) => drawGlowCircle(ctx, n.x, n.y, 4.2, n.color, 0.95));
    layers.forEach((l) => {
      ctx.fillStyle = l.color;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(l.name, 14, l.yFrac * h - 14);
    });
  };
  new ResizeObserver(() => { resize(); render(); }).observe(canvas);
  if (reduced) return;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  let last = performance.now();
  function tick(now) {
    if (visible) {
      t += Math.min(0.08, (now - last) / 1000);
      render();
    }
    last = now;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function initEpistemology() {
  const stackEl = document.getElementById("epist-stack");
  const detailEl = document.getElementById("epist-detail");

  const renderDetail = (layer) => {
    detailEl.innerHTML = `
      <span class="layer-tag">${layer.tag}</span>
      <h3>${layer.title}</h3>
      <p style="margin:10px 0 12px;color:var(--text-secondary)">${layer.summary}</p>
      <div class="status-banner pass"><strong>Direct Engineering Impact:</strong> ${layer.impact}</div>
      <div class="chip-list">${layer.anchors.map((a) => `<span class="chip">${a}</span>`).join("")}</div>
    `;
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
        <span class="layer-title">${layer.title}</span>
      </span>
      <span class="layer-action">${idx === 0 ? "Viewing ✓" : "Inspect →"}</span>
    `;
    btn.addEventListener("click", () => {
      stackEl.querySelectorAll(".layer-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
        const act = b.querySelector(".layer-action");
        if (act) act.textContent = "Inspect →";
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      const act = btn.querySelector(".layer-action");
      if (act) act.textContent = "Viewing ✓";
      renderDetail(layer);
    });
    stackEl.appendChild(btn);
  });
  renderDetail(EPISTEMOLOGY_LAYERS[0]);
}

function initSocialArchitectureAndTimeline() {
  const archEl = document.getElementById("social-arch-grid");
  archEl.innerHTML = SOCIAL_ARCHITECTURE_CARDS.map(
    (c) => `
      <article class="arch-card">
        <div class="arch-stage">
          <canvas class="arch-canvas" data-rights-anim="${c.animId}" aria-label="${c.animCaption}"></canvas>
        </div>
        <h3>${c.title}</h3>
        <p>${c.body}</p>
        <div class="arch-metric">${c.metric}</div>
      </article>
    `
  ).join("");
  initLivingRightsAnimations();

  const tlEl = document.getElementById("timeline-list");
  tlEl.innerHTML = TIMELINE_ENTRIES.map(
    (item) => `
      <article class="timeline-item">
        <div class="timeline-period">${item.period}</div>
        <h3 class="timeline-role">${item.role}</h3>
        <div class="timeline-org">${item.org}</div>
        ${item.dropoutNote ? `<div class="dropout-badge">${item.dropoutNote}</div>` : ""}
        <p class="timeline-summary">${item.summary}</p>
        <ul class="timeline-points">${item.points.map((pt) => `<li>${pt}</li>`).join("")}</ul>
      </article>
    `
  ).join("");
}

function initCatalog(switchTheatre) {
  const grid = document.getElementById("catalog-grid");
  const tabs = document.querySelectorAll(".filter-tab");
  const search = document.getElementById("catalog-search");
  let activeCategory = "all";

  const render = () => {
    const q = search.value.trim().toLowerCase();
    const list = CATALOG_ITEMS.filter((item) => {
      const catOk = activeCategory === "all" || item.category === activeCategory;
      const qOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.proof.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q);
      return catOk && qOk;
    });

    if (list.length === 0) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No matching public projects found. Clear the search query to inspect all ${CATALOG_ITEMS.length} works.</p>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (item) => `
          <article class="catalog-card">
            <div class="catalog-meta">
              <span class="badge ${item.badgeTone}">${item.badge}</span>
              ${item.theatreId ? `<button type="button" class="toggle-pill" data-open-lab="${item.theatreId}">Watch Lab ▶</button>` : ""}
            </div>
            <h3>${item.title}</h3>
            <p>${item.summary}</p>
            <div class="catalog-proof">${item.proof}</div>
            <div class="catalog-links">
              ${item.links
                .map(
                  (l) =>
                    `<a class="mini-link" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label}</a>`
                )
                .join("")}
            </div>
          </article>
        `
      )
      .join("");

    grid.querySelectorAll("[data-open-lab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTheatre(btn.dataset.openLab);
        document.getElementById("lab-viewer").scrollIntoView();
      });
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeCategory = tab.dataset.cat;
      render();
    });
  });
  search.addEventListener("input", render);
  render();
}

function initCommandPalette(switchTheatre) {
  const backdrop = document.getElementById("cmd-backdrop");
  const input = document.getElementById("cmd-input");
  const results = document.getElementById("cmd-results");
  const openBtn = document.getElementById("cmd-open-btn");

  const entries = [
    { title: "Lab 1: India Open Delimitation (8 Acts)", sub: "Two villages, a shared market and a map of Himachal Pradesh", action: () => { switchTheatre("delimitation"); location.hash = "#labs"; } },
    { title: "Lab 2: Discourse Audit (3.28M Records)", sub: "65x Cross-Silo Collapse, 1971–2051 ledger, live CIIS classifier", action: () => { switchTheatre("discourse"); location.hash = "#labs"; } },
    { title: "Lab 3: Form20Former v2 (india-boothresults)", sub: "7.03 MB pure-NumPy 2D Axial Attention, real ECI Form 20 scans, Split-Conformal fault table", action: () => { switchTheatre("form20"); location.hash = "#labs"; } },
    { title: "Lab 4: india-erolls-unroll", sub: "1.2 ms elastic lattice, zero-OCR anchors, 9-script ONNX CPU parser", action: () => { switchTheatre("unroll"); location.hash = "#labs"; } },
    { title: "Lab 5: CoRE Stack Village Atlas (5 Acts)", sub: "4.21M facilities (11 needs), 631K Antyodaya (21 indicators), 514K livestock villages, KYL & GeoLibre", action: () => { switchTheatre("corestack"); location.hash = "#labs"; } },
    { title: "Musings & Side Notes: Right to Information & Public Information Tax", sub: "Opens separate Musings page with National Waste Estimator, 182-AC SHA-256 audit, and essays", action: () => { window.location.href = "./musings.html"; } },
    { title: "Expanded Human Rights: Full Preamble & 7 Living-Rights Animations", sub: "Book in development — full verbatim Preamble, 5 principles, eRTM/eRTI/eRTF/eRTV, NYAY & DPI", action: () => { location.hash = "#social-architecture"; } },
    ...CATALOG_ITEMS.map((item) => ({
      title: item.title,
      sub: `${item.badge} · ${item.proof}`,
      action: () => window.open(item.links[0].url, "_blank", "noopener,noreferrer"),
    })),
    ...TIMELINE_ENTRIES.map((t) => ({
      title: `${t.period} · ${t.role}`,
      sub: t.org,
      action: () => { location.hash = "#journey"; },
    })),
  ];

  const renderList = (query) => {
    const q = (query || "").trim().toLowerCase();
    const hits = entries.filter(
      (e) => !q || e.title.toLowerCase().includes(q) || e.sub.toLowerCase().includes(q)
    );
    results.innerHTML = "";
    hits.slice(0, 12).forEach((hit) => {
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

  const open = () => {
    backdrop.classList.add("open");
    input.value = "";
    renderList("");
    setTimeout(() => input.focus(), 20);
  };
  const close = () => backdrop.classList.remove("open");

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

  const open = (btn) => {
    img.src = btn.dataset.lightboxSrc || "";
    img.alt = btn.dataset.lightboxTitle || "Forensic evidence plate";
    title.textContent = btn.dataset.lightboxTitle || "Forensic Evidence Plate";
    caption.textContent = btn.dataset.lightboxCaption || "";
    backdrop.classList.add("open");
    closeBtn.focus();
  };
  const close = () => backdrop.classList.remove("open");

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
  const sections = links
    .map((l) => document.querySelector(l.getAttribute("href")))
    .filter(Boolean);
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
        }
      }
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );
  sections.forEach((s) => io.observe(s));
}

async function boot() {
  initTheme();
  initMobileMenu();
  initHeroCanvas();
  initEpistemology();
  initLightbox();
  initSocialArchitectureAndTimeline();
  initActiveNavObserver();

  const res = await fetch("./data/portfolio_benchmarks.json");
  if (!res.ok) throw new Error(`Failed to load portfolio benchmarks (${res.status})`);
  const benchmarks = await res.json();

  const theatres = {
    delimitation: createDelimitationTheatre(benchmarks),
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
  document.getElementById("theatre-next").addEventListener("click", () => controller.stepAct(1));

  const tabBtns = document.querySelectorAll(".theatre-tab");
  const switchTheatre = (id) => {
    const target = theatres[id] ? id : "delimitation";
    tabBtns.forEach((btn) => {
      const isAct = btn.dataset.theatre === target;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
      const actionEl = btn.querySelector(".theatre-tab-action");
      if (actionEl) actionEl.textContent = isAct ? "● Active" : "Open ▶";
    });
    controller.mount(theatres[target]);
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchTheatre(btn.dataset.theatre));
  });

  const hashMatch = location.hash.match(/^#lab-(delimitation|discourse|form20|unroll|corestack)$/);
  switchTheatre(hashMatch ? hashMatch[1] : "delimitation");
  if (hashMatch) {
    const labsEl = document.getElementById("lab-viewer");
    labsEl.scrollIntoView();
  }
  initCatalog(switchTheatre);
  initCommandPalette(switchTheatre);
}

boot().catch((err) => {
  console.error("Portfolio initialization failed:", err);
  const el = document.getElementById("theatre-narration");
  if (el) el.textContent = `Interactive dataset failed to load: ${err.message}`;
});
