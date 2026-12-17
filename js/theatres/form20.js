import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "../portfolio-3d.js";
import { smooth } from "../stage-engine.js";
import { story, chapter, text, box, line, fmt, ink, dim, mint, gold, red, blue } from "./story.js";

const plates = ["eci-zoomed-form20-pathologies", "eci-before-after-recovery"];

export function createForm20Theatre({ form20: data }) {
  const row = data.abdasa_2007_row;
  const images = [];
  let count = 3,
    angle = 0,
    rowIndex = 0,
    column = 1,
    fault = 0;
  const orbit = createOrbitState({ yaw: -0.22, pitch: 0.72, minPitch: 0.35, maxPitch: 1.48 });
  let unsub3d = null;
  let unbindDrag = null;
  const edits = new Set();
  const candidates = ["A", "B", "C", "D", "E", "NOTA"];
  const sum = (values) => values.reduce((s, v) => s + v, 0);
  const votes = data.sample_table.map((r) => [...r.votes, r.nota]);
  function load(index, api) {
    if (images[index]) return;
    const image = (images[index] = new Image());
    image.onload = api.redraw;
    image.src = "./assets/hall-of-shame/" + plates[index] + ".webp";
  }
  function check() {
    if (fault === 1)
      return [{ booth: "1", printed: row.printed_total, actual: sum(row.votes), issue: "Source mismatch" }];
    return data.sample_table.map((r, i) => {
      const values = votes[i].map((v, j) => v + (edits.has(i + ":" + j) ? 10 : 0));
      if (fault === 3 && i === 2) values[0] += 40;
      const actual = sum(values);
      const blank = fault === 2 && i === 1;
      return {
        booth: r.booth,
        printed: r.total,
        actual,
        issue: blank ? "Blank read as 0" : actual !== r.total ? "Check sum" : "",
      };
    });
  }
  const chapters = [
    chapter(
      "Recount",
      "Why does the sheet say 131?",
      "At Cher Nani in Gujarat’s 2007 Abdasa election, the printed total matches just the first three candidates. Count along the row to see how many votes the total leaves out.",
      "How many columns should we add?",
      "The source row stays intact. Flagging an inconsistency gives a reviewer something specific to check. It does not establish what caused the error.",
      ({ slider, say, api, detail }) => {
        load(0, api);
        function update() {
          const subtotal = sum(row.votes.slice(0, count));
          say(
            row.votes.slice(0, count).join(" + ") + " = " + subtotal,
            count === 3
              ? "Exactly the printed total. Now include the last three candidates."
              : count === 6
                ? "The six entries add up to 372 more votes than the printed total."
                : "Compare this subtotal with the printed 131.",
            count === 6,
          );
        }
        slider("Candidate columns", 1, 6, count, (n) => {
          count = n;
          update();
        });
        update();
        detail(
          "Where this row came from",
          "See plate 02 below, lower right. The project audited " +
            fmt(data.pages_audited) +
            " pages across " +
            data.elections_count +
            " elections.",
        );
      },
      (c, { w, h, t, small, manual }) => {
        const n = manual ? count : Math.min(count, 1 + Math.floor(t * 10));
        const width = Math.min(640, w - 32),
          left = (w - width) / 2,
          height = (width * 147) / 568,
          y = h * 0.34 - height / 2;
        text(c, "Abdasa   /   Booth 1   /   2007", w / 2, 27, small ? 13 : 16, dim);
        const image = images[0];
        if (image?.naturalWidth) {
          c.drawImage(image, 891, 639, 568, 147, left, y, width, height);
          const scale = width / 568;
          box(
            c,
            left + scale * 135,
            y + scale * 120,
            scale * ([192, 237, 279, 333, 381, 427][n - 1] - 135),
            13 * scale,
            "#efb51b80",
            0,
          );
          box(c, left + scale * 496, y + scale * 120, scale * 30, scale * 13, "#ff6e6680", 0);
        } else text(c, "Cher Nani   ·   First row", w / 2, h * 0.32, 16, dim);
        const cw = width / 6;
        row.votes.forEach((v, i) => {
          const x = left + cw * i;
          box(c, x + 2, h * 0.56, cw - 4, h * 0.16, i < n ? (i < 3 ? gold : mint) : "#253c53");
          text(c, String.fromCharCode(65 + i), x + cw / 2, h * 0.6, 11, i < n ? "#213542" : dim);
          text(c, v, x + cw / 2, h * 0.67, small ? 16 : 23, i < n ? "#061928" : ink);
        });
        text(c, "Printed", w * 0.28, h * 0.81, 13, dim);
        text(c, "Running total", w * 0.72, h * 0.81, 13, dim);
        text(c, row.printed_total, w * 0.28, h * 0.91, 26, gold);
        text(c, sum(row.votes.slice(0, n)), w * 0.72, h * 0.91, 26, mint);
      },
    ),
    chapter(
      "Rotate",
      "Which way is up?",
      "Some result sheets arrive sideways. Before reading a single digit, the software needs to find the rows and columns. Watch the page turn and follow one horizontal line across it.",
      "Rotate the example",
      "This animation uses the Daskroi scan shown in plate 03. The recorded four-way orientation accuracy was 98.45%. The browser illustrates the correction using a known angle.",
      ({ buttons, say, api, detail }) => {
        load(1, api);
        const names = ["Straighten", "Sideways", "Inverted", "Upright"];
        function update() {
          say(
            names[angle],
            [
              "Compare the ruling before and after the turn.",
              "The booth rows run vertically.",
              "The columns line up but the headings are upside down.",
              "Each row now runs left to right.",
            ][angle],
          );
        }
        buttons(names, angle, (j) => {
          angle = j;
          if (j === 0 && api && typeof api.goToAct === "function") {
            api.goToAct(1, 0);
            if (typeof api.play === "function") api.play();
          }
          update();
        });
        update();
        detail(
          "A blank and a zero",
          "A blank means there is no printed value to transcribe. A zero is a value. The visual reader checks for that difference before totals are tested.",
        );
      },
      (c, { w, h, t, small }) => {
        const turn = [smooth((t - 0.12) / 0.48) * 90, 0, 270, 90][angle];
        text(c, "Daskroi   /   2024 Lok Sabha", w / 2, 26, small ? 13 : 16, dim);
        const size = Math.min(h - 96, w - 24) / (1 + 0.39 * Math.abs(Math.sin((turn * Math.PI) / 90)));
        c.save();
        c.translate(w / 2, h / 2);
        c.rotate((-turn * Math.PI) / 180);
        box(c, -size * 0.41 + 5, -size * 0.5 + 6, size * 0.82, size, "#020b16a0");
        box(c, -size * 0.41, -size * 0.5, size * 0.82, size, "#fffcf5", 3);
        if (images[1]?.naturalWidth)
          c.drawImage(images[1], 107, 249, 234, 285, -size * 0.4, -size * 0.49, size * 0.8, size * 0.98);
        c.restore();
        if (turn === 90) {
          c.save();
          c.translate(w / 2, h / 2);
          const y = -size * 0.075 + size * 0.37 * ((t * 3) % 1);
          box(c, -size * 0.35, y - 6, size * 0.7, 12, "#008aab55", 0);
          line(
            c,
            [
              [-size * 0.35, y],
              [size * 0.35, y],
            ],
            "#007a90",
            2,
          );
          c.restore();
        }
        text(
          c,
          turn === 90
            ? "Ready to trace the rows"
            : turn === 0
              ? "Sideways scan"
              : turn === 270
                ? "Upside down"
                : "Finding the horizontal lines",
          w / 2,
          h - 25,
          15,
          turn === 90 ? mint : gold,
        );
      },
    ),
    chapter(
      "Grid",
      "Whose votes are these?",
      "A number alone tells us little. Its row identifies a polling booth. Its column identifies a candidate or the option ‘None of the Above’ (NOTA). Pick a cell and follow both directions.",
      "Find a value in the example table",
      "Form20Former looks across rows and down columns. This sample illustrates that idea. The Nano model is 7.03 MB and runs on a CPU.",
      ({ buttons, say, detail }) => {
        function update() {
          say(
            votes[rowIndex][column] + " votes",
            "Booth " +
              data.sample_table[rowIndex].booth +
              " · " +
              (column === 5 ? "NOTA" : "Candidate " + candidates[column]),
          );
        }
        buttons(
          data.sample_table.map((r) => "Booth " + r.booth),
          rowIndex,
          (i) => {
            rowIndex = i;
            update();
          },
        );
        buttons(candidates, column, (i) => {
          column = i;
          update();
        });
        update();
        detail(
          "Model benchmarks",
          data.models.map((m) => m.name + " (" + m.size_mb + " MB) — " + m.metric + ".").join(" "),
        );
      },
      (c, { w, h, p, small }) => {
        const stage = beginStage3D(c, w, h, {
          yaw: orbit.yaw,
          pitch: orbit.pitch,
          dist: 12.0,
          target: [0, 0.22, 0],
          fov: 35,
        });
        stage.floorGrid(9.6, 6.2, -0.06, "#78daff", 7);
        // 3D paper slab for the 5×7 Form 20 table
        const tblW = 8.4;
        const tblD = 4.6;
        const cw = tblW / 7;
        const cd = tblD / 5;
        stage.box3D(0, 0.04, 0, tblW, 0.08, tblD, "#f5f1e2");
        // 3D Row attention bar (cyan) + Column attention bar (gold) + lifted intersection pillar
        const rowZ = -tblD * 0.5 + (rowIndex + 1.5) * cd;
        const colX = -tblW * 0.5 + (column + 1.5) * cw;
        const ap = Math.max(0.12, p);
        stage.box3D(-tblW * 0.5 + (tblW * ap) * 0.5, 0.14, rowZ, tblW * ap, 0.12, cd * 0.9, "#5ad0e6", { opacity: 0.72 });
        stage.box3D(colX, 0.14, -tblD * 0.5 + (tblD * ap) * 0.5, cw * 0.9, 0.12, tblD * ap, gold, { opacity: 0.72 });
        const cellH = 0.65 * ap;
        stage.box3D(colX, 0.08 + cellH * 0.5, rowZ, cw * 0.88, cellH, cd * 0.88, "#153d5c");

        const res = stage.flush();
        text(c, "Form20Former · 3D Row × Column Attention", w / 2, 24, small ? 13 : 16, dim);
        const gridRows = [["Booth", ...candidates], ...votes.map((vs, i) => [data.sample_table[i].booth, ...vs])];
        gridRows.forEach((r, i) => {
          const z = -tblD * 0.5 + (i + 0.5) * cd;
          r.forEach((v, j) => {
            const x = -tblW * 0.5 + (j + 0.5) * cw;
            const isTarget = i === rowIndex + 1 && j === column + 1;
            const [sx, sy] = res.project(x, isTarget ? 0.12 + cellH : 0.12, z);
            text(c, v, sx, sy, small ? 10 : 13, isTarget ? mint : "#102640", 54, "center", "mono");
          });
        });
        text(
          c,
          "Booth " +
            data.sample_table[rowIndex].booth +
            "   ×   " +
            (column === 5 ? "NOTA" : "Candidate " + candidates[column]) +
            "   =   " +
            votes[rowIndex][column],
          w / 2,
          h - 18,
          small ? 13 : 17,
          mint,
          w - 20,
        );
      },
    ),
    chapter(
      "Verify",
      "What should a computer refuse to guess?",
      "A digit can look convincing and still break the total. Introduce a reading error or change a sample cell. A row that fails a check stays available for review.",
      "Test the checks",
      "These are local arithmetic and blank-cell checks. In a separate model test, none of the 97 corrupted examples passed. That result applies to the test set.",
      ({ buttons, say, detail, input, change }) => {
        const grid = document.createElement("div");
        grid.className = "vote-grid";
        grid.id = "f20-table-wrap";
        buttons(["Clean", "Abdasa", "Blank → 0", "Smudge +40"], fault, (i) => {
          fault = i;
          edits.clear();
          build();
          update();
        });
        input.append(grid);
        function update() {
          const issues = check().filter((r) => r.issue);
          const head = issues.length
            ? issues.length + " " + (issues.length === 1 ? "row needs" : "rows need") + " review"
            : "All four totals match";
          say(
            head,
            issues.length
              ? issues
                  .map(
                    (r) =>
                      "Booth " +
                      r.booth +
                      " · " +
                      (r.issue === "Blank read as 0"
                        ? "A blank became zero. The sum alone misses this."
                        : r.actual + " counted, " + r.printed + " printed."),
                  )
                  .join(" ")
              : "A matching sum is one check. Two errors can cancel out.",
            !!issues.length,
          );
        }
        function build() {
          grid.replaceChildren();
          grid.classList.toggle("source-row", fault === 1);
          if (fault === 1) {
            const label = document.createElement("span");
            label.textContent = "Read-only official 2007 Abdasa Booth 1 row (Printed: 131 · Actual 6-candidate sum: 503)";
            grid.append(label);
            ["Booth", "A", "B", "C", "D", "E", "F"].forEach((name) => {
              const b = document.createElement("b");
              b.textContent = name;
              grid.append(b);
            });
            const b0 = document.createElement("b");
            b0.textContent = "1";
            grid.append(b0);
            row.votes.forEach((v) => {
              const cell = document.createElement("button");
              cell.type = "button";
              cell.disabled = true;
              cell.textContent = String(v);
              grid.append(cell);
            });
            return;
          }
          const label = document.createElement("span");
          label.textContent = "Toggle +10 in any sample cell";
          grid.append(label);
          ["Booth", ...candidates].forEach((name) => {
            const b = document.createElement("b");
            b.textContent = name;
            grid.append(b);
          });
          votes.forEach((values, i) => {
            const b = document.createElement("b");
            b.textContent = data.sample_table[i].booth;
            grid.append(b);
            values.forEach((v, j) => {
              const key = i + ":" + j,
                btn = document.createElement("button");
              btn.type = "button";
              btn.title = "Booth " + b.textContent + " · " + candidates[j] + " · toggle +10";
              function sync() {
                btn.textContent = v + (fault === 3 && i === 2 && j === 0 ? 40 : 0) + (edits.has(key) ? 10 : 0);
                btn.setAttribute("aria-pressed", edits.has(key));
              }
              btn.onclick = () =>
                change(() => {
                  if (edits.has(key)) edits.delete(key);
                  else edits.add(key);
                  sync();
                  update();
                });
              sync();
              grid.append(btn);
            });
          });
        }
        build();
        update();
        const bench = data.conformal;
        detail(
          "Recorded model test",
          "With the reported threshold of " +
            bench.threshold +
            ", " +
            bench.clean_accept_pct +
            "% of clean samples passed. Median clean score " +
            bench.clean_median +
            ", minimum corrupted score " +
            bench.corrupt_min +
            ".",
        );
      },
      (c, { w, h, small, p }) => {
        const rows = check();
        text(c, "Row checks   /   " + (fault === 1 ? "Abdasa 2007" : "Sample data"), w / 2, 28, 15, dim);
        const xs = [0.12, 0.35, 0.56, 0.81];
        ["Booth", "Counted", "Printed", "Result"].forEach((v, j) =>
          text(c, v, w * xs[j], h * 0.2, small ? 11 : 15, dim),
        );
        rows.forEach((r, i) => {
          const y = h * (rows.length === 1 ? 0.42 : 0.32 + i * 0.145);
          const col = r.issue ? red : mint;
          box(c, 10, y - h * 0.06, w - 20, h * 0.12, "#091a2aaf");
          box(c, 10, y - h * 0.06, (w - 20) * p, h * 0.12, col + "1f");
          [r.booth, r.actual, r.printed, r.issue || "Match"].forEach((v, j) =>
            text(c, v, w * xs[j], y, small ? 13 : 18, j === 3 ? col : ink, j === 3 ? w * 0.27 : w * 0.16),
          );
        });
        if (fault === 1) text(c, "503 − 131 = 372", w / 2, h * 0.65, 26, red);
        const problems = rows.filter((r) => r.issue).length;
        text(
          c,
          problems ? "Hold for review" : "Arithmetic checks passed",
          w / 2,
          h * 0.92,
          small ? 15 : 19,
          problems ? red : mint,
        );
      },
    ),
  ];
  function buildEvidence(container) {
    container.innerHTML = `
      <div class="f20-applet-panel">
        <div class="f20-applet-head">
          <div>
            <span class="badge emerald">Paired Interactive Browser App · Runs Immediately · Code Editable</span>
            <h4>Run Form20Former v2 Live on Official Presets or Your Own Form 20 PDF / Scan</h4>
            <p>
              Loads the trained <code>Form20AxialFormer-Nano</code> (<code>7.03 MB</code>) and <code>Form20VisualCellNetV2</code> (<code>8.39 MB</code>) directly from Hugging Face right inside your browser with zero server. Upload any Form 20 PDF, scan image, or CSV table — or test real historical sheets (including blind headerless recovery and the 2007 Abdasa <code>131 != 503</code> Returning Officer <code>=SUM()</code> bug) with automatic booth math verification and zero digit fabrication.
            </p>
          </div>
          <div class="f20-applet-actions">
            <button type="button" class="btn btn-primary" data-mount-f20-applet aria-expanded="false">Run App Inline Here ↓</button>
            <button type="button" class="btn btn-secondary" data-open-marimo="form20former_notebook">Edit Python Code ✎</button>
            <a class="mini-link" href="./wasm/form20former_applet.html" target="_blank" rel="noopener noreferrer">Full Screen ↗</a>
            <a class="mini-link" href="./notebook.html#entry-form20former-browser-digitisation-applet">6-Type Proof &amp; Tutorial →</a>
          </div>
        </div>
        <div class="f20-inline-stage" hidden>
          <div class="marimo-loading f20-inline-loading">Starting Form20Former v2 in your browser (~15–25s on first load while WebAssembly &amp; model weights download)…</div>
          <iframe class="f20-inline-iframe" title="Form20Former v2 Live Browser Digitisation App" loading="lazy"></iframe>
        </div>
      </div>

      <div class="evidence-head">
        <div>
          <span class="badge emerald">Live Marimo Proof · 10 Official Gujarat PDFs (9 Browser WASM + 1 Local Native marimo run)</span>
          <h4>6 Representative Types Below (144 Clean Booths + 17 RO Bugs) from the 10-PDF Audit (221/221 Clean Total)</h4>
          <p>
            Screenshots captured from running real official Gujarat Form 20 PDFs through the live Marimo app: Types 1–5 run directly in static browser WebAssembly (<code>0.4–2.6 s</code>); Type 6 full-page 200-DPI image OCR runs locally via native CPU SIMD (<code>marimo run</code>, <code>~21 s</code>) or single-cell upload in Tab 2. Remaining 4 clean PDFs in the 10-file audit: 2024 Abdasa (<code>32/32</code>), 2012 Danta (<code>14/14</code>), 2004 Jodiya (<code>13/13</code>), and 2002 Abdasa (<code>18/18</code>) — see the <a href="./notebook.html#entry-form20former-browser-digitisation-applet">complete 10-file table &amp; tutorial</a>.
          </p>
        </div>
      </div>
      <div class="shame-gallery" style="margin-bottom:24px">
        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/form20-proof/type1_2022_tharad.webp"
            data-lightbox-title="Type 1 · Wide Post-2008 Ruled Digital PDF (2022 Assembly AC 8 Tharad)"
            data-lightbox-caption="Live browser WebAssembly run on the 21-column 2022 Gujarat Assembly AC 8 Tharad Form 20 PDF: 49 / 49 booths verified (100%), s(T) = 0.0576 <= 0.35, 2.59 s, numeric_cells_changed = 0.">
            <img src="./assets/form20-proof/type1_2022_tharad.webp" alt="Live Marimo WASM proof screenshot of 2022 AC 8 Tharad wide digital Form 20 PDF with 49 of 49 booths verified" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Live Proof ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Type 1 · Wide Digital PDF</span>
            <h5>2022 AC 8 Tharad · <code>49 / 49</code> Verified</h5>
            <p>21-column sheet decoded live in browser WebAssembly in <code>2.59 s</code> (<code>s(T) = 0.0576</code>).</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/form20-proof/type2_2014_dabhoi_reordered.webp"
            data-lightbox-title="Type 2 · Rotated 90° + Reordered Columns (2014 Lok Sabha AC 140 Dabhoi)"
            data-lightbox-caption="Live browser WebAssembly run on a rotated 90° 2014 Lok Sabha AC 140 Dabhoi sheet where Tendered Votes is placed before Total: 15 / 15 booths verified (100%), s(T) = 0.0090, 464 ms.">
            <img src="./assets/form20-proof/type2_2014_dabhoi_reordered.webp" alt="Live Marimo WASM proof screenshot of 2014 AC 140 Dabhoi rotated 90 degree PDF with Tendered Votes before Total" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Live Proof ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Type 2 · Rotated 90° + Reordered</span>
            <h5>2014 AC 140 Dabhoi · <code>15 / 15</code> Verified</h5>
            <p>Auto-rotates coordinates and handles <code>Tendered</code> placed before <code>Total</code> in <code>464 ms</code>.</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/form20-proof/type3_2017_mahuva_omitted_valid.webp"
            data-lightbox-title="Type 3 · Omitted Total of Valid Votes Variant (2017 Assembly AC 170 Mahuva)"
            data-lightbox-caption="Live browser WebAssembly run on 2017 AC 170 Mahuva (ST) which omits the Total of Valid Votes column completely: dual-beam search selects omitted_valid and proves Candidates + NOTA + Rejected = Total on 36 / 36 booths (s(T) = 0.0105).">
            <img src="./assets/form20-proof/type3_2017_mahuva_omitted_valid.webp" alt="Live Marimo WASM proof screenshot of 2017 AC 170 Mahuva omitting Total of Valid Votes column with 36 of 36 booths verified" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Live Proof ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Type 3 · Omitted Valid Column</span>
            <h5>2017 AC 170 Mahuva · <code>36 / 36</code> Verified</h5>
            <p>Switches to <code>omitted_valid</code> conservation automatically when <code>Total of Valid Votes</code> is absent.</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/form20-proof/type4_2007_tankara_borderless.webp"
            data-lightbox-title="Type 4 · Pre-2008 Borderless PDF (2007 Assembly AC 14 Tankara)"
            data-lightbox-caption="Live browser WebAssembly run on pre-2008 2007 AC 14 Tankara with zero vector table borders where standard PDF table finders return 0 rows: coordinate-stream virtual grid verifies 31 / 31 booths (100%, s(T) = 0.0083).">
            <img src="./assets/form20-proof/type4_2007_tankara_borderless.webp" alt="Live Marimo WASM proof screenshot of 2007 AC 14 Tankara pre-2008 borderless Form 20 PDF recovering 31 of 31 booths" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Live Proof ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Type 4 · Pre-2008 Borderless PDF</span>
            <h5>2007 AC 14 Tankara · <code>31 / 31</code> Verified</h5>
            <p>Zero drawn borders; virtual coordinate grid recovers all 31 booths in <code>915 ms</code>.</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/form20-proof/type5_2007_abdasa_ro_defect.webp"
            data-lightbox-title="Type 5B · Official Returning Officer =SUM() Bug Caught (2007 AC 1 Abdasa)"
            data-lightbox-caption="Live browser WebAssembly forensic audit of the real 2007 AC 1 Abdasa PDF: detects that printed Total of Valid Votes sums only the first 3 of 6 candidates on 17 / 17 booths (6,726 omitted votes, e.g. Cher Nani 131 vs 503) and abstains from silent auto-accept with numeric_cells_changed = 0.">
            <img src="./assets/form20-proof/type5_2007_abdasa_ro_defect.webp" alt="Live Marimo WASM forensic proof catching the 2007 AC 1 Abdasa official Returning Officer SUM truncation bug across 17 booths" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Live Proof ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Type 5B · Official RO =SUM() Bug</span>
            <h5>2007 AC 1 Abdasa · <code>17 / 17</code> Caught</h5>
            <p>Flags truncated 3-of-6 sums (<code>6,726</code> omitted votes) and refuses silent corrupt acceptance.</p>
          </figcaption>
        </figure>

        <figure class="shame-card">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/form20-proof/type6_2019_kheralu_scan.webp"
            data-lightbox-title="Type 6 · Pure Sideways 90° Image-Scanned PDF (2019 Lok Sabha AC 20 Kheralu · Local Native marimo run)"
            data-lightbox-caption="Local native CPU SIMD marimo run on the pure sideways 90° scanned 2019 Lok Sabha AC 20 Kheralu PDF (0 embedded text words): OpenCV rotates 90°, deskews 0.309°, erases gridlines, and Form20VisualCellNetV2 + Form20AxialFormer-Nano verify 13 / 13 booths (100%, s(T) = 0.0269) in 20.9 s.">
            <img src="./assets/form20-proof/type6_2019_kheralu_scan.webp" alt="Live Marimo proof screenshot of 2019 AC 20 Kheralu pure sideways image scan auto-rotated 90 degrees with 13 of 13 booths verified" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Live Proof ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Type 6 · Pure 90° Scan (Local Native Run)</span>
            <h5>2019 AC 20 Kheralu · <code>13 / 13</code> Verified</h5>
            <p>Zero PDF text; local <code>marimo run</code> (native CPU SIMD) auto-rotates <code>90°</code> and verifies all 13 booths in <code>20.9 s</code>.</p>
          </figcaption>
        </figure>
      </div>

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

        <figure class="shame-card" id="f20-plate-02">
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

        <figure class="shame-card" id="f20-plate-03">
          <button type="button" class="shame-trigger"
            data-lightbox-src="./assets/hall-of-shame/eci-before-after-recovery.webp"
            data-lightbox-title="Plate 03 · Before &amp; After: Fully Offline CPU Recovery Into Arithmetic-Checked Booth Tables"
            data-lightbox-caption="Direct before-and-after proof of Form20Former v2 recovering clean arithmetic-checked spreadsheets offline on CPU from messy official PDFs, including 2024 AC 57 Daskroi and the 54-page crooked 2007 AC 78 Naroda scan.">
            <img src="./assets/hall-of-shame/eci-before-after-recovery.webp" alt="Before and after comparison showing messy 2024 AC 57 Daskroi and 54-page 2007 AC 78 Naroda Form 20 scans recovered offline into verified booth vote spreadsheets" loading="lazy" decoding="async">
            <span class="shame-zoom-pill">Inspect Full Plate ⤢</span>
          </button>
          <figcaption class="shame-body">
            <span class="shame-tag">Plate 03 · Verified Offline Output</span>
            <h5>Messy Scans Recovered Into Audited Spreadsheets</h5>
            <p>Turning crooked scans and 54-page 2007 AC 78 Naroda tables into arithmetic-checked booth datasets offline on CPU with <code>Form20Former v2</code>.</p>
          </figcaption>
        </figure>
      </div>
    `;
    const mountBtn = container.querySelector("[data-mount-f20-applet]");
    const stageEl = container.querySelector(".f20-inline-stage");
    const iframeEl = container.querySelector(".f20-inline-iframe");
    const loadingEl = container.querySelector(".f20-inline-loading");
    if (mountBtn && stageEl && iframeEl) {
      iframeEl.addEventListener("load", () => {
        if (loadingEl) loadingEl.hidden = true;
      });
      mountBtn.addEventListener("click", () => {
        const willOpen = stageEl.hidden;
        if (willOpen && !iframeEl.getAttribute("src")) {
          if (loadingEl) loadingEl.hidden = false;
          iframeEl.src = "./wasm/form20former_applet.html";
        }
        stageEl.hidden = !willOpen;
        mountBtn.setAttribute("aria-expanded", String(willOpen));
        mountBtn.textContent = willOpen ? "Hide Inline App ↑" : "Run App Inline Here ↓";
      });
    }
  }

  return story({
    id: "form20",
    title: "Form20Former v2",
    subtitle: "From a scanned election result sheet to a checkable vote count",
    chapters,
    buildEvidence,
    mount(api) {
      unsub3d = onPortfolio3DReady(() => api.redraw());
      unbindDrag = bindOrbitDrag(api.wrap, orbit, () => api.redraw());
    },
    unmount() {
      if (unsub3d) {
        unsub3d();
        unsub3d = null;
      }
      if (unbindDrag) {
        unbindDrag();
        unbindDrag = null;
      }
    },
    links: [
      { label: "Live Digitisation App", url: "./wasm/form20former_applet.html", marimoSlug: "form20former_applet" },
      { label: "Public Info Tax 3D ↗", url: "./musings.html#public-information-tax" },
      { label: "Code ↗", url: "https://github.com/amitportal/india-boothresults" },
      { label: "Model & data ↗", url: "https://huggingface.co/amitportal/india-boothresults" },
      { label: "Dataverse ↗", url: "https://doi.org/10.7910/DVN/FBG1EJ" },
    ],
  });
}
