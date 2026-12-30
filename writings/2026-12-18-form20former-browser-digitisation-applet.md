---
title: Form20Former v2 — Working Proof, 6-Type Tutorial & Live Booth-Result Digitisation App
date: 2026-12-18
kind: lab
status: evergreen
slug: form20former-browser-digitisation-applet
summary: Step-by-step tutorial and verified proof across 10 official Gujarat Form 20 PDFs (2002–2024) covering 6 distinct document layouts — 221/221 clean booths verified plus 17/17 Returning Officer =SUM() errors caught without altering any source vote.
tags: [Form20Former, Frugal AI, Elections, Tutorial, marimo-app]
author_or_source: Amit Kumar · india-boothresults v0.4.0 · Harvard Dataverse doi:10.7910/DVN/FBG1EJ
external_url: https://huggingface.co/amitportal/india-boothresults
external_label: Hugging Face Model Weights
marimo_slug: form20former_applet
promote_to: [home]
---

Public-interest AI should never be a black box you have to take on faith. Anyone should be able to upload an official Indian Election Commission **Form 20 Final Result Sheet**, watch the tool read it, see whether every polling booth's votes add up to the printed total, and inspect the Python code underneath.

Below is the interactive digitisation app (with side-by-side Indian language labels), a 4-step guide on how to check any Form 20 file yourself, and verified results across **10 official Gujarat Form 20 PDFs spanning 9 elections (2002–2024) and 6 completely different document layouts**.

{{marimo:form20former_applet|Launch Form20Former v2 — Booth-Result Digitisation App}}

