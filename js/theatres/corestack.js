/**
 * Theatre 5: CoRE Stack (IIT Delhi) — Pan-India Village-Level Data & Cross-Layer Analysis
 * Grounded directly in core-stack-backend and landscape-explorer (Know Your Landscape
 * & /explore_data GeoLibre):
 *   1. Pan-India Village Geometry Backbone (cs_admin_standard.gpkg, 630,898 villages)
 *   2. Facilities Proximity (4,209,378 points -> 25 L3 classes -> 11 L2 categorical needs)
 *   3. Mission Antyodaya 2020 Cluster Analysis (~250 raw -> 121 params -> 64 features -> 21 indicators)
 *   4. 20th Livestock Census Village Mapping (513,599 villages; Large vs Small animal economies)
 *   5. Live Cross-Layer Decision Synthesis in KYL & GeoLibre (85 layers: 41 WMS + 44 lazy WFS)
 */

import {
  PALETTE,
  drawArrow,
  drawGlowCircle,
  drawPill,
  drawPolygon,
  drawRoundRect,
  laggedStart,
  lerp,
  smooth,
} from "../stage-engine.js";

const CROSS_LAYER_SCENARIOS = [
  {
    id: "water",
    label: "1. Water-Security Triage",
    headline: "111,658 Villages (17.7% of India) at Water-Security Risk",
    layers: ["MWS Hydrology", "Antyodaya: Irrigation (Low) + Farm Emp. (High)", "Livestock Water Budget"],
    verdict:
      "Overlaying Antyodaya Farm Employment (High) and Irrigation (Low) with stressed Micro-Watersheds and livestock water demand pinpoints villages needing urgent rainwater harvesting and watershed works.",
    targetVillage: 1,
    accent: "#FF6B6B",
  },
  {
    id: "dairy",
    label: "2. Dairy & Vet Siting",
    headline: "High Dairy Herd + Pastures + Distant Veterinary Support",
    layers: ["Livestock: High Female Cattle/Buffalo", "Antyodaya: High Common Pastures", "Facilities: Dairy/Vet > 11 km"],
    verdict:
      "Pairing large female dairy herds and common pastures with distant Livestock Support Access identifies concrete candidate villages for milk chilling routes and mobile veterinary outreach.",
    targetVillage: 2,
    accent: "#F4C430",
  },
  {
    id: "credit",
    label: "3. SHG Credit vs Bank Access",
    headline: "42,744 Villages With Strong SHGs Yet Low Credit Uptake",
    layers: ["Facilities: Financial Inclusion < 2.2 km", "Antyodaya: High SHG Fed. + Low SHG Credit"],
    verdict:
      "Crossing physical bank/CSC distance with Antyodaya SHG credit separates 'no bank nearby' from 'bank is close, institutional credit linkage is blocked.'",
    targetVillage: 0,
    accent: "#58C4DD",
  },
  {
    id: "school",
    label: "4. Full Schooling Ladder",
    headline: "Baseline Bundle (max) Catches Hidden Secondary-School Gaps",
    layers: ["Facilities L2: Essential Education (max rollup)", "Primary 1.2 km vs Secondary 9.4 km"],
    verdict:
      "Using the farthest required school tier (max) instead of average distance exposes where a close primary school hides a 9.4 km secondary-school dropout cliff.",
    targetVillage: 3,
    accent: "#5CD68D",
  },
];

