/**
 * Essays, 644-book reading list, 67 open university courses, and treatise reader.
 */

import { CONCEPT_DEMOS, hasConceptDemo, mountConceptWorkbench } from "./concept-demos.js";
import { fuzzyTextScore } from "./fuzzy-search.js";
import { mountInlinePlots } from "./inline-plots.js";

const PILLARS = [
  { id: "all", label: "All 12 Treatises" },
  { id: "political-economy", label: "Political Economy & Living Rights" },
  { id: "digital-commons", label: "Digital Commons & Identity" },
  { id: "feminism-science-education", label: "Feminism, Education & Science" },
  { id: "ecology-infrastructure", label: "Ecology & Futuristic Logistics" },
];

const LAYERS = [
  { id: "all", label: "All Layers" },
  { id: "layer-1", label: "L1 · Physics, Biology & Earth" },
  { id: "layer-2", label: "L2 · Mind, Brain & Computation" },
  { id: "layer-3", label: "L3 · Political Economy & History" },
  { id: "layer-4", label: "L4 · Justice, Philosophy & Literature" },
];

const LAYER_SHORT = {
  "layer-1": "Layer 1 · Physical",
  "layer-2": "Layer 2 · Cognitive",
  "layer-3": "Layer 3 · Systems & Power",
  "layer-4": "Layer 4 · Justice & Ideas",
};

const LAYER_TONE = {
  "layer-1": "emerald",
  "layer-2": "cyan",
  "layer-3": "gold",
  "layer-4": "violet",
};

const INSTITUTION_GROUPS = [
  { id: "all", label: "All Universities" },
  { id: "mit", label: "MIT / MITx", match: (s) => /\bmit\b|mitx|mit media/i.test(s) },
  { id: "yale", label: "Yale", match: (s) => /\byale\b/i.test(s) },
  { id: "harvard", label: "Harvard / HarvardX", match: (s) => /harvard/i.test(s) },
  { id: "stanford", label: "Stanford", match: (s) => /stanford/i.test(s) },
  { id: "eth", label: "ETH Zurich & TU Delft", match: (s) => /\beth\b|delft/i.test(s) },
  { id: "chicago", label: "University of Chicago", match: (s) => /chicago/i.test(s) },
  { id: "oxford", label: "Oxford, Duke & Princeton", match: (s) => /oxford|duke|princeton|johns hopkins|columbia|sciences po|edinburgh|pennsylvania|leuven/i.test(s) },
  { id: "policy", label: "IIHS, INET & Civic", match: (s) => /human settlements|new economic|societal|openai|curtin|queensland|hebrew|moscow|boston/i.test(s) },
];

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function queryScore(query, haystack) {
  return fuzzyTextScore(query, haystack);
}

function formatDate(iso) {
  if (!iso) return "";
  const parts = iso.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const yr = parts[0];
  const mo = months[Math.max(0, Math.min(11, Number(parts[1] || 1) - 1))];
  const day = Number(parts[2] || 1);
  return `${day} ${mo} ${yr}`;
}

export function initLibrary() {
  return initLibraryAsync();
}

