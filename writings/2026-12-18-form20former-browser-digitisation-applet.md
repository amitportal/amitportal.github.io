---
title: Form20Former v2 — Working Proof, 6-Type Tutorial & Live Booth-Result Digitisation App
date: 2026-12-18
kind: lab
status: evergreen
slug: form20former-browser-digitisation-applet
summary: True working proof and step-by-step tutorial across 10 real official Gujarat Form 20 PDFs (2002–2024) covering 6 distinct document types — 221/221 clean booths verified at 100% plus 17/17 Returning Officer =SUM() defects caught with zero fabricated digits.
tags: [Form20Former, Frugal AI, Elections, Tutorial, marimo-app]
author_or_source: Amit Kumar · india-boothresults v0.4.0 · Harvard Dataverse doi:10.7910/DVN/FBG1EJ
external_url: https://huggingface.co/amitportal/india-boothresults
external_label: Hugging Face Model Weights
marimo_slug: form20former_applet
promote_to: [home]
---

Public-interest AI should never be a black box you have to take on faith. Anyone should be able to upload an official Indian Election Commission **Form 20 Final Result Sheet**, watch the tool read it, see whether every polling booth's votes add up to the printed total, and inspect the exact Python code underneath.

Below is the live browser app, a 4-step tutorial on how to digitise and audit any Form 20 file yourself, and empirical proof tested on **10 real official Gujarat Form 20 PDFs spanning 9 elections (2002–2024) and 6 completely different document types**.

{{marimo:form20former_applet|Launch Form20Former v2 — Fast Booth-Result Digitisation App}}

### Step-by-Step Tutorial: How to Digitise & Audit Any Form 20 PDF in 4 Steps

- **Step 1 — Upload a PDF, scan image, or CSV and pick your scope:** Open Tab 1 (`Table & PDF Digitiser (Form20AxialFormer-Nano + Conformal Gate)`), drop in any official Form 20 file (or test one of the built-in historical sheets), and choose `Single Page (fast inspect)` or `All Pages in PDF (full constituency)`. To test a single cropped digit cell or verify blank-vs-zero detection directly, open Tab 2 (`Visual Cell & Blank-vs-Zero Reader (Form20VisualCellNetV2)`).
- **Step 2 — Automatic routing between digital text and pure image scans:** If the PDF contains selectable text (`>= 20` non-rule words — Types 1–5 below), **Coordinate-Stream Virtual Grid Recovery** fixes rotated `0°/90°/180°/270°` pages, aligns columns even without drawn table borders, and strips title banners in `0.4–2.6 s` directly inside static browser WebAssembly. If the PDF is a pure photocopy scan with zero embedded text (Type 6 below), **OpenCV 4-Way Rotation + Hough Deskew + Gridline Erasure** slices every ruled cell at `200 DPI` and sends them to `Form20VisualCellNetV2` (`4.39M` parameters) to read digits and distinguish genuinely blank paper (`NULL`) from a printed `0`. Because full-page 200-DPI CNN OCR needs native CPU vector instructions (SIMD), Type 6 runs best locally via `marimo run notebooks/form20former_applet.py` (`~21 s` per 247-cell sideways scan), while Tab 2 lets you test individual cell crops live in browser WebAssembly.
- **Step 3 — Reading table structure without headers or fixed column order:** `Form20AxialFormer-Nano` (`3.99M` parameters, `7.03 MB` CPU model) reads across every row and down every column together to find serial numbers, polling stations, candidates, NOTA, rejected votes, valid totals, grand totals, tendered votes, and empty placeholder columns. Dual-hypothesis search automatically handles both standard sheets (with a `Total of Valid Votes` column) and statutory variants that omit that column completely.
- **Step 4 — Automatic math check & safety stop (zero edited source digits):** A sheet is marked **ACCEPTED** only if **100% of audited booths** add up cleanly and the sheet's statistical safety score clears the cutoff (`s(T) <= 0.35`, *split-conformal abstention*). If a Returning Officer's own Excel sheet truncated its `=SUM()` formula (Type 5B below), the app refuses to silently accept the wrong official total, flags the exact formula bug, and outputs both the printed total and the true all-candidate sum while leaving every source vote untouched (`numeric_cells_changed = 0`).

### Live Working Proof Across 10 Official Gujarat Form 20 PDFs (9 Browser WASM + 1 Local Native Run · 6 Document Types)

