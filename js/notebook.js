/**
 * Living Notebook page script:
 * - Synced Dark/Light theme toggle + mobile navigation drawer
 * - Filterable & searchable stream (Writings, Research, Books, Links, Python Labs)
 * - Live inline native canvas plots (js/inline-plots.js)
 * - On-demand editable Marimo WebAssembly Python modal runner (js/marimo-runner.js)
 * - Permalink support (#entry-<slug>)
 */

import { fuzzyTextScore } from "./fuzzy-search.js";
import { initGeoLibreRunner } from "./geolibre-runner.js";
import { mountInlinePlots } from "./inline-plots.js";
import { initMarimoRunner } from "./marimo-runner.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  if (!iso) return "";
  const m = String(iso).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const yr = m[1];
  const moIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (moIdx < 0 || moIdx > 11 || day < 1 || day > 31) return String(iso);
  return `${day} ${months[moIdx]} ${yr}`;
}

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

const KIND_TONE = {
  writing: "cyan",
  research: "gold",
  book: "violet",
  link: "cyan",
  lab: "emerald",
};

async function initStream() {
  const feedEl = document.getElementById("nb-feed");
  const countEl = document.getElementById("nb-count");
  const resetBtn = document.getElementById("nb-reset");
  const searchEl = document.getElementById("nb-search");
  const tagsEl = document.getElementById("nb-tags");
  const kindTabs = [...document.querySelectorAll("[data-nb-kind]")];
  if (!feedEl) return;

  let payload = null;
  try {
    const res = await fetch("./data/writings_feed.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    payload = await res.json();
  } catch (err) {
    feedEl.innerHTML = `<p class="lib-empty">Could not load Notebook feed (${esc(err.message)}).</p>`;
    return;
  }

  const entries = payload.entries || [];
  const state = { kind: "all", tag: "", query: "" };
  let destroyPlots = null;

  // Collect unique tags sorted by frequency
  const tagCounts = new Map();
  entries.forEach((e) => (e.tags || []).forEach((t) => tagCounts.set(t, (tagCounts.get(t) || 0) + 1)));
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);

  const renderTags = () => {
    if (!tagsEl) return;
    const shown = [...topTags];
    if (state.tag && !shown.some(([t]) => t === state.tag)) {
      shown.unshift([state.tag, tagCounts.get(state.tag) || 1]);
    }
    tagsEl.innerHTML =
      `<span class="lib-sub-lbl">Topics:</span>` +
      shown
        .map(([tag, cnt]) => {
          const active = state.tag === tag;
          return `<button type="button" class="lib-chip-btn${active ? " active" : ""}" data-nb-tag="${esc(tag)}" aria-pressed="${active}">#${esc(tag)} <span class="num">(${cnt})</span></button>`;
        })
        .join("");
  };

  const render = () => {
    if (destroyPlots) {
      destroyPlots();
      destroyPlots = null;
    }

    const q = state.query.trim();
    const list = entries
      .map((e) => {
        if (state.kind !== "all" && e.kind !== state.kind) return { e, sc: 0 };
        if (state.tag && !(e.tags || []).includes(state.tag)) return { e, sc: 0 };
        if (!q) return { e, sc: 1 };
        const hay = `${e.title || ""} ${e.summary || ""} ${(e.tags || []).join(" ")} ${e.search_text || ""}`;
        return { e, sc: fuzzyTextScore(q, hay) };
      })
      .filter((r) => r.sc > 0)
      .sort((a, b) => (q ? b.sc - a.sc : 0))
      .map((r) => r.e);

    kindTabs.forEach((b) => {
      const act = b.dataset.nbKind === state.kind;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", String(act));
    });
    renderTags();

    if (countEl) countEl.textContent = `Showing ${list.length} of ${entries.length} entries`;
    if (resetBtn) resetBtn.hidden = !q && state.kind === "all" && !state.tag;

    if (!list.length) {
      feedEl.innerHTML = `<p class="lib-empty">No matching entries found. Clear filters to see all ${entries.length} Notebook posts.</p>`;
      return;
    }

    feedEl.innerHTML = list
      .map(
        (e) => `
      <article class="nb-entry" id="entry-${esc(e.slug)}" tabindex="-1">
        <header class="nb-entry-head">
          <div class="nb-entry-meta">
            <span class="badge ${KIND_TONE[e.kind] || "cyan"}">${esc(e.kind_label)}</span>
            <span class="lib-card-date num">${esc(formatDate(e.date))} · ${e.read_minutes} min read</span>
          </div>
          <h3><a class="nb-permalink" href="#entry-${esc(e.slug)}">${esc(e.title)}</a></h3>
          ${e.author_or_source ? `<div class="nb-source-line">Source / Reference: ${esc(e.author_or_source)}</div>` : ""}
          <p class="nb-entry-summary">${esc(e.summary)}</p>
        </header>

        <div class="nb-entry-body">${e.html}</div>

        <footer class="nb-entry-foot">
          <div class="chip-list" style="margin-top:0">
            ${(e.tags || []).map((t) => `<button type="button" class="chip nb-tag-click" data-nb-tag="${esc(t)}">#${esc(t)}</button>`).join("")}
          </div>
          <div class="nb-entry-links">
            ${
              e.external_url
                ? e.external_url.startsWith("./") || e.external_url.startsWith("#")
                  ? `<a class="mini-link" href="${esc(e.external_url)}">${esc(e.external_label || "Open reference")} →</a>`
                  : `<a class="mini-link" href="${esc(e.external_url)}" target="_blank" rel="noopener noreferrer">${esc(e.external_label || "Open source")} ↗</a>`
                : ""
            }
            <button type="button" class="mini-link" data-copy-entry="${esc(e.slug)}">Copy permalink</button>
          </div>
        </footer>
      </article>`,
      )
      .join("");

    destroyPlots = mountInlinePlots(feedEl);
  };

  kindTabs.forEach((b) => {
    b.addEventListener("click", () => {
      state.kind = b.dataset.nbKind || "all";
      render();
    });
  });

  document.addEventListener("click", async (ev) => {
    const tagBtn = ev.target && ev.target.closest ? ev.target.closest("[data-nb-tag]") : null;
    if (tagBtn) {
      const t = tagBtn.dataset.nbTag;
      state.tag = state.tag === t ? "" : t;
      render();
      return;
    }
    const copyBtn = ev.target && ev.target.closest ? ev.target.closest("[data-copy-entry]") : null;
    if (copyBtn) {
      const slug = copyBtn.dataset.copyEntry;
      const url = `${window.location.origin}${window.location.pathname}#entry-${slug}`;
      try {
        await navigator.clipboard.writeText(url);
        copyBtn.textContent = "Copied ✓";
        setTimeout(() => {
          copyBtn.textContent = "Copy permalink";
        }, 1500);
      } catch (_err) {
        window.prompt("Copy Notebook entry permalink:", url);
      }
    }
  });

  let searchTimer = null;
  searchEl?.addEventListener("input", () => {
    state.query = searchEl.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(render, 120);
  });

  resetBtn?.addEventListener("click", () => {
    state.kind = "all";
    state.tag = "";
    state.query = "";
    if (searchEl) searchEl.value = "";
    render();
    searchEl?.focus();
  });

  const revealHashEntry = () => {
    if (!location.hash.startsWith("#entry-")) return;
    const targetId = location.hash.slice(1);
    let target = document.getElementById(targetId);
    if (!target && (state.kind !== "all" || state.tag || state.query)) {
      state.kind = "all";
      state.tag = "";
      state.query = "";
      if (searchEl) searchEl.value = "";
      render();
      target = document.getElementById(targetId);
    }
    if (target) {
      target.scrollIntoView();
      target.focus({ preventScroll: true });
    }
  };

  render();
  revealHashEntry();
  window.addEventListener("hashchange", revealHashEntry);
}

initTheme();
initMobileMenu();
initMarimoRunner();
initGeoLibreRunner();
initStream();