export function createCoreStackTheatre(benchmarks) {
  const cs = benchmarks.corestack;
  const state = {
    scenarioId: "water",
    selectedNeedIdx: 0,
    selectedAntyodayaIdx: 17, // Irrigation & Watershed
  };

  const acts = [
    {
      shortLabel: "Act I",
      title: "Pan-India Village Anchor: Bridging Micro-Watersheds to Villages",
      durationSec: 12.5,
      latex: "983,551\\; \\text{raw inputs} \\to 630,898\\; \\text{standard villages } (\\text{cs\\_admin\\_standard.gpkg})",
      formulaFallback: "cs_admin_standard.gpkg: 630,898 repaired villages joining MWS hydrology to rural planning",
      narration:
        "Rural life unfolds at village and Gram Panchayat scale, while ecology flows along micro-watersheds. One SQLite-indexed village backbone unites both on demand in seconds.",
    },
    {
      shortLabel: "Act II",
      title: "4.21M Public Facilities -> 11 Categorical Village Needs",
      durationSec: 14.0,
      latex: "d_{\\text{bundle}} = \\max_{k} d_k\\;(\\text{Edu, Health, Fin}),\\quad d_{\\text{gateway}} = \\min_{j} d_j\\;(\\text{Mandi, Adv. Health})",
      formulaFallback: "4,209,378 points -> 25 L3 classes -> 11 L2 categorical needs (max bundles vs min gateways)",
      narration:
        "Cross-border R-tree and KD-tree routing measures true distance from every village to 11 categorical needs, exposing bottlenecks like distant secondary schools.",
    },
    {
      shortLabel: "Act III",
      title: "Mission Antyodaya: ~250 Survey Fields -> 21 Actionable Indicators",
      durationSec: 14.5,
      latex: "\\sim 250\\; \\text{raw cols} \\to 121\\; \\text{params} \\to 64\\; \\text{features} \\xrightarrow{\\text{K-Means}} 21\\; \\text{Low/Med/High indicators}",
      formulaFallback: "631,249 villages: ~250 raw survey columns squashed cleanly into 21 clustered Low/Med/High indicators",
      narration:
        "Squashing ~250 raw Mission Antyodaya columns into 21 clean Low/Medium/High indicators lets block planners spot multi-sector bottlenecks while keeping 109 raw fields inspectable.",
    },
    {
      shortLabel: "Act IV",
      title: "Village Livestock Mapping: Large Dairy Capital vs Small-Animal Buffer",
      durationSec: 13.0,
      latex: "513,599\\; \\text{villages } (86.81\\%\\text{ matched}):\\; \\text{Large (Cattle+Buffalo)} \\;\\&\\; \\text{Small (Goat+Sheep+Pig)}",
      formulaFallback: "513,599 villages (536.76M national headcount): Large dairy/water demand vs Small landless resilience",
      narration:
        "Child-village name-set overlap resolves uncoded Livestock Census rows. Separating large dairy animals from small liquid herds links fodder, water budgets, and landless livelihoods.",
    },
    {
      shortLabel: "Act V",
      title: "Interconnected Synthesis in Know Your Landscape & GeoLibre",
      durationSec: 14.5,
      latex: "\\text{Facilities}_{11} \\;\\oplus\\; \\text{Antyodaya}_{21} \\;\\oplus\\; \\text{Livestock}_{5} \\;\\oplus\\; \\text{MWS} \\xrightarrow{/\\text{explore\\_data}} 85\\; \\text{live layers}",
      formulaFallback: "Facilities + Antyodaya + Livestock + Watersheds -> 85 lazy-hydrated GeoLibre layers (7.5–43.9s compute)",
      narration:
        "In Know Your Landscape and GeoLibre (/explore_data), all three village layers combine with watersheds and IMD SPI-6 drought to turn raw maps into clear field decisions.",
    },
  ];

  // Representative 4-village block mosaic for clear 3B1B visual storytelling
  function getVillagePolys(mx, my, mw, mh) {
    return [
      {
        name: "V1 · North Bank",
        pts: [[mx + 22, my + 48], [mx + mw * 0.48, my + 38], [mx + mw * 0.50, my + mh * 0.48], [mx + 20, my + mh * 0.50]],
        center: [mx + mw * 0.27, my + mh * 0.30],
        tier: "HIGH",
        large: 420,
        small: 180,
      },
      {
        name: "V2 · Dryland Basin",
        pts: [[mx + mw * 0.48, my + 38], [mx + mw - 20, my + 46], [mx + mw - 24, my + mh * 0.52], [mx + mw * 0.50, my + mh * 0.48]],
        center: [mx + mw * 0.72, my + mh * 0.31],
        tier: "LOW",
        large: 610,
        small: 340,
      },
      {
        name: "V3 · Pasture Belt",
        pts: [[mx + 20, my + mh * 0.50], [mx + mw * 0.50, my + mh * 0.48], [mx + mw * 0.46, my + mh - 36], [mx + 26, my + mh - 42]],
        center: [mx + mw * 0.26, my + mh * 0.72],
        tier: "MEDIUM",
        large: 890,
        small: 290,
      },
      {
        name: "V4 · Border Hamlet",
        pts: [[mx + mw * 0.50, my + mh * 0.48], [mx + mw - 24, my + mh * 0.52], [mx + mw - 26, my + mh - 34], [mx + mw * 0.46, my + mh - 36]],
        center: [mx + mw * 0.71, my + mh * 0.72],
        tier: "LOW",
        large: 210,
        small: 760,
      },
    ];
  }

  function render(ctx, { w, h, actIndex, t }) {
    drawPill(ctx, "CORE STACK (IIT DELHI) · PAN-INDIA VILLAGE DATA & KYL / GEOLIBRE SYNTHESIS", 18, 20, PALETTE.emerald);

    const mx = 22;
    const my = 50;
    const mw = Math.min(w * 0.54, 400);
    const mh = h - 74;
    const rx = mx + mw + 18;
    const rw = Math.max(155, w - rx - 18);

    if (actIndex === 2) {
      // Act III: Dramatic 3B1B Funnel: ~250 Raw Antyodaya Cols -> 121 -> 64 -> 21 Indicators -> 4 Profiles
      const fw = w - 48;
      const stages = [
        { x: 24, w: fw * 0.21, title: "~250 RAW FIELDS", sub: "32 State/UT CSVs\n631,249 villages", col: PALETTE.coral },
        { x: 24 + fw * 0.25, w: fw * 0.20, title: "121 -> 64 FEATURES", sub: "Ratios, binary,\nordinal scores", col: PALETTE.gold },
        { x: 24 + fw * 0.49, w: fw * 0.22, title: "21 INDICATORS", sub: "MiniBatch K-Means\nLow / Med / High", col: PALETTE.cyan },
        { x: 24 + fw * 0.75, w: fw * 0.25, title: "DECISION PROFILES", sub: "109 raw fields kept\nin KYL for drill-down", col: PALETTE.emerald },
      ];
      stages.forEach((st, i) => {
        const p = laggedStart(t, i, 4, 0.2);
        const sh = lerp(164, 96, i / 3);
        const sy = 70 + (164 - sh) / 2;
        drawRoundRect(ctx, st.x, sy, st.w, sh, 10);
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fill();
        ctx.strokeStyle = p > 0.2 ? st.col : PALETTE.slate;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = st.col;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(st.title, st.x + 10, sy + 26);
        st.sub.split("\n").forEach((ln, li) => {
          ctx.fillStyle = PALETTE.ink;
          ctx.font = '10px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(ln, st.x + 10, sy + 50 + li * 16);
        });
        if (i < 3) {
          drawArrow(ctx, st.x + st.w + 2, 152, stages[i + 1].x - 3, 152, st.col, p, 2);
        }
      });

      // Bottom: 4 Verified National Cross-Category Village Profiles
      const py = 252;
      const cardW = (fw - 18) / 2;
      cs.antyodaya_profiles.forEach((prof, i) => {
        const cx = 24 + (i % 2) * (cardW + 18);
        const cy = py + Math.floor(i / 2) * 84;
        const p = laggedStart(t, i + 1, 5, 0.14);
        const col = i === 0 ? PALETTE.coral : i === 1 ? PALETTE.gold : i === 2 ? PALETTE.cyan : PALETTE.emerald;
        drawRoundRect(ctx, cx, cy, cardW, 74, 9);
        ctx.fillStyle = "rgba(12, 19, 36, 0.92)";
        ctx.fill();
        ctx.strokeStyle = p > 0.2 ? col : PALETTE.slate;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(`${prof.title} · ${prof.villages.toLocaleString()} villages`, cx + 10, cy + 22, cardW - 20);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(prof.rule, cx + 10, cy + 44, cardW - 20);
        drawRoundRect(ctx, cx + 10, cy + 56, Math.max(10, (cardW - 20) * (prof.pct / 20) * p), 6, 3);
        ctx.fillStyle = col;
        ctx.fill();
      });
      return;
    }

    if (actIndex === 3) {
      // Act IV: Village Livestock Economies (Large Dairy Capital vs Small-Animal Landless Buffer)
      const bx = 26;
      const by = 56;
      const bw = w - 52;
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("20TH LIVESTOCK CENSUS · 513,599 MATCHED LGD VILLAGES (536.76M NATIONAL HEADCOUNT)", bx, by + 12);

      cs.livestock_species.forEach((sp, i) => {
        const p = laggedStart(t, i, 5, 0.14);
        const y = by + 32 + i * 54;
        const isLarge = sp.group.startsWith("Large");
        const col = isLarge ? PALETTE.gold : PALETTE.emerald;

        ctx.fillStyle = PALETTE.ink;
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${sp.name} (${sp.group})`, bx, y + 14);
        ctx.fillStyle = col;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = "right";
        ctx.fillText(`${sp.millions.toFixed(1)}M (${sp.share_pct}%)`, bx + bw, y + 14);
        ctx.textAlign = "left";

        drawRoundRect(ctx, bx, y + 22, bw, 14, 7);
        ctx.fillStyle = PALETTE.slate;
        ctx.fill();
        drawRoundRect(ctx, bx, y + 22, Math.max(8, bw * (sp.share_pct / 40) * p), 14, 7);
        ctx.fillStyle = col;
        ctx.fill();
      });

      // Two-economy summary cards at bottom
      const cy = by + 308;
      const cw = (bw - 16) / 2;
      drawRoundRect(ctx, bx, cy, cw, 68, 9);
      ctx.fillStyle = PALETTE.goldFill;
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText("LARGE ANIMALS (CATTLE + BUFFALO)", bx + 10, cy + 22);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Dairy capital (female share), fodder & water budget", bx + 10, cy + 44);

      drawRoundRect(ctx, bx + cw + 16, cy, cw, 68, 9);
      ctx.fillStyle = PALETTE.emeraldFill;
      ctx.fill();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.stroke();
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText("SMALL ANIMALS (GOAT + SHEEP + PIG)", bx + cw + 26, cy + 22);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Liquid livelihood cushion for landless households", bx + cw + 26, cy + 44);
      return;
    }

    // Acts I, II, V: Live Village Mosaic Canvas + Right Telemetry / Cross-Layer Card
    drawRoundRect(ctx, mx, my, mw, mh, 12);
    ctx.fillStyle = "rgba(10, 17, 32, 0.94)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.stroke();

    const villages = getVillagePolys(mx, my, mw, mh);
    const scen = CROSS_LAYER_SCENARIOS.find((s) => s.id === state.scenarioId) || CROSS_LAYER_SCENARIOS[0];

    // Draw 4 village polygons styled by Antyodaya rdbu / scenario focus
    villages.forEach((v, idx) => {
      const p = laggedStart(t, idx, 4, 0.12);
      const isTarget = actIndex === 4 && idx === scen.targetVillage;
      let fill =
        v.tier === "HIGH"
          ? "rgba(88, 196, 221, 0.16)"
          : v.tier === "MEDIUM"
          ? "rgba(244, 196, 48, 0.14)"
          : "rgba(255, 107, 107, 0.16)";
      let stroke =
        isTarget ? scen.accent : v.tier === "HIGH" ? PALETTE.cyan : v.tier === "MEDIUM" ? PALETTE.gold : PALETTE.coral;
      if (actIndex === 0) {
        fill = "rgba(88, 196, 221, 0.10)";
        stroke = PALETTE.cyan;
      }
      drawPolygon(ctx, v.pts, fill, stroke, isTarget ? 2.6 : 1.3, p);
    });

    // Micro-Watershed organic overlay crossing village boundaries
    const mwsPts = [
      [mx + 38, my + 66],
      [mx + mw * 0.56, my + 44],
      [mx + mw * 0.88, my + 128],
      [mx + mw * 0.72, my + mh - 52],
      [mx + 48, my + mh * 0.68],
    ];
    drawPolygon(ctx, mwsPts, "transparent", PALETTE.cyan, 2.0, smooth(t));
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillText("MICRO-WATERSHED BOUNDARY (mws WFS)", mx + 26, my + 24);

    // Facility rays in Act II or Act V
    if (actIndex === 1 || actIndex === 4) {
      const srcV = villages[actIndex === 4 ? scen.targetVillage : 3];
      const targets = [
        { x: mx + mw * 0.18, y: my + mh * 0.18, label: "Primary (1.2 km)", col: PALETTE.emerald },
        { x: mx + mw * 0.88, y: my + mh * 0.16, label: "Secondary (9.4 km · MAX)", col: PALETTE.gold },
        { x: mx + mw * 0.90, y: my + mh * 0.84, label: "Cross-Tehsil Mandi (2.6 km · MIN)", col: PALETTE.cyan },
      ];
      targets.forEach((tg, i) => {
        const p = laggedStart(t, i, 3, 0.2);
        drawGlowCircle(ctx, tg.x, tg.y, 5, tg.col, 1);
        drawArrow(ctx, srcV.center[0], srcV.center[1], tg.x, tg.y, tg.col, p, 2);
        ctx.fillStyle = tg.col;
        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.fillText(tg.label, Math.min(tg.x - 16, mx + mw - ctx.measureText(tg.label).width - 10), tg.y - 8);
      });
    }

    // Draw labels last so route lines stay behind the text.
    villages.forEach(v => {
      const [x,y] = v.center;
      drawRoundRect(ctx, x-75, y-14, 150, 31, 5);
      ctx.fillStyle = "#081426ed";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(v.name, x, y-2, 142);
      ctx.fillStyle = "#c1d3df";
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.fillText(`Tier: ${v.tier} · Herd: ${v.large}L/${v.small}S`, x, y+10, 142);
      ctx.textAlign = "left";
    });

    // Right panel
    drawRoundRect(ctx, rx, my, rw, mh, 12);
    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
    ctx.fill();
    ctx.strokeStyle = actIndex === 4 ? scen.accent : PALETTE.emerald;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (actIndex === 0) {
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("SUB-MINUTE ON-DEMAND ENGINE", rx + 12, my + 26);
      cs.tehsil_validation.forEach((row, i) => {
        const y = my + 52 + i * 76;
        drawRoundRect(ctx, rx + 12, y, rw - 24, 64, 8);
        ctx.fillStyle = "rgba(8, 14, 28, 0.92)";
        ctx.fill();
        ctx.strokeStyle = PALETTE.gridStrong;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(row.pipeline, rx + 20, y + 20);
        ctx.fillStyle = PALETTE.cyan;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(`440/440 tehsils · Median ${row.median_s}s`, rx + 20, y + 40);
      });
      drawPill(ctx, "EXPLICIT STATUS FLAGS: NO FAKE ZEROS", rx + 12, my + mh - 24, PALETTE.gold);
    } else if (actIndex === 1) {
      const need = cs.facility_needs_11[state.selectedNeedIdx] || cs.facility_needs_11[0];
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("11 CATEGORICAL NEEDS (4.21M PTS)", rx + 12, my + 26);
      drawRoundRect(ctx, rx + 12, my + 44, rw - 24, 118, 8);
      ctx.fillStyle = "rgba(8, 14, 28, 0.92)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(need.name, rx + 20, my + 68);
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(`Domain: ${need.domain} · Rollup: ${need.rollup.toUpperCase()}`, rx + 20, my + 90);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      const words = need.rule.split(" ");
      let firstLine = words.shift();
      while (words.length && ctx.measureText(firstLine + " " + words[0]).width < rw - 40) {
        firstLine += " " + words.shift();
      }
      ctx.fillText(firstLine, rx + 20, my + 114);
      ctx.fillText(words.join(" "), rx + 20, my + 130, rw - 40);

      const logic = [
        ["max (3 bundles)", "Farthest required tier (bottleneck)", PALETTE.gold],
        ["min (4 gateways)", "Nearest qualifying option", PALETTE.cyan],
        ["direct (4 single)", "1-to-1 PDS, Dairy, Coop, Agri", PALETTE.emerald],
      ];
      logic.forEach(([k, v, col], i) => {
        const y = my + 184 + i * 54;
        ctx.fillStyle = col;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(k, rx + 14, y);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(v, rx + 14, y + 18);
      });
    } else {
      // Act V: Live Cross-Layer Decision Synthesis Card
      ctx.fillStyle = scen.accent;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("LIVE KYL + GEOLIBRE (/explore_data)", rx + 12, my + 26);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(scen.label, rx + 12, my + 52);

      scen.layers.forEach((lyr, i) => {
        const y = my + 74 + i * 44;
        drawRoundRect(ctx, rx + 12, y, rw - 24, 36, 7);
        ctx.fillStyle = "rgba(8, 14, 28, 0.92)";
        ctx.fill();
        ctx.strokeStyle = scen.accent;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(`+ ${lyr}`, rx + 20, y + 22, rw - 40);
      });

      const fy = my + 226;
      ctx.fillStyle = PALETTE.emerald;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText("LIVE STACK ARCHITECTURE", rx + 12, fy);
      const stack = [
        "• 85 GeoLibre layers (41 WMS + 44 lazy WFS)",
        "• 3 merged PRs in opengeos/GeoLibre",
        "• IMD SPI-6 drought kept separate",
        "• Excel + COG + STAC + 5 Colab notebooks",
      ];
      stack.forEach((ln, idx) => {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(ln, rx + 12, fy + 20 + idx * 20);
      });
    }
  }

  function buildSandbox(container, api) {
    // 1. Cross-Layer Village Planning Scenarios
    const scenGroup = document.createElement("div");
    scenGroup.className = "sandbox-group";
    scenGroup.innerHTML = `
      <div class="sandbox-label"><span>Cross-Layer Decision Scenarios</span><span>Act V</span></div>
      <div class="pill-row" id="cs-scen-pills"></div>
      <div class="status-banner pass" id="cs-scen-msg" style="margin-top:10px"></div>
    `;
    const pills = scenGroup.querySelector("#cs-scen-pills");
    const msg = scenGroup.querySelector("#cs-scen-msg");

    const renderScen = (s) => {
      state.scenarioId = s.id;
      msg.innerHTML = `<strong>${s.headline}</strong><br>${s.verdict}`;
      api.redraw();
    };
    CROSS_LAYER_SCENARIOS.forEach((s, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `toggle-pill${idx === 0 ? " active" : ""}`;
      btn.textContent = s.label;
      btn.addEventListener("click", () => {
        pills.querySelectorAll(".toggle-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderScen(s);
        api.goToAct(4, 0.9);
      });
      pills.appendChild(btn);
    });
    renderScen(CROSS_LAYER_SCENARIOS[0]);
    container.appendChild(scenGroup);

    // 2. 11 Facility Categorical Needs Inspector
    const facGroup = document.createElement("div");
    facGroup.className = "sandbox-group";
    facGroup.innerHTML = `
      <div class="sandbox-label"><span>11 Facility Categorical Needs</span><span>Act II</span></div>
      <select class="sandbox-select" id="cs-need-sel" aria-label="Select facility categorical need"></select>
      <div class="status-banner warn" id="cs-need-out" style="margin-top:8px"></div>
    `;
    const nSel = facGroup.querySelector("#cs-need-sel");
    const nOut = facGroup.querySelector("#cs-need-out");
    cs.facility_needs_11.forEach((n, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${idx + 1}. ${n.name} (${n.rollup})`;
      nSel.appendChild(opt);
    });
    const showNeed = (jump = false) => {
      state.selectedNeedIdx = Number(nSel.value);
      const n = cs.facility_needs_11[state.selectedNeedIdx];
      nOut.innerHTML = `<strong>${n.domain} · Rollup: <code>${n.rollup}</code></strong><br>${n.rule}`;
      if (jump) api.goToAct(1, 0.9);
    };
    nSel.addEventListener("change", () => showNeed(true));
    showNeed(false);
    container.appendChild(facGroup);

    // 3. 21 Mission Antyodaya Indicators Inspector
    const antGroup = document.createElement("div");
    antGroup.className = "sandbox-group";
    antGroup.innerHTML = `
      <div class="sandbox-label"><span>21 Antyodaya Clustered Indicators</span><span>631,249 Villages</span></div>
      <select class="sandbox-select" id="cs-ant-sel" aria-label="Select Mission Antyodaya indicator"></select>
      <div class="kv-grid" id="cs-ant-kv" style="margin-top:8px"></div>
    `;
    const aSel = antGroup.querySelector("#cs-ant-sel");
    const aKv = antGroup.querySelector("#cs-ant-kv");
    cs.antyodaya_21_categories.forEach((cat, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${idx + 1}. ${cat.name}`;
      if (idx === state.selectedAntyodayaIdx) opt.selected = true;
      aSel.appendChild(opt);
    });
    const showAnt = (jump = false) => {
      state.selectedAntyodayaIdx = Number(aSel.value);
      const c = cs.antyodaya_21_categories[state.selectedAntyodayaIdx];
      aKv.innerHTML = `
        <div class="kv-box"><span class="kv-k">Low / Medium Tier</span><span class="kv-v">${c.low_pct}% / ${c.med_pct}%</span></div>
        <div class="kv-box"><span class="kv-k">High Tier Share</span><span class="kv-v">${c.high_pct}%</span></div>
      `;
      if (jump) api.goToAct(2, 0.9);
    };
    aSel.addEventListener("change", () => showAnt(true));
    showAnt(false);
    container.appendChild(antGroup);
  }

  return {
    id: "corestack",
    title: "CoRE Stack — Pan-India Village Data & Cross-Layer Synthesis",
    subtitle: "Interconnecting 4.21M public facilities (11 needs), 631K Mission Antyodaya villages (21 clustered indicators), and 514K livestock villages inside KYL & GeoLibre.",
    links: [
      { label: "core-stack-backend ↗", url: "https://github.com/core-stack-org/core-stack-backend" },
      { label: "landscape-explorer ↗", url: "https://github.com/core-stack-org/landscape-explorer" },
      { label: "GeoLibre /explore_data ↗", url: "https://www.explorer.core-stack.org/explore_data" },
      { label: "Official Docs ↗", url: "https://docs.core-stack.org/" },
    ],
    acts,
    render,
    buildSandbox,
  };
}
