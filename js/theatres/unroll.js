/**
 * Theatre 4: india-erolls-unroll
 * 4-act 3Blue1Brown proof of Native-Structure Elastic Lattice (1.2 ms),
 * Zero-OCR Visual Prototype Anchors, 17-Role Adversarial PageCritic,
 * and 9-Script Compact ONNX CTC + Viterbi BIO NER on 1 CPU core.
 */

import {
  PALETTE,
  clamp01,
  drawArrow,
  drawGlowCircle,
  drawPill,
  drawRoundRect,
  laggedStart,
  lerp,
  smooth,
} from "../stage-engine.js";

const COVER_SCRIPTS = {
  en: {
    name: "English",
    ms: "339.0 ms",
    acLabel: "Assembly Constituency No. & Name :",
    acVal: "11 - VADGAM (SC)",
    psLabel: "No. and Name of Polling Station :",
    psVal: "301 - KODARAM-4 (Primary School)",
    geoLabel: "Main Town / Village :",
    geoVal: "KODARAM · Taluka: VADGAM · PIN: 385410",
    counts: { m: 512, f: 486, t: 0, total: 998 },
  },
  hi: {
    name: "Hindi (देवनागरी)",
    ms: "410.6 ms",
    acLabel: "विधानसभा निर्वाचन क्षेत्र संख्या एवं नाम :",
    acVal: "42 - सुल्तानपुर",
    psLabel: "मतदान स्थल की संख्या और नाम :",
    psVal: "118 - प्राथमिक विद्यालय कक्ष 1",
    geoLabel: "मुख्य शहर / ग्राम :",
    geoVal: "रामपुर · तहसील: सदर · पिन: 228001",
    counts: { m: 468, f: 421, t: 1, total: 890 },
  },
  gu: {
    name: "Gujarati (ગુજરાતી)",
    ms: "491.3 ms",
    acLabel: "વિધાનસભા મતવિભાગ નંબર અને નામ :",
    acVal: "11 - વડગામ (SC)",
    psLabel: "મતદાન મથકનો નંબર અને નામ :",
    psVal: "301 - કોદરામ-4",
    geoLabel: "મુખ્ય ગામ / શહેર :",
    geoVal: "કોદરામ · તાલુકો: વડગામ · પિન: 385410",
    counts: { m: 512, f: 486, t: 0, total: 998 },
  },
};

