/**
 * Theatre 3: india-boothresults (Form20Former v2)
 * 4-act 3Blue1Brown proof of PDF Tax forensics, 4-way Hough + Blankness Guard,
 * 7.03 MB pure-NumPy 2D Axial Attention, and Split-Conformal Zero-Hallucination Gate.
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

const FAULT_MODES = [
  { id: "clean", label: "Clean Verified Table", kind: "pass" },
  { id: "abdasa", label: "Abdasa 2007 RO =SUM() Bug", kind: "warn" },
  { id: "blank2zero", label: "OCR Blank->0 Fabrication", kind: "block" },
  { id: "smudge", label: "Digit Smudge (+40 err)", kind: "block" },
  { id: "rotated", label: "90° Borderless Vector PDF", kind: "pass" },
];

export function createForm20Theatre(benchmarks) {
  const f20 = benchmarks.form20;
  const state = {
    mode: "clean",
    customDelta: 0,
    mutatedRow: -1,
  };

  function getActiveTable() {
    if (state.mode === "abdasa") {
      const a = f20.abdasa_2007_row;
      return {
        title: a.station,
        cols: a.candidates,
        rows: [
          {
            booth: "1",
            votes: [...a.votes],
            printedTotal: a.printed_total,
            trueSum: a.true_sum,
            status: "SOURCE_FORMULA_TRUNCATION",
            nonconformity: 0.996,
            note: a.defect,
          },
        ],
      };
    }

    const baseRows = f20.sample_table.map((r, i) => {
      const votes = [...r.votes, r.nota];
      let printedTotal = r.total;
      let blankFabrication = false;
      if (state.mode === "blank2zero" && i === 1) {
        votes[3] = 0; // Fabricated zero on blank cell -> triggers guard
        blankFabrication = true;
      }
      if (state.mode === "smudge" && i === 2) {
        votes[0] += 40;
      }
      if (state.mutatedRow === i) {
        votes[1] = Math.max(0, votes[1] + state.customDelta);
      }
      const trueSum = votes.reduce((acc, v) => acc + v, 0);
      const residual = Math.abs(trueSum - printedTotal);
      const nonconformity = blankFabrication
        ? 0.995
        : residual > 0
        ? Math.min(0.999, 0.88 + residual * 0.002)
        : 0.0399;
      return {
        booth: r.booth,
        votes,
        printedTotal,
        trueSum,
        residual,
        blankFabrication,
        nonconformity,
        status:
          blankFabrication
            ? "ABSTAIN: BLANK_TO_ZERO_GUARD"
            : residual > 0
            ? "ABSTAIN: CONSERVATION_FAIL"
            : "ACCEPTED_VERIFIED",
      };
    });

    return {
      title:
        state.mode === "rotated"
          ? "Pre-2008 90° Rotated Borderless Vector PDF (Recovered)"
          : "Gujarat Form 20 · Polling Station Result Sheet",
      cols: ["C1", "C2", "C3", "C4", "C5", "NOTA"],
      rows: baseRows,
    };
  }

  const acts = [
    {
      shortLabel: "Act I",
      title: "Forensic Audit: Real Returning Officer =SUM() Bugs",
      durationSec: 13.5,
      latex: "35 + 17 + 79 + 247 + 93 + 32 = 503 \\neq 131_{\\text{printed}}\\quad (\\text{2007 AC 1 Abdasa})",
      formulaFallback: "35+17+79+247+93+32 = 503 != 131 printed (RO Excel =SUM() bug)",
      narration:
        "Auditing 6,238 pages across 30 Gujarat elections exposed Returning Officer Excel =SUM() bugs, backwards vertical text, and wrong uploads.",
    },
    {
      shortLabel: "Act II",
      title: "4-Way Hough Deskew & Visual Blankness Guard",
      durationSec: 13.0,
      latex: "\\text{Blank P/R} = 100.0\\% / 100.0\\%,\\quad \\theta_{\\text{4-way}} = 98.45\\%\\; (8.39\\text{ MB})",
      formulaFallback: "Form20VisualCellNetV2 (8.39 MB): 100% Blank P/R, 98.45% 4-way orientation",
      narration:
        "Form20VisualCellNetV2 corrects 90°/180°/270° scans and blocks empty cells from turning into fake zeros before BiGRU-CTC digit decoding.",
    },
    {
      shortLabel: "Act III",
      title: "7.03 MB Pure-NumPy 2D Row+Column Axial Attention",
      durationSec: 14.0,
      latex: "H^{(l)} = \\text{Attn}_{\\text{col}}\\big(\\text{Attn}_{\\text{row}}(H^{(l-1)})\\big),\\quad 60.25\\text{ ms CPU}",
      formulaFallback: "Form20AxialFormer-Nano (7.03 MB pure-NumPy): 99.87% col, 99.93% row, 60.25 ms",
      narration:
        "Alternating row and column self-attention classifies 15 column roles and 10 row roles on CPU with zero PyTorch dependency.",
    },
    {
      shortLabel: "Act IV",
      title: "Split-Conformal Zero-Hallucination Gate",
      durationSec: 14.5,
      latex: "\\sum_{c} V_{b,c} + V_{b,\\text{NOTA}} = T_b,\\quad s_{\\text{clean}}=0.0399 \\ll \\tau \\ll 0.9953=s_{\\text{corrupt}}",
      formulaFallback: "Sum(V_bc) + NOTA = T_b; clean 0.0399 << threshold << 0.9953 corrupt (0/97 false accepts)",
      narration:
        "Every table passes 13 accounting laws and a calibrated conformal gate. Held-out testing recorded 0 silent false accepts out of 97 corrupt tables.",
    },
  ];

  function render(ctx, { w, h, actIndex, t }) {
    drawPill(ctx, "FORM20FORMER v2 (v0.4.0) · 7.03 MB PURE-NUMPY · 0.000% FALSE ACCEPTS", 18, 20, PALETTE.cyan);
    const tbl = getActiveTable();

    if (actIndex === 0) {
      // Forensic Abdasa 2007 =SUM() truncation proof
      const bx = 26;
      const by = 56;
      const bw = w - 52;
      drawRoundRect(ctx, bx, by, bw, 178, 12);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText("FORENSIC DISCOVERY · 2007 AC 1 ABDASA · BOOTH 1 (CHER NANI)", bx + 16, by + 26);

      const a = f20.abdasa_2007_row;
      const cellW = Math.min(82, (bw - 150) / 6);
      a.votes.forEach((v, idx) => {
        const p = laggedStart(t, idx, 6, 0.14);
        const cx = bx + 16 + idx * (cellW + 6);
        const cy = by + 48;
        const inRoRange = idx < 3;
        drawRoundRect(ctx, cx, cy, cellW, 56, 7);
        ctx.fillStyle = inRoRange ? PALETTE.coralFill : PALETTE.cyanFill;
        ctx.fill();
        ctx.strokeStyle = inRoRange ? PALETTE.coral : PALETTE.cyan;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(a.candidates[idx], cx + 8, cy + 18);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.fillText(String(Math.round(v * p)), cx + 8, cy + 42);
      });

      const tx = bx + 16 + 6 * (cellW + 6) + 8;
      drawRoundRect(ctx, tx, by + 48, Math.max(82, bx + bw - tx - 14), 56, 7);
      ctx.fillStyle = PALETTE.coralFill;
      ctx.fill();
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText("PRINTED TOTAL", tx + 8, by + 66);
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText("131 ≠ 503", tx + 8, by + 90);

      // Bracket showing RO =SUM(C1:E1)
      const brW = 3 * cellW + 12;
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 16, by + 114);
      ctx.lineTo(bx + 16, by + 122);
      ctx.lineTo(bx + 16 + brW, by + 122);
      ctx.lineTo(bx + 16 + brW, by + 114);
      ctx.stroke();
      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("RO Excel =SUM(A:C) = 35+17+79 = 131 (truncated 3 candidates!)", bx + 16, by + 144);
      ctx.fillStyle = PALETTE.emerald;
      ctx.fillText("Form20Former flags source_defect_flags instead of silently corrupting totals.", bx + 16, by + 164);

      // Unlock summary cards
      const stats = [
        ["6,238", "Pages Audited (30 Elections)", PALETTE.cyan],
        ["413,295", "Gujarat Booths Unlocked", PALETTE.emerald],
        ["4.11M", "Verified Vote Rows Archived", PALETTE.gold],
      ];
      const sw = (bw - 24) / 3;
      stats.forEach(([val, lbl, col], i) => {
        const sx = bx + i * (sw + 12);
        const sy = 256;
        drawRoundRect(ctx, sx, sy, sw, 108, 10);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillText(val, sx + 14, sy + 44);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(lbl, sx + 14, sy + 76);
      });
      return;
    }

    if (actIndex === 1) {
      // 4-way Hough rotation recovery + Blankness Guard
      const cx = w * 0.28;
      const cy = h * 0.54;
      const angle = lerp(Math.PI / 2, 0, smooth(clamp01(t * 1.4)));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      drawRoundRect(ctx, -84, -104, 168, 208, 8);
      ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
      ctx.fill();
      ctx.strokeStyle = angle < 0.08 ? PALETTE.emerald : PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(angle > 0.3 ? "'latoT' / )ATON(" : "FORM 20 · DESKEWED", -66, -78);
      for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          const rx = -66 + c * 34;
          const ry = -56 + r * 30;
          const isBlank = r === 2 && c === 2;
          ctx.strokeStyle = isBlank ? PALETTE.emerald : "rgba(148,163,184,0.35)";
          ctx.strokeRect(rx, ry, 30, 24);
          ctx.fillStyle = isBlank ? PALETTE.emerald : PALETTE.ink;
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillText(isBlank ? "Ø" : String((r * 7 + c * 13 + 19) % 99), rx + 7, ry + 15);
        }
      }
      ctx.restore();

      const rx = w * 0.52;
      const rw = w - rx - 24;
      drawPill(ctx, "HOUGH DESKEW + VISUAL CELL NET v2", rx, 66, PALETTE.cyan);
      const specs = [
        ["Model Footprint", "8.39 MB FP16 (4.39M params)", PALETTE.cyan],
        ["4-Way Orientation Acc.", "98.45% (0° / 90° / 180° / 270°)", PALETTE.gold],
        ["Blankness Guard P/R", "100.0% / 100.0% (0 fake zeros)", PALETTE.emerald],
        ["Exact Cell Sequence", "95.53% on 4,050 real crops", PALETTE.violet],
      ];
      specs.forEach(([k, v, col], i) => {
        const y = 96 + i * 74;
        const p = laggedStart(t, i, specs.length, 0.18);
        drawRoundRect(ctx, rx, y, rw, 60, 9);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = p > 0.3 ? col : PALETTE.slate;
        ctx.stroke();
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(k, rx + 12, y + 22);
        ctx.fillStyle = col;
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillText(v, rx + 12, y + 44);
      });
      return;
    }

    if (actIndex === 2) {
      // 2D Row + Column Axial Attention Wave over live table
      const gx = 30;
      const gy = 72;
      const cols = 7;
      const rows = 5;
      const cw = Math.min(72, (w - 96) / cols);
      const ch = 44;
      const activeR = Math.floor((t * 8) % rows);
      const activeC = Math.floor((t * 10) % cols);

      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("ROW ATTENTION (CYAN) × COLUMN ATTENTION (GOLD) · PURE NUMPY CPU", gx, 56);

      const headers = ["BOOTH", "C1", "C2", "C3", "C4", "NOTA", "TOTAL"];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = gx + c * (cw + 5);
          const y = gy + r * (ch + 5);
          const isRow = r === activeR;
          const isCol = c === activeC;
          let fill = "rgba(15, 23, 42, 0.9)";
          let stroke = "rgba(148, 163, 184, 0.28)";
          if (isRow && isCol) {
            fill = PALETTE.emeraldFill;
            stroke = PALETTE.emerald;
          } else if (isRow) {
            fill = PALETTE.cyanFill;
            stroke = PALETTE.cyan;
          } else if (isCol) {
            fill = PALETTE.goldFill;
            stroke = PALETTE.gold;
          }
          drawRoundRect(ctx, x, y, cw, ch, 6);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = isRow || isCol ? 1.8 : 1;
          ctx.stroke();

          ctx.fillStyle = r === 0 ? PALETTE.gold : PALETTE.ink;
          ctx.font = r === 0 ? '700 10px "JetBrains Mono", monospace' : '11px "JetBrains Mono", monospace';
          let label = headers[c];
          if (r > 0) {
            const rowObj = f20.sample_table[r - 1];
            label =
              c === 0
                ? rowObj.booth
                : c < 5
                ? String(rowObj.votes[c - 1])
                : c === 5
                ? String(rowObj.nota)
                : String(rowObj.total);
          }
          ctx.fillText(label, x + 9, y + 26);
        }
      }

      // Draw attention arcs along active row and active column
      const ay = gy + activeR * (ch + 5) + ch / 2;
      drawArrow(ctx, gx + 10, ay, gx + (cols - 1) * (cw + 5) + cw - 10, ay, PALETTE.cyan, 1, 1.8);
      const ax = gx + activeC * (cw + 5) + cw / 2;
      drawArrow(ctx, ax, gy + 8, ax, gy + (rows - 1) * (ch + 5) + ch - 8, PALETTE.gold, 1, 1.8);

      // Footer metrics (wrap cleanly on narrow mobile canvases)
      const fy = gy + rows * (ch + 5) + 20;
      if (w >= 600) {
        drawPill(ctx, "NANO FP16: 7.03 MB · 0 PYTORCH", gx, fy, PALETTE.emerald);
        drawPill(ctx, "COL: 99.87% · ROW: 99.93%", gx + 230, fy, PALETTE.cyan);
        drawPill(ctx, "LATENCY: 60.25 ms/TABLE", gx + 430, fy, PALETTE.gold);
      } else {
        drawPill(ctx, "NANO: 7.03 MB · 60.25 ms CPU", gx, fy, PALETTE.emerald);
        drawPill(ctx, "COL: 99.87% · ROW: 99.93%", gx, fy + 26, PALETTE.cyan);
      }
      return;
    }

    // Act IV: Split-Conformal Zero-Hallucination Gate (Live responsive to Fault-Injection Sandbox!)
    const maxNonconf = Math.max(...tbl.rows.map((r) => r.nonconformity));
    const passesGate = maxNonconf < f20.conformal.threshold;

    // Draw Conformal Nonconformity Number Line (0.0 -> 1.0)
    const lx = 34;
    const lw = w - 68;
    const ly = 116;

    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(tbl.title, lx, 62);

    // Clean zone vs Abstain zone
    const tauX = lx + f20.conformal.threshold * lw;
    drawRoundRect(ctx, lx, ly - 14, tauX - lx, 28, 6);
    ctx.fillStyle = PALETTE.emeraldFill;
    ctx.fill();
    drawRoundRect(ctx, tauX, ly - 14, lx + lw - tauX, 28, 6);
    ctx.fillStyle = PALETTE.coralFill;
    ctx.fill();

    // Threshold vertical bar
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tauX, ly - 32);
    ctx.lineTo(tauX, ly + 32);
    ctx.stroke();
    drawPill(ctx, "CONFORMAL GATE τ = 0.35", tauX, ly - 40, PALETTE.gold, "center");

    // Reference dots: Clean median (0.0399) and Corrupt min (0.9953)
    const cleanX = lx + f20.conformal.clean_median * lw;
    const corruptX = lx + f20.conformal.corrupt_min * lw;
    drawGlowCircle(ctx, cleanX, ly, 5, PALETTE.emerald, 0.8);
    drawGlowCircle(ctx, corruptX, ly, 5, PALETTE.coral, 0.8);
    ctx.fillStyle = PALETTE.emerald;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText("Clean median 0.0399", lx, ly + 34);
    ctx.fillStyle = PALETTE.coral;
    ctx.textAlign = "right";
    ctx.fillText("Corrupt min 0.9953 (0/97 false accepts)", lx + lw, ly + 34);
    ctx.textAlign = "left";

    // Active sample marker
    const curScore = lerp(0.0399, maxNonconf, smooth(clamp01(t * 1.4)));
    const curX = lx + curScore * lw;
    drawGlowCircle(ctx, curX, ly, 9, passesGate ? PALETTE.emerald : PALETTE.coral, 1);

    // Per-row conservation check cards
    const startY = 186;
    tbl.rows.forEach((row, idx) => {
      const ry = startY + idx * 54;
      const ok = row.nonconformity < f20.conformal.threshold;
      const col = state.mode === "abdasa" ? PALETTE.gold : ok ? PALETTE.emerald : PALETTE.coral;
      drawRoundRect(ctx, lx, ry, lw, 44, 8);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(
        `Booth ${row.booth} · ΣVotes = ${row.trueSum} vs Printed = ${row.printedTotal}`,
        lx + 12,
        ry + 18
      );
      ctx.fillStyle = col;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(`${row.status} · nonconformity = ${row.nonconformity.toFixed(4)}`, lx + 12, ry + 34);
    });

    drawPill(
      ctx,
      passesGate
        ? "GATE VERDICT: VERIFIED PASS · ocr_source_acceptance = False"
        : "GATE VERDICT: ABSTAIN / FLAG DEFECT · ZERO SILENT CORRUPTION",
      lx,
      h - 24,
      passesGate ? PALETTE.emerald : PALETTE.coral
    );
  }

  function buildSandbox(container, api) {
    const modeGroup = document.createElement("div");
    modeGroup.className = "sandbox-group";
    modeGroup.innerHTML = `
      <div class="sandbox-label"><span>Fault-Injection Sandbox</span><span>Live Gate</span></div>
      <div class="pill-row" id="f20-mode-pills"></div>
      <div class="status-banner pass" id="f20-status" style="margin-top:10px"></div>
    `;
    const pills = modeGroup.querySelector("#f20-mode-pills");
    const statusEl = modeGroup.querySelector("#f20-status");

    const tblGroup = document.createElement("div");
    tblGroup.className = "sandbox-group";
    tblGroup.innerHTML = `
      <div class="sandbox-label"><span>Click Any Cell to Perturb (+10 Votes)</span><span>Conservation</span></div>
      <div id="f20-table-wrap"></div>
    `;
    const tblWrap = tblGroup.querySelector("#f20-table-wrap");

    const refresh = (jump = false) => {
      const tbl = getActiveTable();
      const maxNc = Math.max(...tbl.rows.map((r) => r.nonconformity));
      const pass = maxNc < f20.conformal.threshold;
      statusEl.className = `status-banner ${state.mode === "abdasa" ? "warn" : pass ? "pass" : "block"}`;
      statusEl.innerHTML =
        state.mode === "abdasa"
          ? `<strong>SOURCE_FORMULA_TRUNCATION FLAGGED</strong><br>${f20.abdasa_2007_row.defect}. Preserved honestly without silent overwrite.`
          : pass
          ? `<strong>CONFORMAL GATE PASS (s = ${maxNc.toFixed(4)} &lt; 0.35)</strong><br>Every booth satisfies exact horizontal vote conservation.`
          : `<strong>GATE ABSTENTION TRIGGERED (s = ${maxNc.toFixed(4)} &gt; 0.35)</strong><br>Zero silent false accepts. Routed to human /admin review queue.`;

      let html = `<table class="interactive-table"><thead><tr><th>Booth</th><th>C1</th><th>C2</th><th>Sum</th><th>Printed</th></tr></thead><tbody>`;
      tbl.rows.forEach((row, idx) => {
        const diff = row.trueSum !== row.printedTotal;
        html += `<tr>
          <td>${row.booth}</td>
          <td>${row.votes[0]}</td>
          <td><button type="button" class="cell-btn" data-row="${idx}" title="Click to toggle +10 vote perturbation">${row.votes[1]} ✎</button></td>
          <td style="color:${diff ? "var(--coral)" : "var(--emerald)"}">${row.trueSum}</td>
          <td>${row.printedTotal}</td>
        </tr>`;
      });
      html += `</tbody></table>`;
      tblWrap.innerHTML = html;

      tblWrap.querySelectorAll(".cell-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rIdx = Number(btn.dataset.row);
          if (state.mode === "abdasa") state.mode = "clean";
          state.mutatedRow = rIdx;
          state.customDelta = state.customDelta === 0 ? 10 : 0;
          refresh(true);
        });
      });

      if (jump) api.goToAct(3, 0.9);
      else api.redraw();
    };

    FAULT_MODES.forEach((m, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `toggle-pill${idx === 0 ? " active" : ""}${m.kind === "block" ? " danger" : ""}`;
      btn.textContent = m.label;
      btn.addEventListener("click", () => {
        pills.querySelectorAll(".toggle-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.mode = m.id;
        state.customDelta = 0;
        state.mutatedRow = -1;
        refresh(true);
      });
      pills.appendChild(btn);
    });

    container.appendChild(modeGroup);
    container.appendChild(tblGroup);
    refresh(false);
  }

  function buildEvidence(container) {
    container.innerHTML = `
      <div class="evidence-head">
        <div>
          <span class="badge coral">Real Input Scans · Form20Former v2 Demonstration</span>
          <h4>What Official Election Form 20 Scans Actually Look Like — And How Form20Former Recovers Them</h4>
          <p>
            Real official Election Commission PDFs processed by Form20Former v2. Click any plate to inspect full-resolution scans, ink blotches, official Excel <code>=SUM()</code> bugs, and offline CPU recovery.
          </p>
        </div>
      </div>
      <div class="shame-gallery">
        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/hall-of-shame/eci-hall-of-shame-scans.webp"
            data-lightbox-title="Plate 01 · Official Form 20 Scans Fed Into Form20Former v2"
            data-lightbox-caption="Four real official Form 20 scans across India: (1) Haryana 2024 Sonipat sideways 28-column blurry photocopy, (2) Rajasthan curved CamScanner phone photo of a bound book spine, (3) Gujarat 2007 Naroda sideways tilted 2.6° scan with rubber stamp over candidate totals, and (4) Gujarat 2002 Sayajiganj black marker blobs across column headers.">
            <img src="./assets/hall-of-shame/eci-hall-of-shame-scans.webp" alt="Real official Form 20 scans showing sideways blurry Haryana 2024 Sonipat photocopy, curved Rajasthan book-spine photo, tilted Gujarat 2007 Naroda stamped scan, and Gujarat 2002 Sayajiganj marker-blotched table" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Full Plate ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Plate 01 · Raw Input Scans</span>
            <h5>Sideways Photocopies, Book Spines &amp; Stamps</h5>
            <p>Haryana 2024 Sonipat 28-column sideways scan, Rajasthan CamScanner curved spine photo, Gujarat 2007 Naroda tilted stamp, and 2002 Sayajiganj marker blobs.</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/hall-of-shame/eci-zoomed-form20-pathologies.webp"
            data-lightbox-title="Plate 02 · Zoomed-In Real Form 20 Pathologies &amp; Official Excel =SUM() Bug"
            data-lightbox-caption="Close-up evidence of real Form 20 failures: (1) 2024 Fatepura Booth 45 extreme photocopy blur, (2) 2002 Sayajiganj dark ink blotches fusing into header text, (3) 2004 Rajkot Rural washed-out crooked rows, and (4) 2007 AC 1 Abdasa official Returning Officer Excel =SUM() bug reporting 131 instead of 503.">
            <img src="./assets/hall-of-shame/eci-zoomed-form20-pathologies.webp" alt="Zoomed crops of 2024 Fatepura blurry booth votes, 2002 Sayajiganj ink blotches, 2004 Rajkot Rural crooked scan, and 2007 AC 1 Abdasa Returning Officer Excel SUM bug reporting 131 instead of 503" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Full Plate ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Plate 02 · Close-Up Pathologies &amp; RO Math Error</span>
            <h5>Blur, Ink Blotches &amp; Official <code>=SUM()</code> Bug</h5>
            <p>Extreme blur in 2024 Fatepura, ink blobs in 2002 Sayajiganj, crooked 2004 Rajkot Rural scans, and the 2007 AC 1 Abdasa official Excel error (<code>131 != 503</code>).</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/hall-of-shame/eci-before-after-recovery.webp"
            data-lightbox-title="Plate 03 · Before &amp; After: 100% Offline Recovery Into Verified Booth Tables"
            data-lightbox-caption="Direct before-and-after proof of Form20Former v2 recovering clean double-entry verified spreadsheets offline on CPU from messy official PDFs, including 2024 AC 57 Daskroi and the 54-page crooked 2007 AC 78 Naroda scan.">
            <img src="./assets/hall-of-shame/eci-before-after-recovery.webp" alt="Before and after comparison showing messy 2024 AC 57 Daskroi and 54-page 2007 AC 78 Naroda Form 20 scans recovered offline into verified booth vote spreadsheets" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Full Plate ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Plate 03 · Verified Offline Output</span>
            <h5>Messy Scans Recovered Into Audited Spreadsheets</h5>
            <p>Turning crooked scans and 54-page 2007 AC 78 Naroda tables into double-entry verified booth datasets offline on CPU with <code>Form20Former v2</code>.</p>
          </figcaption>
        </figure>
      </div>
    `;
  }

  return {
    id: "form20",
    title: "india-boothresults (Form20Former v2)",
    subtitle: "7.03 MB pure-NumPy 2D Axial Transformer with Split-Conformal Zero-Hallucination Gate across 30 elections.",
    links: [
      { label: "GitHub (AGPL-3.0) ↗", url: "https://github.com/amitportal/india-boothresults" },
      { label: "HF Model & Dataset ↗", url: "https://huggingface.co/amitportal/india-boothresults" },
      { label: "Dataverse DOI ↗", url: "https://doi.org/10.7910/DVN/FBG1EJ" },
    ],
    acts,
    render,
    buildSandbox,
    buildEvidence,
  };
}
