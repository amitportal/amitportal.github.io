/**
 * Reusable on-demand Marimo WebAssembly (Pyodide) interactive app & code launcher.
 * Every notebook opens as a ready-to-play interactive app by default (--mode run),
 * with a one-click "Edit Python Code" switch in the modal top bar (--mode edit).
 */

const BASE_APPS = {
  form20former_applet: {
    badge: "Interactive Browser App · Form20Former v2",
    codeBadge: "Editable Python Code · Form20Former v2",
    title: "Form20Former v2 — Fast Booth-Result Digitisation App",
    codeSlug: "form20former_notebook",
    wasmUrl: "./wasm/form20former_applet.html",
    codeUrl: "./wasm/form20former_notebook.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/form20former_applet.py",
  },
  nyay_land_mechanisms: {
    badge: "Interactive Browser App · Policy Simulator",
    codeBadge: "Editable Python Code · NYAY & Land Reform",
    title: "Test Self-Declared Income & Land Taxes Live (NYAY & Land Reform)",
    codeSlug: "nyay_land_mechanisms_code",
    wasmUrl: "./wasm/nyay_land_mechanisms.html",
    codeUrl: "./wasm/nyay_land_mechanisms_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/nyay_land_mechanisms.py",
  },
  time_delimited_currency: {
    badge: "Interactive Browser App · Monetary Design",
    codeBadge: "Editable Python Code · Time-Limited Banknotes",
    title: "Time-Limited Banknotes — Everyday Markets vs Hidden Cash Hoards",
    codeSlug: "time_delimited_currency_code",
    wasmUrl: "./wasm/time_delimited_currency.html",
    codeUrl: "./wasm/time_delimited_currency_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/time_delimited_currency.py",
  },
  public_information_tax: {
    badge: "Interactive Browser App · Public Data & AI",
    codeBadge: "Editable Python Code · Public Info Tax & Booth Check",
    title: "Public Information Tax — Cheap Booth-Result Tools vs Cloud AI",
    codeSlug: "public_information_tax_code",
    wasmUrl: "./wasm/public_information_tax.html",
    codeUrl: "./wasm/public_information_tax_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/public_information_tax.py",
  },
  delimitation_link_cost: {
    badge: "Interactive Browser App · Governance",
    codeBadge: "Editable Python Code · India Open Delimitation",
    title: "India Open Delimitation — Fair Seat Sizes & State Representation",
    codeSlug: "delimitation_link_cost_code",
    wasmUrl: "./wasm/delimitation_link_cost.html",
    codeUrl: "./wasm/delimitation_link_cost_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/delimitation_link_cost.py",
  },
  corestack_01_introduction: {
    badge: "Interactive Browser App · CoRE Stack 01",
    codeBadge: "Editable Python Code · CoRE Stack 01",
    title: "CoRE Stack 01 — Explore Tehsil Data APIs & Catalog Layers",
    codeSlug: "corestack_01_introduction_code",
    wasmUrl: "./wasm/corestack_01_introduction.html",
    codeUrl: "./wasm/corestack_01_introduction_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/corestack_01_introduction.py",
  },
  corestack_02_know_your_micro_watershed: {
    badge: "Interactive Browser App · CoRE Stack 02",
    codeBadge: "Editable Python Code · CoRE Stack 02",
    title: "CoRE Stack 02 — Know Your Micro-Watershed (Water Balance & Links)",
    codeSlug: "corestack_02_know_your_micro_watershed_code",
    wasmUrl: "./wasm/corestack_02_know_your_micro_watershed.html",
    codeUrl: "./wasm/corestack_02_know_your_micro_watershed_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/corestack_02_know_your_micro_watershed.py",
  },
  corestack_03_surface_waterbodies: {
    badge: "Interactive Browser App · CoRE Stack 03",
    codeBadge: "Editable Python Code · CoRE Stack 03",
    title: "CoRE Stack 03 — Surface Waterbodies & Seasonal Storage",
    codeSlug: "corestack_03_surface_waterbodies_code",
    wasmUrl: "./wasm/corestack_03_surface_waterbodies.html",
    codeUrl: "./wasm/corestack_03_surface_waterbodies_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/corestack_03_surface_waterbodies.py",
  },
  corestack_04_know_your_village: {
    badge: "Interactive Browser App · CoRE Stack 04",
    codeBadge: "Editable Python Code · CoRE Stack 04",
    title: "CoRE Stack 04 — Know Your Village (Facilities, Survey & Livestock)",
    codeSlug: "corestack_04_know_your_village_code",
    wasmUrl: "./wasm/corestack_04_know_your_village.html",
    codeUrl: "./wasm/corestack_04_know_your_village_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/corestack_04_know_your_village.py",
  },
  corestack_05_use_stac: {
    badge: "Interactive Browser App · CoRE Stack 05",
    codeBadge: "Editable Python Code · CoRE Stack 05",
    title: "CoRE Stack 05 — Search & Style Map Layers Through STAC",
    codeSlug: "corestack_05_use_stac_code",
    wasmUrl: "./wasm/corestack_05_use_stac.html",
    codeUrl: "./wasm/corestack_05_use_stac_code.html",
    sourceUrl: "https://github.com/amitportal/amitportal.github.io/blob/main/notebooks/corestack_05_use_stac.py",
  },
};