> **Full Public Platform (Cloudflare Workers + ONNX + D1):** For instant sub-second load, side-by-side PDF cell overlays, folder uploads, Pan-India vertical proofchecking against **38,048 contests** (`TCPD Lok Dhaba` 1990–2023 + `in-rolls/eci_results` 2023–present), and contextual human feedback collection for v3 retraining, use **[BoothResults Commons](https://boothresults-commons.mission-azaadi.workers.dev)**.

### Step-by-Step Guide: How to Digitise & Verify Any Form 20 PDF in 4 Steps

- **Step 1 — Upload a PDF, scan image, or CSV and pick your scope:** Open Tab 1 (`Table & PDF Digitiser`), upload any official Form 20 file (or test one of the built-in historical sheets), and choose `Single Page` or `All Pages in PDF`. To inspect a single cropped digit cell or verify blank-vs-zero detection directly, open Tab 2 (`Visual Cell & Blank-vs-Zero Reader`).
- **Step 2 — Automatic handling of digital PDFs vs pure photocopy scans:** When a PDF contains digital text (Types 1–5 below), **Coordinate-Stream Virtual Grid Recovery** straightens rotated `0°/90°/180°/270°` pages, aligns columns even without drawn table borders, and strips title banners in under 3 seconds right in your browser. When a PDF is a pure photocopy scan with zero or garbled embedded text (Type 6 below), **OpenCV 4-Way Rotation + Projection-Variance Deskew + Gridline Erasure** slices every cell and reads it directly in your browser using **ONNX Runtime Web (WASM SIMD)** with live page-by-page progress and cross-page glyph caching — while Tab 2 runs `Form20VisualCellNetV2` live on individual cropped cells to demonstrate blank-paper vs printed-`0` separation.
- **Step 3 — Reading table columns even without headers or fixed order:** `Form20AxialFormer-Nano` (`7.03 MB` CPU model) reads across rows and down columns together to identify serial numbers, polling stations, candidates, NOTA, rejected votes, valid totals, grand totals, tendered votes, and empty placeholder columns — whether or not the sheet includes a `Total of Valid Votes` column.
- **Step 4 — Automatic vote addition check & safety stop:** A sheet is marked **ACCEPTED** only if **100% of audited booths** add up cleanly and the statistical safety score clears the cutoff. If a Returning Officer's own spreadsheet truncated its `=SUM()` formula (Type 5 below), the tool refuses to silently accept the wrong official total, flags the exact formula bug, and displays both the printed total and the true all-candidate sum without changing a single source digit.

### Verified Results Across 10 Official Gujarat Form 20 PDFs (6 Distinct Formats · 2002–2024)

Every row below comes from testing the official Election Commission Form 20 PDF archived on [Harvard Dataverse `doi:10.7910/DVN/FBG1EJ`](https://doi.org/10.7910/DVN/FBG1EJ).

<div class="proof-table-wrap">
<table class="proof-table">
<thead>
<tr>
<th>#</th>
<th>Election &amp; Constituency</th>
<th>Form 20 Layout Type</th>
<th>Extraction Method</th>
<th>Booths Verified</th>
<th>Safety Score</th>
<th>Verdict</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>2022 Assembly · AC 8 Tharad</td>
<td><strong>Type 1:</strong> Wide post-2008 ruled digital PDF (21 cols, 6 pp.)</td>
<td>Virtual coordinate grid (2.59 s)</td>
<td><code>49 / 49</code> (100%)</td>
<td><code>0.0576</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>2</td>
<td>2024 Lok Sabha · AC 1 Abdasa</td>
<td><strong>Type 1:</strong> Multi-page Lok Sabha digital PDF (18 cols, 13 pp.)</td>
<td>Virtual coordinate grid (1.44 s)</td>
<td><code>32 / 32</code> (100%)</td>
<td><code>0.0512</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>3</td>
<td>2012 Assembly · AC 10 Danta (ST)</td>
<td><strong>Type 2:</strong> Rotated <code>90°</code> landscape-in-portrait digital PDF</td>
<td>Auto-rotated grid (0.41 s)</td>
<td><code>14 / 14</code> (100%)</td>
<td><code>0.0107</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>4</td>
<td>2014 Lok Sabha · AC 140 Dabhoi</td>
<td><strong>Type 2:</strong> Rotated <code>90°</code> + <code>Tendered</code> before <code>Total</code></td>
<td>Auto-rotated grid (0.46 s)</td>
<td><code>15 / 15</code> (100%)</td>
<td><code>0.0090</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>5</td>
<td>2017 Assembly · AC 170 Mahuva (ST)</td>
<td><strong>Type 3:</strong> Variant omitting <code>Total of Valid Votes</code></td>
<td>No-valid-column check (0.71 s)</td>
<td><code>36 / 36</code> (100%)</td>
<td><code>0.0105</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>6</td>
<td>2004 Lok Sabha · AC 24 Jodiya</td>
<td><strong>Type 4:</strong> Pre-2008 borderless underscore-ruled PDF</td>
<td>Borderless virtual grid (0.53 s)</td>
<td><code>13 / 13</code> (100%)</td>
<td><code>0.0260</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>7</td>
<td>2007 Assembly · AC 14 Tankara</td>
<td><strong>Type 4:</strong> Pre-2008 dense 31-booth borderless PDF</td>
<td>Borderless virtual grid (0.91 s)</td>
<td><code>31 / 31</code> (100%)</td>
<td><code>0.0083</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>8</td>
<td>2002 Assembly · AC 1 Abdasa</td>
<td><strong>Type 5A:</strong> Title banner + 5 blank placeholder columns</td>
<td>Empty-column filter (0.41 s)</td>
<td><code>18 / 18</code> (100%)</td>
<td><code>0.0122</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
<tr>
<td>9</td>
<td>2007 Assembly · AC 1 Abdasa</td>
<td><strong>Type 5B:</strong> Official RO Excel <code>=SUM()</code> bug (first 3 of 6 cands; <code>131</code> vs <code>503</code>)</td>
<td>Formula-truncation audit (0.52 s)</td>
<td><code>17 / 17</code> caught (6,726 omitted votes)</td>
<td>Held (0 edits)</td>
<td><strong>SOURCE DEFECT</strong></td>
</tr>
<tr>
<td>10</td>
<td>2019 Lok Sabha · AC 20 Kheralu</td>
<td><strong>Type 6:</strong> Pure sideways <code>90°</code> photocopy scan (0 PDF text)</td>
<td>Desktop CPU OCR + VisualCellNetV2 (20.9 s)</td>
<td><code>13 / 13</code> (100%)</td>
<td><code>0.0269</code></td>
<td><strong>ACCEPTED</strong></td>
</tr>
</tbody>
</table>
</div>

**Summary:** Across all **9 clean official PDFs**, **`221 / 221` booths (`100.0%`)** passed exact vote addition — and on the 10th file (`2007 AC 1 Abdasa`), **`17 / 17` booths (`6,726` omitted tail votes)** were flagged as an official Returning Officer spreadsheet truncation without changing a single source digit.

### Verified Output Across All 6 Form 20 Formats

<div class="proof-gallery">
<figure class="proof-card">
<img src="./assets/form20-proof/type1_2022_tharad.webp" alt="Form20Former output on 2022 Gujarat Assembly AC 8 Tharad Form 20 PDF showing 49 of 49 booths verified" loading="lazy" decoding="async">
<figcaption><strong>Type 1 · Wide Post-2008 Digital PDF (2022 AC 8 Tharad):</strong> 21-column sheet verified in 2.59 s — <code>49 / 49</code> booths matched.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type2_2014_dabhoi_reordered.webp" alt="Form20Former output on 2014 Lok Sabha AC 140 Dabhoi rotated 90 degrees with Tendered column before Total" loading="lazy" decoding="async">
<figcaption><strong>Type 2 · Rotated 90° + Reordered Columns (2014 AC 140 Dabhoi):</strong> <code>Tendered Votes</code> sits before <code>Total</code> on a rotated page — <code>15 / 15</code> booths verified in 464 ms.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type3_2017_mahuva_omitted_valid.webp" alt="Form20Former output on 2017 Assembly AC 170 Mahuva omitting Total of Valid Votes column" loading="lazy" decoding="async">
<figcaption><strong>Type 3 · Omitted Total of Valid Votes (2017 AC 170 Mahuva):</strong> Automatically verifies <code>Candidates + NOTA + Rejected = Total</code> across <code>36 / 36</code> booths.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type4_2007_tankara_borderless.webp" alt="Form20Former output on 2007 Assembly AC 14 Tankara pre-2008 borderless PDF recovering 31 of 31 booths" loading="lazy" decoding="async">
<figcaption><strong>Type 4 · Pre-2008 Borderless PDF (2007 AC 14 Tankara):</strong> Zero drawn table lines; virtual coordinate grid verifies <code>31 / 31</code> booths.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type5_2007_abdasa_ro_defect.webp" alt="Form20Former forensic audit catching the 2007 AC 1 Abdasa Returning Officer Excel SUM truncation bug across 17 booths" loading="lazy" decoding="async">
<figcaption><strong>Type 5 · Official Returning Officer =SUM() Bug (2007 AC 1 Abdasa):</strong> Catches truncated 3-of-6 candidate sums on <code>17 / 17</code> booths (<code>6,726</code> omitted votes, e.g., Cher Nani <code>131</code> vs <code>503</code>) with zero source digits altered.</figcaption>
</figure>
<figure class="proof-card">
<img src="./assets/form20-proof/type6_2019_kheralu_scan.webp" alt="Form20Former output on 2019 Lok Sabha AC 20 Kheralu pure sideways image scan auto-rotated 90 degrees and verified 13 of 13 booths" loading="lazy" decoding="async">
<figcaption><strong>Type 6 · Pure Sideways 90° Image Scan (2019 AC 20 Kheralu):</strong> Zero embedded PDF text; auto-rotates <code>90°</code>, deskews, erases gridlines, and verifies <code>13 / 13</code> booths on desktop CPU in <code>20.9 s</code>.</figcaption>
</figure>
</div>

You can also try the interactive lab underneath [Form20Former v2 Lab](./index.html#lab-form20), or inspect the [open Python code](./wasm/form20former_notebook.html).