Every row below comes from uploading the actual official ECI Form 20 PDF (archived on [Harvard Dataverse `doi:10.7910/DVN/FBG1EJ`](https://doi.org/10.7910/DVN/FBG1EJ)) into the live Marimo app in Chromium — **Rows 1–9 (Types 1–5) directly inside static browser WebAssembly**, and **Row 10 (Type 6 pure 200-DPI image scan) via local native `marimo run`** for fast CPU SIMD image OCR.

<div class="proof-table-wrap">
<table class="proof-table">
<thead>
<tr>
<th>#</th>
<th>Election &amp; Constituency</th>
<th>Form 20 Document Type</th>
<th>Runtime &amp; Route</th>
<th>Booths Verified</th>
<th>Safety Score <code>s(T)</code></th>
<th>Verdict</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>2022 Assembly · AC 8 Tharad</td>
<td><strong>Type 1:</strong> Wide post-2008 ruled digital PDF (21 cols, 6 pp.)</td>
<td>Browser WASM · Coord Grid (2.59 s)</td>
<td><code>49 / 49</code> (100%)</td>
<td><code>0.0576 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>2</td>
<td>2024 Lok Sabha · AC 1 Abdasa</td>
<td><strong>Type 1:</strong> Multi-page Lok Sabha digital PDF (18 cols, 13 pp.)</td>
<td>Browser WASM · Coord Grid (1.44 s)</td>
<td><code>32 / 32</code> (100%)</td>
<td><code>0.0512 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>3</td>
<td>2012 Assembly · AC 10 Danta (ST)</td>
<td><strong>Type 2:</strong> Rotated <code>90°</code> landscape-in-portrait digital PDF</td>
<td>Browser WASM · 90° Visual Map (0.41 s)</td>
<td><code>14 / 14</code> (100%)</td>
<td><code>0.0107 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>4</td>
<td>2014 Lok Sabha · AC 140 Dabhoi</td>
<td><strong>Type 2:</strong> Rotated <code>90°</code> + reordered <code>Tendered</code> before <code>Total</code></td>
<td>Browser WASM · 90° Visual Map (0.46 s)</td>
<td><code>15 / 15</code> (100%)</td>
<td><code>0.0090 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>5</td>
<td>2017 Assembly · AC 170 Mahuva (ST)</td>
<td><strong>Type 3:</strong> Statutory variant omitting <code>Total of Valid Votes</code></td>
<td>Browser WASM · Beam B <code>omitted_valid</code> (0.71 s)</td>
<td><code>36 / 36</code> (100%)</td>
<td><code>0.0105 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>6</td>
<td>2004 Lok Sabha · AC 24 Jodiya</td>
<td><strong>Type 4:</strong> Pre-2008 borderless ASCII-underscore Lok Sabha PDF</td>
<td>Browser WASM · Virtual Grid (0.53 s)</td>
<td><code>13 / 13</code> (100%)</td>
<td><code>0.0260 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>7</td>
<td>2007 Assembly · AC 14 Tankara</td>
<td><strong>Type 4:</strong> Pre-2008 dense 31-booth borderless PDF (<code>find_tables()</code> fails)</td>
<td>Browser WASM · Virtual Grid (0.91 s)</td>
<td><code>31 / 31</code> (100%)</td>
<td><code>0.0083 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>8</td>
<td>2002 Assembly · AC 1 Abdasa</td>
<td><strong>Type 5A:</strong> Preamble banner + 5 empty dummy cols (<code>D</code>–<code>H</code>) + merged guide row</td>
<td>Browser WASM · Dummy Strip (0.41 s)</td>
<td><code>18 / 18</code> (100%)</td>
<td><code>0.0122 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>9</td>
<td>2007 Assembly · AC 1 Abdasa</td>
<td><strong>Type 5B:</strong> Official RO Excel <code>=SUM()</code> bug (sums first 3 of 6 cands; <code>131</code> vs <code>503</code>)</td>
<td>Browser WASM · RO Forensics (0.52 s)</td>
<td><code>17 / 17</code> caught (6,726 omitted votes)</td>
<td>Held (<code>0</code> edits)</td>
<td><strong>SOURCE DEFECT</strong></td>
</tr>
<tr>
<td>10</td>
<td>2019 Lok Sabha · AC 20 Kheralu</td>
<td><strong>Type 6:</strong> Pure sideways <code>90°</code> image scan (<code>0</code> embedded text words)</td>
<td>Live <code>marimo run</code> · OpenCV + <code>VisualCellNetV2</code> (20.9 s)</td>
<td><code>13 / 13</code> (100%)</td>
<td><code>0.0269 &lt;= 0.35</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
</tbody>
</table>
</div>

**Summary:** Across all **9 clean official PDFs**, **`221 / 221` booths (`100.0%`)** passed exact horizontal vote conservation in live Marimo execution — and on the 10th file (`2007 AC 1 Abdasa`), **`17 / 17` booths (`100.0%`, `6,726` omitted tail votes)** were flagged as an official Returning Officer spreadsheet truncation without changing a single source digit.

### Live Deployed Marimo Snapshots Across All 6 Form 20 Types

<div class="proof-gallery">
<figure class="proof-card">
<img src="./assets/form20-proof/type1_2022_tharad.webp" alt="Live Marimo WASM screenshot of 2022 Gujarat Assembly AC 8 Tharad Form 20 PDF showing 49 of 49 booths verified" loading="lazy" decoding="async">
<figcaption><strong>Type 1 · Wide Post-2008 Digital PDF (2022 AC 8 Tharad):</strong> 21-column sheet recovered in 2.59 s in browser WebAssembly — <code>49 / 49</code> booths verified (<code>s(T) = 0.0576</code>).</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type2_2014_dabhoi_reordered.webp" alt="Live Marimo WASM screenshot of 2014 Lok Sabha AC 140 Dabhoi rotated 90 degrees with reordered Tendered column before Total" loading="lazy" decoding="async">
<figcaption><strong>Type 2 · Rotated 90° + Reordered Columns (2014 AC 140 Dabhoi):</strong> <code>Tendered Votes</code> sits before <code>Total</code> on a rotated page — <code>15 / 15</code> booths verified in 464 ms.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type3_2017_mahuva_omitted_valid.webp" alt="Live Marimo WASM screenshot of 2017 Assembly AC 170 Mahuva omitting Total of Valid Votes column" loading="lazy" decoding="async">
<figcaption><strong>Type 3 · Omitted Total of Valid Votes (2017 AC 170 Mahuva):</strong> Dual-beam search switches to <code>omitted_valid</code> and proves <code>Candidates + NOTA + Rejected = Total</code> across <code>36 / 36</code> booths.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type4_2007_tankara_borderless.webp" alt="Live Marimo WASM screenshot of 2007 Assembly AC 14 Tankara pre-2008 borderless PDF recovering 31 of 31 booths" loading="lazy" decoding="async">
<figcaption><strong>Type 4 · Pre-2008 Borderless PDF (2007 AC 14 Tankara):</strong> Zero drawn table lines (standard PDF table finders return 0 rows); coordinate-stream virtual grid verifies <code>31 / 31</code> booths (<code>s(T) = 0.0083</code>).</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type5_2007_abdasa_ro_defect.webp" alt="Live Marimo WASM screenshot catching the 2007 AC 1 Abdasa Returning Officer Excel SUM truncation bug across 17 booths" loading="lazy" decoding="async">
<figcaption><strong>Type 5B · Official Returning Officer =SUM() Bug (2007 AC 1 Abdasa):</strong> Catches truncated 3-of-6 candidate sums on <code>17 / 17</code> booths (<code>6,726</code> omitted votes, e.g., Cher Nani <code>131</code> vs <code>503</code>) while keeping <code>numeric_cells_changed = 0</code>.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type6_2019_kheralu_scan.webp" alt="Live Marimo screenshot of 2019 Lok Sabha AC 20 Kheralu pure sideways image scan auto-rotated 90 degrees and verified 13 of 13 booths" loading="lazy" decoding="async">
<figcaption><strong>Type 6 · Pure Sideways 90° Image Scan (2019 AC 20 Kheralu · Local Native <code>marimo run</code>):</strong> Zero embedded PDF text; local CPU SIMD run with OpenCV <code>90°</code> auto-rotation, <code>0.309°</code> deskew, ruled-line erasure, and <code>VisualCellNetV2</code> + <code>AxialFormer-Nano</code> verifies <code>13 / 13</code> booths in <code>20.9 s</code>.</figcaption>
</figure>
</div>

The app is also paired directly underneath the interactive [Form20Former v2 Lab](./index.html#lab-form20), and you can open its [editable Python code](./wasm/form20former_notebook.html) any time to inspect or change every layer.