export const MARIMO_NOTEBOOKS = {};
for (const [appSlug, cfg] of Object.entries(BASE_APPS)) {
  MARIMO_NOTEBOOKS[appSlug] = {
    mode: "app",
    appSlug,
    codeSlug: cfg.codeSlug,
    badge: cfg.badge,
    title: cfg.title,
    wasmUrl: cfg.wasmUrl,
    sourceUrl: cfg.sourceUrl,
  };
  MARIMO_NOTEBOOKS[cfg.codeSlug] = {
    mode: "edit",
    appSlug,
    codeSlug: cfg.codeSlug,
    badge: cfg.codeBadge,
    title: `${cfg.title} (Editable Python Code)`,
    wasmUrl: cfg.codeUrl,
    sourceUrl: cfg.sourceUrl,
  };
}

export function initMarimoRunner() {
  const backdrop = document.getElementById("marimo-modal-backdrop");
  const titleEl = document.getElementById("marimo-modal-title");
  const editToggleEl = document.getElementById("marimo-edit-code");
  const openTabEl = document.getElementById("marimo-open-tab");
  const sourceEl = document.getElementById("marimo-source-link");
  const closeBtn = document.getElementById("marimo-modal-close");
  const loadingEl = document.getElementById("marimo-loading");
  const iframe = document.getElementById("marimo-iframe");
  if (!backdrop || !iframe || !closeBtn) return { open: () => {}, close: () => {} };

  let opener = null;
  let currentSlug = null;

  const open = (slug, triggerEl = null) => {
    const meta = MARIMO_NOTEBOOKS[slug];
    if (!meta) return false;
    if (triggerEl) opener = triggerEl;
    else if (!backdrop.classList.contains("open")) opener = document.activeElement;
    currentSlug = slug;
    const isCode = meta.mode === "edit";
    const badgeEl = backdrop.querySelector(".marimo-title-wrap .badge");
    if (badgeEl) badgeEl.textContent = meta.badge;
    if (titleEl) titleEl.textContent = meta.title;
    if (openTabEl) openTabEl.href = meta.wasmUrl;
    if (sourceEl) sourceEl.href = meta.sourceUrl;
    if (editToggleEl) {
      editToggleEl.textContent = isCode ? "Switch to App View ▶" : "Edit Python Code ✎";
      editToggleEl.dataset.targetSlug = isCode ? meta.appSlug : meta.codeSlug;
      editToggleEl.title = isCode
        ? "Return to the clean ready-to-play app view"
        : "Open the editable Python notebook to modify formulas and code";
    }
    if (loadingEl) {
      loadingEl.textContent = isCode
        ? "Loading editable Python code in your browser… Modify any cell and run it live."
        : "Starting interactive app in your browser… (Click 'Edit Python Code' above any time to inspect or edit the code.)";
      loadingEl.hidden = false;
    }
    if (iframe.dataset.loadedSlug !== slug) {
      iframe.src = meta.wasmUrl;
      iframe.dataset.loadedSlug = slug;
    } else if (loadingEl) {
      loadingEl.hidden = true;
    }
    backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
    closeBtn.focus();
    return true;
  };

  const close = () => {
    if (!backdrop.classList.contains("open")) return;
    backdrop.classList.remove("open");
    const readerOpen = Boolean(document.querySelector(".concept-modal-backdrop.open"));
    if (!readerOpen) document.body.style.overflow = "";
    opener?.focus({ preventScroll: true });
  };

  if (editToggleEl) {
    editToggleEl.addEventListener("click", () => {
      const target = editToggleEl.dataset.targetSlug;
      if (target && target !== currentSlug) open(target);
    });
  }

  iframe.addEventListener("load", () => {
    if (loadingEl) loadingEl.hidden = true;
  });

  document.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("[data-open-marimo]") : null;
    if (!btn) return;
    ev.preventDefault();
    open(btn.dataset.openMarimo, btn);
  });

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && backdrop.classList.contains("open")) {
      ev.stopImmediatePropagation();
      close();
    }
  });

  return { open, close };
}