async function initLibraryAsync() {
  const section = document.getElementById("library");
  const statsEl = document.getElementById("library-stats");
  const workbenchEl = document.getElementById("library-workbench");
  const tabsEl = document.getElementById("library-tabs");
  const controlsEl = document.getElementById("library-controls");
  const filtersEl = document.getElementById("library-filters");
  const subfiltersEl = document.getElementById("library-subfilters");
  const searchEl = document.getElementById("library-search");
  const countEl = document.getElementById("library-count");
  const resetBtn = document.getElementById("library-reset");
  const panelEl = document.getElementById("library-panel");

  const modalBackdrop = document.getElementById("concept-modal-backdrop");
  const modalDialog = document.getElementById("concept-modal-dialog");
  const modalScroll = document.getElementById("concept-modal-scroll");
  const modalEyebrow = document.getElementById("concept-modal-eyebrow");
  const modalTitle = document.getElementById("concept-modal-title");
  const modalMeta = document.getElementById("concept-modal-meta");
  const modalRelated = document.getElementById("concept-modal-related");
  const modalToc = document.getElementById("concept-modal-toc");
  const modalDemoEl = document.getElementById("concept-modal-demo");
  const modalBody = document.getElementById("concept-modal-body");
  const modalWideBtn = document.getElementById("concept-reader-wide");
  const modalClose = document.getElementById("concept-modal-close");
  const copyLinkBtn = document.getElementById("concept-copy-link");
  const prevBtn = document.getElementById("concept-prev");
  const nextBtn = document.getElementById("concept-next");

  if (!section || !panelEl) {
    return { archive: null, openTab: () => {}, openConcept: () => {}, openConstellationLayer: () => {}, getCommandEntries: () => [] };
  }

  let archive = null;
  try {
    const res = await fetch("./data/commons_archive.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    archive = await res.json();
  } catch (err) {
    panelEl.innerHTML = `<p class="lib-empty">Could not load the essays and reading lists (${esc(err.message)}).</p>`;
    return { archive: null, openTab: () => {}, openConcept: () => {}, openConstellationLayer: () => {}, getCommandEntries: () => [] };
  }

  const state = {
    tab: "concepts", // "concepts" | "books" | "courses" | "arc"
    conceptPillar: "all",
    bookLayer: "all",
    bookAuthor: "",
    bookLimit: 48,
    bookView: "grid", // "grid" | "compact"
    courseLayer: "all",
    courseInst: "all",
    query: "",
    activeConceptSlug: null,
  };

  const conceptBySlug = new Map(archive.concepts.map((c) => [c.slug, c]));

  // Render summary metrics strip
  if (statsEl && archive.stats) {
    const s = archive.stats;
    statsEl.innerHTML = `
      <button type="button" class="lib-stat" data-jump-tab="concepts">
        <span class="lib-stat-num num">${s.total_concepts}</span>
        <span class="lib-stat-lbl">Full-Text Treatises (${Math.round(s.total_concept_words / 1000)}k words)</span>
      </button>
      <button type="button" class="lib-stat" data-jump-tab="books">
        <span class="lib-stat-num num">${s.total_books}</span>
        <span class="lib-stat-lbl">Books Read (${s.unique_authors} authors)</span>
      </button>
      <button type="button" class="lib-stat" data-jump-tab="courses">
        <span class="lib-stat-num num">${s.total_courses}</span>
        <span class="lib-stat-lbl">Open University Courses (~10k hrs)</span>
      </button>
      <button type="button" class="lib-stat" data-jump-tab="arc">
        <span class="lib-stat-num num">4</span>
        <span class="lib-stat-lbl">Epistemological Synthesis Stages</span>
      </button>
    `;
    statsEl.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setTab(btn.dataset.jumpTab, true);
      });
    });
  }

  /* ==================== FULL-TEXT TREATISE READER MODAL ==================== */
  let modalOpener = null;
  let modalWorkbench = null;
  let destroyInlinePlots = null;
  let lastTreatiseDemoId = archive.concepts[0]?.slug || "reimagining-instant-delivery-economy-and-infrastructure-futuristic-ideas";

  const sectionWorkbench = mountConceptWorkbench(workbenchEl, {
    archive,
    mode: "full",
    initialId: lastTreatiseDemoId,
    onOpenConcept: (slug) => openConcept(slug, true),
    onFilterLibrary: (tab, preset) => {
      setTab(tab, true, preset);
      if (tabsEl) tabsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    onJumpAnchor: (href) => {
      if (href) location.hash = href;
    },
  });

  function openConcept(slug, updateHash = true) {
    const c = conceptBySlug.get(slug);
    if (!c || !modalBackdrop) return false;
    state.activeConceptSlug = slug;
    modalOpener = document.activeElement;

    const idx = archive.concepts.findIndex((x) => x.slug === slug);
    const prevConcept = archive.concepts[(idx - 1 + archive.concepts.length) % archive.concepts.length];
    const nextConcept = archive.concepts[(idx + 1) % archive.concepts.length];

    if (modalEyebrow) modalEyebrow.textContent = `${c.context_note} · ${c.pillar_label}`;
    if (modalTitle) modalTitle.textContent = c.title;
    if (modalMeta) {
      modalMeta.innerHTML = `
        <span class="badge ${LAYER_TONE[c.layer] || "cyan"}">${esc(LAYER_SHORT[c.layer] || "Layer 3")}</span>
        <span class="lib-meta-item">Published ${esc(formatDate(c.date))}</span>
        <span class="lib-meta-item num">${c.words.toLocaleString("en-IN")} words · ${c.read_minutes} min read</span>
      `;
    }
    if (modalRelated) {
      modalRelated.innerHTML = c.related_anchor
        ? `<div class="concept-related-bar">
             <span>Related interactive example:</span>
             <a class="mini-link" href="${esc(c.related_anchor)}" data-close-reader-jump="${esc(c.related_anchor)}">${esc(c.related_label)}</a>
           </div>`
        : "";
      modalRelated.querySelectorAll("[data-close-reader-jump]").forEach((a) => {
        a.addEventListener("click", () => {
          closeConcept(false);
        });
      });
    }
    if (modalToc) {
      if (c.toc && c.toc.length >= 2) {
        modalToc.hidden = false;
        modalToc.innerHTML =
          `<span class="concept-toc-lbl">Jump to section:</span>` +
          c.toc.map((sec) => `<button type="button" class="concept-toc-btn" data-toc-id="${esc(sec.id)}">${esc(sec.title)}</button>`).join("");
        modalToc.querySelectorAll("[data-toc-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const target = modalBody && modalBody.querySelector(`#${CSS.escape(btn.dataset.tocId)}`);
            if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        });
      } else {
        modalToc.hidden = true;
        modalToc.innerHTML = "";
      }
    }
    if (modalWorkbench) {
      modalWorkbench.destroy();
      modalWorkbench = null;
    }
    if (destroyInlinePlots) {
      destroyInlinePlots();
      destroyInlinePlots = null;
    }
    if (modalDemoEl) {
      if (hasConceptDemo(slug)) {
        modalDemoEl.hidden = false;
        modalWorkbench = mountConceptWorkbench(modalDemoEl, {
          archive,
          mode: "reader",
          initialCollapsed: false,
          initialId: slug,
          onJumpAnchor: (href) => {
            closeConcept(false);
            if (href) location.hash = href;
          },
        });
      } else {
        modalDemoEl.hidden = true;
        modalDemoEl.innerHTML = "";
      }
    }

    if (modalBody) {
      modalBody.innerHTML =
        c.html +
        `<div class="concept-provenance-foot">
          <span>Written by Amit Kumar · Published ${esc(formatDate(c.date))}</span>
          <span>${c.words.toLocaleString("en-IN")} words · ${c.read_minutes} min read</span>
        </div>`;
      modalBody.scrollTop = 0;
      if (modalScroll) modalScroll.scrollTop = 0;
      destroyInlinePlots = mountInlinePlots(modalBody);

      // Intercept internal #concept-* / #books / #courses links inside essays
      modalBody.querySelectorAll("a.concept-inline-ref").forEach((a) => {
        a.addEventListener("click", (ev) => {
          const href = a.getAttribute("href") || "";
          if (href.startsWith("#concept-")) {
            ev.preventDefault();
            openConcept(href.slice("#concept-".length), true);
          } else if (href === "#books" || href === "#courses") {
            ev.preventDefault();
            closeConcept(false);
            setTab(href.slice(1), true);
            section.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
      });
    }

    if (prevBtn && prevConcept) {
      prevBtn.textContent = `← ${prevConcept.title.length > 32 ? prevConcept.title.slice(0, 31) + "…" : prevConcept.title}`;
      prevBtn.dataset.slug = prevConcept.slug;
    }
    if (nextBtn && nextConcept) {
      nextBtn.textContent = `${nextConcept.title.length > 32 ? nextConcept.title.slice(0, 31) + "…" : nextConcept.title} →`;
      nextBtn.dataset.slug = nextConcept.slug;
    }

    modalBackdrop.classList.add("open");
    document.body.style.overflow = "hidden";
    if (modalWorkbench && typeof modalWorkbench.resize === "function") {
      requestAnimationFrame(() => modalWorkbench && modalWorkbench.resize());
    }
    if (updateHash) history.replaceState(null, "", `#concept-${slug}`);
    modalClose?.focus();
    return true;
  }

  function closeConcept(clearHash = true) {
    if (!modalBackdrop || !modalBackdrop.classList.contains("open")) return;
    if (modalWorkbench) {
      modalWorkbench.destroy();
      modalWorkbench = null;
    }
    if (destroyInlinePlots) {
      destroyInlinePlots();
      destroyInlinePlots = null;
    }
    modalBackdrop.classList.remove("open");
    document.body.style.overflow = "";
    state.activeConceptSlug = null;
    if (clearHash && location.hash.startsWith("#concept-")) {
      history.replaceState(null, "", "#concepts");
    }
    modalOpener?.focus({ preventScroll: true });
  }

  modalClose?.addEventListener("click", () => closeConcept(true));
  modalWideBtn?.addEventListener("click", () => {
    if (!modalDialog) return;
    const isWide = modalDialog.classList.toggle("wide");
    modalWideBtn.setAttribute("aria-pressed", String(isWide));
    modalWideBtn.textContent = isWide ? "Standard view" : "Wide view";
  });
  modalBackdrop?.addEventListener("click", (ev) => {
    if (ev.target === modalBackdrop) closeConcept(true);
  });
  prevBtn?.addEventListener("click", () => {
    if (prevBtn.dataset.slug) openConcept(prevBtn.dataset.slug, true);
  });
  nextBtn?.addEventListener("click", () => {
    if (nextBtn.dataset.slug) openConcept(nextBtn.dataset.slug, true);
  });
  copyLinkBtn?.addEventListener("click", async () => {
    if (!state.activeConceptSlug) return;
    const url = `${window.location.origin}${window.location.pathname}#concept-${state.activeConceptSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      copyLinkBtn.textContent = "Copied link ✓";
      setTimeout(() => {
        copyLinkBtn.textContent = "Copy permalink";
      }, 1600);
    } catch (_err) {
      window.prompt("Copy direct treatise link:", url);
    }
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && modalBackdrop && modalBackdrop.classList.contains("open")) {
      // If forensic lightbox is open above reader, let lightbox close first
      const lb = document.getElementById("lightbox-backdrop");
      if (lb && lb.classList.contains("open")) return;
      closeConcept(true);
    }
  });

  /* ==================== FILTER & PANEL RENDERERS ==================== */

  function syncTabsUI() {
    if (!tabsEl) return;
    tabsEl.querySelectorAll("[data-lib-tab]").forEach((btn) => {
      const active = btn.dataset.libTab === state.tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  function renderControls() {
    if (!controlsEl || !filtersEl || !subfiltersEl) return;
    const isArc = state.tab === "arc";
    controlsEl.hidden = isArc;
    if (isArc) return;

    if (state.tab === "concepts") {
      if (searchEl) searchEl.placeholder = "Search all 12 treatises by idea, keyword, or year (e.g. NYAY, cable pod, SELCO, Aadhaar)";
      filtersEl.innerHTML = PILLARS.map(
        (p) =>
          `<button type="button" class="lib-filter-pill${state.conceptPillar === p.id ? " active" : ""}" data-pillar="${p.id}" aria-pressed="${state.conceptPillar === p.id}">${esc(p.label)}</button>`,
      ).join("");
      subfiltersEl.hidden = true;
      subfiltersEl.innerHTML = "";
    } else if (state.tab === "books") {
      if (searchEl) searchEl.placeholder = "Search 644 books by title, author, or #SN (e.g. Ambedkar, Pinker, Feynman, Chomsky)";
      const counts = archive.stats.book_layer_counts || {};
      filtersEl.innerHTML = LAYERS.map((l) => {
        const cnt = l.id === "all" ? archive.books.length : counts[l.id] || 0;
        const active = state.bookLayer === l.id;
        return `<button type="button" class="lib-filter-pill${active ? " active" : ""}" data-book-layer="${l.id}" aria-pressed="${active}">${esc(l.label)} <span class="lib-pill-count num">${cnt}</span></button>`;
      }).join("");

      const topAuthors = (archive.stats.top_authors || []).slice(0, 14);
      subfiltersEl.hidden = false;
      subfiltersEl.innerHTML =
        `<span class="lib-sub-lbl">Top authors:</span>` +
        topAuthors
          .map((a) => {
            const active = state.bookAuthor === a.name;
            return `<button type="button" class="lib-chip-btn${active ? " active" : ""}" data-book-author="${esc(a.name)}" aria-pressed="${active}">${esc(a.name)} <span class="num">(${a.count})</span></button>`;
          })
          .join("") +
        `<button type="button" class="lib-chip-btn lib-view-toggle" data-toggle-book-view="1">${state.bookView === "grid" ? "Compact Index" : "Card Grid"}</button>`;
    } else if (state.tab === "courses") {
      if (searchEl) searchEl.placeholder = "Search 67 courses by title, instructor, or university (e.g. Weyl, Sandel, MIT, Yale, Sapolsky)";
      const counts = archive.stats.course_layer_counts || {};
      filtersEl.innerHTML = LAYERS.map((l) => {
        const cnt = l.id === "all" ? archive.courses.length : counts[l.id] || 0;
        const active = state.courseLayer === l.id;
        return `<button type="button" class="lib-filter-pill${active ? " active" : ""}" data-course-layer="${l.id}" aria-pressed="${active}">${esc(l.label)} <span class="lib-pill-count num">${cnt}</span></button>`;
      }).join("");

      subfiltersEl.hidden = false;
      subfiltersEl.innerHTML =
        `<span class="lib-sub-lbl">University / Platform:</span>` +
        INSTITUTION_GROUPS.map((g) => {
          const active = state.courseInst === g.id;
          return `<button type="button" class="lib-chip-btn${active ? " active" : ""}" data-course-inst="${g.id}" aria-pressed="${active}">${esc(g.label)}</button>`;
        }).join("");
    }
  }

  function renderConcepts() {
    const q = state.query.trim();
    const list = archive.concepts
      .map((c) => {
        if (state.conceptPillar !== "all" && c.pillar !== state.conceptPillar) return { c, sc: 0 };
        const hay = `${c.title} ${c.summary} ${c.context_note} ${c.pillar_label} ${c.date} ${(c.tags || []).join(" ")} ${c.search_text || ""}`;
        return { c, sc: queryScore(q, hay) };
      })
      .filter((r) => r.sc > 0)
      .sort((a, b) => (q ? b.sc - a.sc : 0))
      .map((r) => r.c);

    if (countEl) countEl.textContent = `Showing ${list.length} of ${archive.concepts.length} full-text concept treatises`;
    if (resetBtn) resetBtn.hidden = !q && state.conceptPillar === "all";

    if (!list.length) {
      panelEl.innerHTML = `<p class="lib-empty">No matching treatises found. Clear filters to read all ${archive.concepts.length} works.</p>`;
      return;
    }

    panelEl.innerHTML = `<div class="lib-concepts-grid">${list
      .map(
        (c) => `
      <article class="lib-card concept-card" id="concept-card-${esc(c.slug)}">
        <div class="lib-card-meta">
          <span class="badge ${LAYER_TONE[c.layer] || "cyan"}">${esc(c.pillar_label)}</span>
          <span class="lib-card-date num">${esc(formatDate(c.date))} · ${c.read_minutes} min</span>
        </div>
        <h3>${esc(c.title)}</h3>
        <div class="lib-context-note">${esc(c.context_note)}</div>
        <p>${esc(c.summary)}</p>
        <div class="lib-card-actions">
          <button type="button" class="btn btn-primary lib-read-btn" data-open-concept="${esc(c.slug)}">Read full treatise →</button>
          ${hasConceptDemo(c.slug) ? `<button type="button" class="btn btn-secondary lib-demo-btn" data-try-demo="${esc(c.slug)}">Interactive model ▶</button>` : ""}
          ${c.related_anchor ? `<a class="mini-link" href="${esc(c.related_anchor)}">${esc(c.related_label)}</a>` : ""}
        </div>
      </article>`,
      )
      .join("")}</div>`;
  }

  function renderBooks() {
    const q = state.query.trim();
    const list = archive.books
      .map((b) => {
        if (state.bookLayer !== "all" && b.layer !== state.bookLayer) return { b, sc: 0 };
        if (state.bookAuthor && b.author !== state.bookAuthor) return { b, sc: 0 };
        return { b, sc: queryScore(q, `#${b.sn} ${b.title} ${b.author} ${b.domain} ${LAYER_SHORT[b.layer] || ""}`) };
      })
      .filter((r) => r.sc > 0)
      .sort((a, b) => (q ? b.sc - a.sc : 0))
      .map((r) => r.b);

    const isFiltered = Boolean(q || state.bookLayer !== "all" || state.bookAuthor);
    if (countEl) {
      const authorSuffix = state.bookAuthor ? ` by ${state.bookAuthor}` : "";
      countEl.textContent = `Showing ${Math.min(list.length, state.bookLimit)} of ${list.length} books${authorSuffix} (${archive.books.length} total in archive)`;
    }
    if (resetBtn) resetBtn.hidden = !isFiltered;

    if (!list.length) {
      panelEl.innerHTML = `<p class="lib-empty">No matching books in the ${archive.books.length}-book archive. Clear filters to browse all shelves.</p>`;
      return;
    }

    const slice = list.slice(0, state.bookLimit);
    let bodyHtml = "";
    if (state.bookView === "compact") {
      bodyHtml = `<div class="lib-table-wrap"><table class="lib-index-table">
        <thead><tr><th>#</th><th>Book Title</th><th>Author</th><th>Layer &amp; Shelf</th><th>Reference</th></tr></thead>
        <tbody>${slice
          .map(
            (b) => `<tr>
            <td class="num">${b.sn}</td>
            <td><strong>${esc(b.title)}</strong></td>
            <td><button type="button" class="lib-inline-author" data-pick-author="${esc(b.author)}">${esc(b.author)}</button></td>
            <td><span class="badge ${LAYER_TONE[b.layer] || "cyan"}">${esc(LAYER_SHORT[b.layer] || "Layer")}</span></td>
            <td>${b.goodreads_url ? `<a class="mini-link" href="${esc(b.goodreads_url)}" target="_blank" rel="noopener noreferrer">Goodreads ↗</a>` : "—"}</td>
          </tr>`,
          )
          .join("")}</tbody></table></div>`;
    } else {
      bodyHtml = `<div class="lib-books-grid">${slice
        .map(
          (b) => `
        <article class="lib-card book-card">
          <div class="lib-card-meta">
            <span class="lib-sn num">#${b.sn}</span>
            <span class="badge ${LAYER_TONE[b.layer] || "cyan"}">${esc(LAYER_SHORT[b.layer] || "Layer")}</span>
          </div>
          <h4>${esc(b.title)}</h4>
          <div class="lib-book-author">
            <button type="button" class="lib-inline-author" data-pick-author="${esc(b.author)}" title="Filter books by ${esc(b.author)}">${esc(b.author)}</button>
          </div>
          <div class="lib-book-foot">
            <span class="lib-domain-tag">${esc(b.domain)}</span>
            ${b.goodreads_url ? `<a class="mini-link" href="${esc(b.goodreads_url)}" target="_blank" rel="noopener noreferrer">Goodreads ↗</a>` : ""}
          </div>
        </article>`,
        )
        .join("")}</div>`;
    }

    const remaining = list.length - slice.length;
    const pagerHtml =
      remaining > 0
        ? `<div class="lib-pager">
             <button type="button" class="btn btn-secondary" data-books-more="48">Show 48 more (${remaining} remaining)</button>
             <button type="button" class="btn btn-secondary" data-books-more="all">Show all ${list.length} books</button>
           </div>`
        : "";

    panelEl.innerHTML = bodyHtml + pagerHtml;
  }

  function renderCourses() {
    const q = state.query.trim();
    const instGroup = INSTITUTION_GROUPS.find((g) => g.id === state.courseInst);
    const list = archive.courses
      .map((c) => {
        if (state.courseLayer !== "all" && c.layer !== state.courseLayer) return { c, sc: 0 };
        if (instGroup && instGroup.match && !instGroup.match(`${c.institution} ${c.platform}`)) return { c, sc: 0 };
        return { c, sc: queryScore(q, `#${c.sn} ${c.title} ${c.instructor} ${c.institution} ${c.platform} ${c.domain}`) };
      })
      .filter((r) => r.sc > 0)
      .sort((a, b) => (q ? b.sc - a.sc : 0))
      .map((r) => r.c);

    const isFiltered = Boolean(q || state.courseLayer !== "all" || state.courseInst !== "all");
    if (countEl) countEl.textContent = `Showing ${list.length} of ${archive.courses.length} open university courses (~10,000 study hours)`;
    if (resetBtn) resetBtn.hidden = !isFiltered;

    if (!list.length) {
      panelEl.innerHTML = `<p class="lib-empty">No matching courses found. Clear filters to view all ${archive.courses.length} courses.</p>`;
      return;
    }

    panelEl.innerHTML = `<div class="lib-courses-grid">${list
      .map(
        (c) => `
      <article class="lib-card course-card">
        <div class="lib-card-meta">
          <span class="badge ${LAYER_TONE[c.layer] || "cyan"}">${esc(LAYER_SHORT[c.layer] || "Layer")}</span>
          <span class="lib-card-date num">#${c.sn} · ${esc(c.platform)}</span>
        </div>
        <h4>${esc(c.title)}</h4>
        <div class="lib-course-inst">${esc(c.institution)}</div>
        <div class="lib-course-prof">Instructor: ${esc(c.instructor)}</div>
        <div class="lib-book-foot">
          <span class="lib-domain-tag">${esc(c.domain)}</span>
          ${c.url ? `<a class="mini-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Course page ↗</a>` : ""}
        </div>
      </article>`,
      )
      .join("")}</div>`;
  }

  function renderArc() {
    const story = archive.origin_story;
    if (!story) return;
    panelEl.innerHTML = `
      <div class="lib-arc-wrap">
        <div class="lib-arc-banner">
          <span class="badge gold">Guiding Ethos · ${esc(story.motto)}</span>
          <p>${esc(story.lead)}</p>
        </div>
        <div class="lib-arc-grid">
          ${story.stages
            .map(
              (st, idx) => `
            <article class="lib-card arc-card">
              <div class="lib-card-meta">
                <span class="badge cyan">${esc(st.period)}</span>
                <span class="lib-sn num">0${idx + 1}</span>
              </div>
              <h3>${esc(st.title)}</h3>
              <p>${esc(st.body)}</p>
              <div class="lib-arc-links">
                ${(st.links || [])
                  .map((l) => `<a class="mini-link" href="${esc(l.href)}" data-arc-link="${esc(l.href)}">${esc(l.label)}</a>`)
                  .join("")}
              </div>
            </article>`,
            )
            .join("")}
        </div>
      </div>`;
  }

  function render() {
    syncTabsUI();
    renderControls();
    if (state.tab === "concepts") renderConcepts();
    else if (state.tab === "books") renderBooks();
    else if (state.tab === "courses") renderCourses();
    else renderArc();
  }

  function setTab(nextTab, updateHash = false, preset = null) {
    const valid = new Set(["concepts", "books", "courses", "arc"]);
    state.tab = valid.has(nextTab) ? nextTab : "concepts";
    state.query = "";
    if (searchEl) searchEl.value = "";
    if (state.tab === "books") state.bookLimit = 48;

    if (preset) {
      if (preset.layer && state.tab === "books") state.bookLayer = preset.layer;
      if (preset.layer && state.tab === "courses") state.courseLayer = preset.layer;
      if (preset.author !== undefined) state.bookAuthor = preset.author;
      if (preset.query !== undefined) {
        state.query = preset.query;
        if (searchEl) searchEl.value = preset.query;
      }
      if (preset.pillar) state.conceptPillar = preset.pillar;
    }

    render();
    if (sectionWorkbench) {
      const curDemo = sectionWorkbench.getActiveId();
      if (state.tab === "books" || state.tab === "courses" || state.tab === "arc") {
        if (curDemo && curDemo !== "epistemic-constellation") lastTreatiseDemoId = curDemo;
        sectionWorkbench.setDemo("epistemic-constellation");
      } else if (state.tab === "concepts" && curDemo === "epistemic-constellation") {
        sectionWorkbench.setDemo(lastTreatiseDemoId);
      }
    }
    if (updateHash) {
      const hashMap = { concepts: "#concepts", books: "#books", courses: "#courses", arc: "#synthesis-arc" };
      history.replaceState(null, "", hashMap[state.tab] || "#library");
    }
  }

  /* ==================== EVENT WIRING ==================== */

  tabsEl?.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("[data-lib-tab]") : null;
    if (!btn) return;
    setTab(btn.dataset.libTab, true);
  });

  filtersEl?.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!btn) return;
    if (btn.dataset.pillar) {
      state.conceptPillar = btn.dataset.pillar;
      render();
    } else if (btn.dataset.bookLayer) {
      state.bookLayer = btn.dataset.bookLayer;
      state.bookLimit = 48;
      render();
    } else if (btn.dataset.courseLayer) {
      state.courseLayer = btn.dataset.courseLayer;
      render();
    }
  });

  subfiltersEl?.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!btn) return;
    if (btn.dataset.bookAuthor) {
      state.bookAuthor = state.bookAuthor === btn.dataset.bookAuthor ? "" : btn.dataset.bookAuthor;
      state.bookLimit = 48;
      render();
    } else if (btn.dataset.toggleBookView) {
      state.bookView = state.bookView === "grid" ? "compact" : "grid";
      render();
    } else if (btn.dataset.courseInst) {
      state.courseInst = btn.dataset.courseInst;
      render();
    }
  });

  searchEl?.addEventListener("input", () => {
    state.query = searchEl.value;
    if (state.tab === "books") state.bookLimit = 48;
    render();
  });

  resetBtn?.addEventListener("click", () => {
    state.query = "";
    if (searchEl) searchEl.value = "";
    state.conceptPillar = "all";
    state.bookLayer = "all";
    state.bookAuthor = "";
    state.bookLimit = 48;
    state.courseLayer = "all";
    state.courseInst = "all";
    render();
    searchEl?.focus();
  });

  panelEl.addEventListener("click", (ev) => {
    const demoBtn = ev.target && ev.target.closest ? ev.target.closest("[data-try-demo]") : null;
    if (demoBtn) {
      const slug = demoBtn.dataset.tryDemo;
      if (hasConceptDemo(slug)) {
        lastTreatiseDemoId = slug;
        sectionWorkbench.setDemo(slug);
        if (workbenchEl) workbenchEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }
    const conceptBtn = ev.target && ev.target.closest ? ev.target.closest("[data-open-concept]") : null;
    if (conceptBtn) {
      openConcept(conceptBtn.dataset.openConcept, true);
      return;
    }
    const authorBtn = ev.target && ev.target.closest ? ev.target.closest("[data-pick-author]") : null;
    if (authorBtn) {
      state.bookAuthor = authorBtn.dataset.pickAuthor;
      state.bookLimit = 48;
      render();
      return;
    }
    const moreBtn = ev.target && ev.target.closest ? ev.target.closest("[data-books-more]") : null;
    if (moreBtn) {
      state.bookLimit = moreBtn.dataset.booksMore === "all" ? archive.books.length : state.bookLimit + 48;
      renderBooks();
      return;
    }
    const arcLink = ev.target && ev.target.closest ? ev.target.closest("[data-arc-link]") : null;
    if (arcLink) {
      const href = arcLink.dataset.arcLink || "";
      if (href.startsWith("#concept-")) {
        ev.preventDefault();
        openConcept(href.slice("#concept-".length), true);
      } else if (href === "#books" || href === "#courses") {
        ev.preventDefault();
        setTab(href.slice(1), true);
      }
    }
  });

  /* ==================== HASH ROUTING (#concepts, #books, #courses, #concept-<slug>) ==================== */

  function handleHashRoute(shouldScroll = true) {
    const h = location.hash || "";
    if (h.startsWith("#demo-")) {
      const demoId = h.slice("#demo-".length);
      if (hasConceptDemo(demoId)) {
        closeConcept(false);
        if (demoId === "epistemic-constellation") setTab("arc", false);
        else {
          lastTreatiseDemoId = demoId;
          setTab("concepts", false);
        }
        sectionWorkbench.setDemo(demoId);
        if (shouldScroll && workbenchEl) workbenchEl.scrollIntoView();
        return true;
      }
    }
    if (h.startsWith("#concept-")) {
      const slug = h.slice("#concept-".length);
      if (conceptBySlug.has(slug)) {
        setTab("concepts", false);
        if (shouldScroll) section.scrollIntoView();
        openConcept(slug, false);
        return true;
      }
    }
    if (h === "#concepts") {
      closeConcept(false);
      setTab("concepts", false);
      if (shouldScroll) section.scrollIntoView();
      return true;
    }
    if (h === "#books") {
      closeConcept(false);
      setTab("books", false);
      if (shouldScroll) section.scrollIntoView();
      return true;
    }
    if (h === "#courses") {
      closeConcept(false);
      setTab("courses", false);
      if (shouldScroll) section.scrollIntoView();
      return true;
    }
    if (h === "#synthesis-arc") {
      closeConcept(false);
      setTab("arc", false);
      if (shouldScroll) section.scrollIntoView();
      return true;
    }
    return false;
  }

  window.addEventListener("hashchange", () => handleHashRoute(true));

  // Initial render & deep-link check
  render();
  handleHashRoute(true);

  function getCommandEntries() {
    const out = [
      {
        title: `Essays, ${archive.books.length} Books & ${archive.courses.length} Open Courses`,
        sub: "Twelve policy proposals and essays (2019–2023), reading log and university coursework",
        keywords: "library books courses essays treatises reading list proposals",
        action: () => {
          setTab("concepts", true);
          section.scrollIntoView();
        },
      },
      {
        title: `Books Read Archive (${archive.books.length} Books · ${archive.stats.unique_authors} Authors)`,
        sub: "Search and filter all 644 foundational books by layer, shelf, or author",
        keywords: "books read reading list goodreads chomsky pinker feynman russell ambedkar dawkins",
        action: () => {
          setTab("books", true);
          section.scrollIntoView();
        },
      },
      {
        title: `Open University Courses (${archive.courses.length} Courses · ~10,000 Hours)`,
        sub: "MIT OCW, Open Yale, HarvardX, Stanford, University of Chicago, ETH Zurich, IIHS",
        keywords: "open courses mit yale harvard stanford eth delft iihs coursera edx",
        action: () => {
          setTab("courses", true);
          section.scrollIntoView();
        },
      },
      ...archive.concepts.map((c) => ({
        title: `Treatise: ${c.title}`,
        sub: `${c.context_note} · ${formatDate(c.date)} · ${c.read_minutes} min read`,
        keywords: `${c.slug} ${c.pillar_label} ${c.summary} ${(c.tags || []).join(" ")}`,
        action: () => {
          setTab("concepts", false);
          section.scrollIntoView();
          openConcept(c.slug, true);
        },
      })),
      ...archive.courses.map((c) => ({
        title: `Course: ${c.title}`,
        sub: `${c.institution} · ${c.instructor} (${c.platform})`,
        keywords: `${c.domain} ${c.institution} ${c.instructor} course`,
        action: () => {
          setTab("courses", true, { query: c.title });
          section.scrollIntoView();
        },
      })),
      ...(archive.stats.top_authors || []).map((a) => ({
        title: `Books by ${a.name} (${a.count} read)`,
        sub: "Filter the 644-book library archive by author",
        keywords: `book author ${a.name}`,
        action: () => {
          setTab("books", true, { author: a.name });
          section.scrollIntoView();
        },
      })),
      ...Object.values(CONCEPT_DEMOS).map((m) => ({
        title: `Interactive Model: ${m.shortLabel} (${m.year})`,
        sub: m.title,
        keywords: `demo model simulation ${m.id} ${m.shortLabel} ${m.eyebrow}`,
        action: () => {
          if (m.id !== "epistemic-constellation") lastTreatiseDemoId = m.id;
          sectionWorkbench.setDemo(m.id);
          if (workbenchEl) workbenchEl.scrollIntoView();
        },
      })),
    ];
    return out;
  }

  return {
    archive,
    openTab: (tab, preset) => {
      setTab(tab, true, preset);
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    openConcept,
    openConstellationLayer: (layerIdx) => {
      closeConcept(false);
      setTab("arc", false);
      if (sectionWorkbench && sectionWorkbench.setConstellationLayer) {
        sectionWorkbench.setConstellationLayer(layerIdx);
      }
      if (workbenchEl) workbenchEl.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    getCommandEntries,
  };
}