export function createUnrollTheatre(benchmarks) {
  const un = benchmarks.unroll;
  const state = {
    lang: "gu",
    stretch: 0.25, // 0..1 vertical section stretch
    shift: 0.45, // 0.38..0.48 horizontal column divider shift
    rules: 11, // 10 | 11
  };

  const acts = [
    {
      shortLabel: "Act I",
      title: "Elastic Ruled-Grid Topology in 1.2 ms on 1 CPU Core",
      durationSec: 12.5,
      latex: "\\text{Recall}_{\\text{Gujarat 2024}} = \\frac{48,211}{48,211} = 100.00\\%,\\quad t_{\\text{grid}} = 1.2\\text{ ms}",
      formulaFallback: "48,211 / 48,211 (100.00%) Gujarat covers located; grid time = 1.2 ms",
      narration:
        "Indian electoral roll covers share a 10-, 11-, or 12-rule elastic skeleton. Detecting topology first beats blind cloud VLM raster OCR.",
    },
    {
      shortLabel: "Act II",
      title: "Zero-OCR Scale-Normalized Visual Prototype Anchors",
      durationSec: 12.5,
      latex: "\\text{NCC}(I,\\; P_s),\\quad s \\in \\{0.94,\\; 1.00,\\; 1.06\\},\\quad t_{\\text{layout}} = 20.08\\text{ ms}",
      formulaFallback: "Zero-OCR grayscale NCC anchors across scales {0.94, 1.00, 1.06} in 20.08 ms",
      narration:
        "Scale-normalized grayscale prototypes lock onto printed labels in English, Hindi, or Gujarati before a single character is read.",
    },
    {
      shortLabel: "Act III",
      title: "Geometric Rescues & 17-Role Adversarial PageCritic",
      durationSec: 13.5,
      latex: "\\text{Shifted Panels } (>0.435):\\; 98/98\\; (100\\%),\\quad \\text{Harmful Edits} = 0",
      formulaFallback: "98/98 shifted geography panels recovered; 1,331 colon/dash rescues; 0 harmful edits",
      narration:
        "Colon alignment, printed-dash splitting, and a 17-role Gumbel-Softmax PageCritic resolve clipped fields with zero harmful edits.",
    },
    {
      shortLabel: "Act IV",
      title: "Role-Conditioned 9-Script ONNX CTC & Elector Conservation",
      durationSec: 14.0,
      latex: "Z_j = H_j W_r + b_r \\;(-42.1\\%\\text{ edits}),\\quad M + F + T = \\text{Total } (99.88\\%)",
      formulaFallback: "Role-conditioned CTC (-42.1% edits on 16,705 crops) + M+F+T==Total (99.88%) in 0.41s",
      narration:
        "1–4 MB ONNX models read 9 Indian scripts offline. A 600 KB Viterbi BIO NER tags addresses and checks exact elector arithmetic.",
    },
  ];

  function render(ctx, { w, h, actIndex, t }) {
    const cov = COVER_SCRIPTS[state.lang];
    drawPill(
      ctx,
      `INDIA-EROLLS-UNROLL · ${cov.name.toUpperCase()} · ~0.41s / COVER ON 1 CPU CORE`,
      18,
      20,
      PALETTE.cyan
    );

    // Draw elastic cover schematic on left
    const px = 26;
    const py = 54;
    const pw = Math.min(w * 0.56, 400);
    const ph = h - 78;

    drawRoundRect(ctx, px, py, pw, ph, 10);
    ctx.fillStyle = "rgba(12, 19, 36, 0.94)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Compute elastic rule Y positions based on stretch & rule count
    const nRules = state.rules;
    const extraSec = state.stretch * 36;
    const ruleYs = [];
    for (let i = 0; i < nRules; i += 1) {
      const frac = i / (nRules - 1);
      const warp = i >= 3 && i <= 6 ? extraSec * ((i - 2) / 4) : i > 6 ? extraSec : 0;
      const y = py + 24 + frac * (ph - 48 - extraSec) + warp;
      ruleYs.push(y);
    }

    const splitX = px + pw * state.shift;

    // Draw horizontal elastic rules
    ruleYs.forEach((ry, i) => {
      const p = actIndex === 0 ? laggedStart(t, i, nRules, 0.08) : 1;
      ctx.strokeStyle = actIndex === 0 ? PALETTE.cyan : "rgba(88, 196, 221, 0.45)";
      ctx.lineWidth = actIndex === 0 ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(px + 10, ry);
      ctx.lineTo(lerp(px + 10, px + pw - 10, p), ry);
      ctx.stroke();
      if (actIndex === 0 && p > 0.7) {
        drawGlowCircle(ctx, px + 10, ry, 2.5, PALETTE.cyan, p);
        drawGlowCircle(ctx, splitX, ry, 2.5, PALETTE.gold, p);
      }
    });

    // Vertical column divider (drifts with state.shift)
    ctx.strokeStyle = state.shift > 0.435 ? PALETTE.gold : PALETTE.cyan;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(splitX, ruleYs[1]);
    ctx.lineTo(splitX, ruleYs[nRules - 2]);
    ctx.stroke();

    // Populate labels and crop boxes
    const fields = [
      { r: 0, label: cov.acLabel, val: cov.acVal, color: PALETTE.cyan },
      { r: 2, label: cov.psLabel, val: cov.psVal, color: PALETTE.gold },
      { r: 5, label: cov.geoLabel, val: cov.geoVal, color: PALETTE.emerald },
    ];
    fields.forEach((f, idx) => {
      const yTop = ruleYs[f.r] + 4;
      const yBot = ruleYs[Math.min(f.r + 2, nRules - 1)] - 4;
      const boxH = Math.max(24, yBot - yTop);
      // Printed boilerplate anchor (left)
      const showAnchor = actIndex >= 1;
      if (showAnchor) {
        const p = actIndex === 1 ? laggedStart(t, idx, 3, 0.25) : 1;
        drawRoundRect(ctx, px + 14, yTop, splitX - px - 20, boxH, 5);
        ctx.fillStyle = `rgba(244, 196, 48, ${0.14 * p})`;
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '10px "Plus Jakarta Sans", "Noto Indic", sans-serif';
      ctx.fillText(f.label, px + 18, yTop + 15, splitX - px - 28);

      // Variable value crop (right of splitX)
      const valX = splitX + 8;
      const valW = px + pw - valX - 14;
      if (actIndex >= 2) {
        drawRoundRect(ctx, valX, yTop, valW, boxH, 5);
        ctx.fillStyle = `${f.color}22`;
        ctx.fill();
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 10px "JetBrains Mono", "Noto Indic", monospace';
      ctx.fillText(f.val, valX + 6, yTop + 16, valW - 12);
    });

    // Bottom Elector Arithmetic Table inside cover
    const cntY = ruleYs[nRules - 2] + 6;
    const c = cov.counts;
    const sumOk = c.m + c.f + c.t === c.total;
    drawRoundRect(ctx, px + 14, cntY, pw - 28, 28, 6);
    ctx.fillStyle = actIndex === 3 && sumOk ? PALETTE.emeraldFill : "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = actIndex === 3 && sumOk ? PALETTE.emerald : PALETTE.gridStrong;
    ctx.stroke();
    ctx.fillStyle = PALETTE.emerald;
    ctx.font = '700 10px "JetBrains Mono", "Noto Indic", monospace';
    ctx.fillText(`M:${c.m} + F:${c.f} + T:${c.t} == ${c.total}  ✓ EXACT`, px + 24, cntY + 18);

    // Right column: Stage-specific mathematical telemetry
    const rx = px + pw + 18;
    const rw = Math.max(150, w - rx - 18);
    drawRoundRect(ctx, rx, py, rw, ph, 10);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '700 11px "JetBrains Mono", "Noto Indic", monospace';
    ctx.fillText("PIPELINE TELEMETRY", rx + 14, py + 26);

    const rows = [
      ["Detected Skeleton", `${state.rules}-Rule Elastic Grid`, PALETTE.cyan],
      ["Column Divider", `x = ${state.shift.toFixed(2)} ${state.shift > 0.435 ? "(SHIFTED)" : "(STD)"}`, state.shift > 0.435 ? PALETTE.gold : PALETTE.emerald],
      ["Gujarat 48K Recall", `${un.gujarat_48k.covers.toLocaleString()} / 48,211 (100%)`, PALETTE.emerald],
      ["Shifted Geo Panels", `${un.gujarat_48k.shifted_geo_recovered} (100% locked)`, PALETTE.gold],
      ["Delhi 16.7K Crops", `-${un.delhi_electors.edit_reduction_pct}% edits (1.09 MB)`, PALETTE.violet],
      ["Indic NER (HI / GU)", `${un.ner_per_f1.hi} / ${un.ner_per_f1.gu} PER F1`, PALETTE.cyan],
      ["Offline CPU Latency", `${cov.ms} (${cov.name})`, PALETTE.emerald],
    ];
    rows.forEach(([k, v, col], idx) => {
      const y = py + 48 + idx * 45;
      const p = laggedStart(t, idx, rows.length, 0.08);
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * p;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '10px "JetBrains Mono", "Noto Indic", monospace';
      ctx.fillText(k, rx + 14, y + 10);
      ctx.fillStyle = col;
      ctx.font = '700 11px "JetBrains Mono", "Noto Indic", monospace';
      ctx.fillText(v, rx + 14, y + 26);
      ctx.restore();
    });
  }

  function buildSandbox(container, api) {
    document.fonts.load('11px "Noto Indic"', "કख").then(api.redraw);
    // Language switcher
    const langGroup = document.createElement("div");
    langGroup.className = "sandbox-group";
    langGroup.innerHTML = `
      <div class="sandbox-label"><span>Multi-Script Cover Switcher</span><span>9 ONNX Scripts</span></div>
      <div class="pill-row" id="unroll-lang-pills" style="margin-bottom:10px"></div>
      <div class="chip-list">${un.scripts.map((s) => `<span class="chip">${s}</span>`).join("")}</div>
    `;
    const langPills = langGroup.querySelector("#unroll-lang-pills");
    Object.entries(COVER_SCRIPTS).forEach(([code, info]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `toggle-pill${code === state.lang ? " active" : ""}`;
      btn.textContent = `${info.name} (${info.ms})`;
      btn.addEventListener("click", () => {
        langPills.querySelectorAll(".toggle-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.lang = code;
        api.redraw();
      });
      langPills.appendChild(btn);
    });
    container.appendChild(langGroup);

    // Elastic Distortion Sliders
    const distGroup = document.createElement("div");
    distGroup.className = "sandbox-group";
    distGroup.innerHTML = `
      <div class="sandbox-label"><span>Elastic Deformation Stress Test</span><span>Live Lock</span></div>
      <div class="slider-row">
        <div class="slider-meta"><span>Vertical Section Stretch</span><strong class="num" id="unroll-stretch-v">25%</strong></div>
        <input type="range" id="unroll-stretch" min="0" max="100" value="25" aria-label="Vertical Section Stretch">
      </div>
      <div class="slider-row">
        <div class="slider-meta"><span>Column Divider Shift (&gt;0.435)</span><strong class="num" id="unroll-shift-v">0.45</strong></div>
        <input type="range" id="unroll-shift" min="36" max="49" value="45" aria-label="Column Divider Shift">
      </div>
      <div class="pill-row" style="margin-top:8px">
        <button type="button" class="toggle-pill" id="unroll-r10">10-Rule Variant</button>
        <button type="button" class="toggle-pill active" id="unroll-r11">11-Rule Variant (16/16)</button>
      </div>
      <div class="status-banner pass" id="unroll-lock-msg" style="margin-top:10px">
        <strong>100.00% ELASTIC LOCK</strong><br>Shifted panel &gt;0.435 and 11-rule skeleton resolved with zero OCR boilerplate drift.
      </div>
    `;
    const sEl = distGroup.querySelector("#unroll-stretch");
    const svEl = distGroup.querySelector("#unroll-stretch-v");
    const shEl = distGroup.querySelector("#unroll-shift");
    const shvEl = distGroup.querySelector("#unroll-shift-v");
    const r10 = distGroup.querySelector("#unroll-r10");
    const r11 = distGroup.querySelector("#unroll-r11");

    sEl.addEventListener("input", () => {
      state.stretch = Number(sEl.value) / 100;
      svEl.textContent = `${sEl.value}%`;
      api.redraw();
    });
    shEl.addEventListener("input", () => {
      state.shift = Number(shEl.value) / 100;
      shvEl.textContent = state.shift.toFixed(2);
      api.redraw();
    });
    r10.addEventListener("click", () => {
      state.rules = 10;
      r10.classList.add("active");
      r11.classList.remove("active");
      api.redraw();
    });
    r11.addEventListener("click", () => {
      state.rules = 11;
      r11.classList.add("active");
      r10.classList.remove("active");
      api.redraw();
    });
    container.appendChild(distGroup);
  }

  return {
    id: "unroll",
    title: "india-erolls-unroll",
    subtitle: "Native-structure elastic lattice parser, zero-OCR anchors, and 1–4 MB ONNX CTC readers across 48,211 Gujarat covers.",
    links: [
      { label: "GitHub (AGPL-3.0) ↗", url: "https://github.com/amitportal/india-erolls-unroll" },
      { label: "HF 11 ONNX Models ↗", url: "https://huggingface.co/amitportal/india-erolls-unroll" },
      { label: "Dataverse DOI ↗", url: "https://doi.org/10.7910/DVN/DPZ0QA" },
    ],
    acts,
    render,
    buildSandbox,
  };
}
