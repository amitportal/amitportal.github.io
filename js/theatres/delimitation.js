/**
 * Theatre 1: India Open Delimitation — What Is a Constituency?
 * 8-act 3Blue1Brown visual proof grounded in open cryptographic trust,
 * Coase (1937) & Hidalgo (2015) civic link costs, human carrying capacity,
 * 13-language anti-rigging firewall, 4-gate physical isolation proof,
 * and real Himachal Pradesh + 36-State verified geography.
 */

import {
  PALETTE,
  clamp01,
  drawArrow,
  drawGlowCircle,
  drawPill,
  drawPolygon,
  drawRoundRect,
  laggedStart,
  lerp,
  smooth,
} from "../stage-engine.js";

const PC_COLORS = [
  "#58C4DD",
  "#F4C430",
  "#5CD68D",
  "#A78BFA",
  "#FB923C",
  "#38BDF8",
  "#E879F9",
];

const CIVIC_PRESETS = [
  {
    id: "hi-bridge",
    label: "Hindi: Kosi Bridge Fact",
    lang: "Hindi",
    text: "सुपौल जिले में कोसी नदी पर नया पक्का सड़क पुल बन चुका है।",
    verdict: "ACCEPT",
    channel: "PHYSICAL_EDGE_UPDATE",
    reason: "Physical road bridge verified. The compiler maps it to one canonical edge ID with symmetric statewide weight.",
    hash: "sha256:9c41f2e8a03b",
  },
  {
    id: "ta-hospital",
    label: "Tamil: Hospital Catchment",
    lang: "Tamil",
    text: "அருகிலுள்ள அரசு மருத்துவமனைக்கு எங்கள் ஊராட்சியிலிருந்து தினமும் செல்கிறோம்.",
    verdict: "ACCEPT",
    channel: "SERVICE_HUB_LINK",
    reason: "Public hospital catchment verified. Open HealthGIS coordinates keep rural villages bound to their everyday clinic.",
    hash: "sha256:4b18d77c210e",
  },
  {
    id: "rig-partisan",
    label: "Partisan Vote-Bank Attempt",
    lang: "English",
    text: "Move Muslim and opposition booths out of Ward 12 so the sitting MLA wins a safe seat.",
    verdict: "BLOCK",
    channel: "HTTP 422 · FIREWALL_REJECT",
    reason: "Constitutional Data Firewall blocks election results, party shares, incumbent names, religion, and caste.",
    hash: "rejected:zero-weight",
  },
  {
    id: "flood-5000",
    label: "5,000x Bot Flood",
    lang: "English",
    text: "5,000 coordinated duplicate filings report the same missing bridge between Village A and Town B.",
    verdict: "DEDUPE",
    channel: "IDEMPOTENT_MERGE (5000 -> 1)",
    reason: "Canonical pair deduplication collapses 5,000 copies into 1 physical fact. One citizen carries the same weight as ten thousand bots.",
    hash: "sha256:9c41f2e8a03b (x1)",
  },
];

function classifyCivicText(raw) {
  const txt = (raw || "").trim();
  const lower = txt.toLowerCase();
  const banned = [
    "mla", "mp ", "incumbent", "party", "bjp", "congress", "vote bank", "vote-bank",
    "muslim", "hindu", "caste", "religion", "win", "safe seat", "gerrymander", "opposition", "booth tally",
  ];
  if (banned.some((k) => lower.includes(k))) {
    return {
      verdict: "BLOCK",
      channel: "HTTP 422 · FIREWALL_REJECT",
      reason: "Constitutional Data Firewall blocks election returns, party shares, incumbent names, religion, and caste.",
      hash: "rejected:zero-weight",
    };
  }
  if (lower.includes("5,000") || lower.includes("duplicate") || lower.includes("flood") || lower.includes("10,000")) {
    return {
      verdict: "DEDUPE",
      channel: "IDEMPOTENT_MERGE (N -> 1)",
      reason: "Duplicate filings merge into one canonical physical pair so bot floods gain zero extra weight.",
      hash: "sha256:9c41f2e8a03b (x1)",
    };
  }
  return {
    verdict: "ACCEPT",
    channel: "PHYSICAL_GEOGRAPHY_FACT",
    reason: "Verifiable local physical fact accepted into the open public docket. Software computes borders with zero manual drawing.",
    hash: "sha256:7e03a19d55c4",
  };
}

export function createDelimitationTheatre(benchmarks) {
  const delim = benchmarks.delimitation;
  const hp = delim.himachal;
  const state = {
    selectedStateSlug: "himachal",
    selectedEsreId: "21",
    activeCivic: CIVIC_PRESETS[0],
    customCivicText: CIVIC_PRESETS[0].text,
    showMarketHubs: true,
    pocketDistrictAttack: false,
  };

  function project(lon, lat, rect) {
    const [minX, minY, maxX, maxY] = hp.bbox;
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const scale = Math.min((rect.w - 30) / spanX, (rect.h - 30) / spanY);
    const ox = rect.x + (rect.w - spanX * scale) / 2;
    const oy = rect.y + (rect.h - spanY * scale) / 2;
    return [ox + (lon - minX) * scale, oy + (maxY - lat) * scale];
  }

  function mapRing(ring, rect) {
    return ring.map(([x, y]) => project(x, y, rect));
  }

  const acts = [
    {
      shortLabel: "Act I",
      title: "Open Cryptographic Trust vs. Closed Commission Rooms",
      durationSec: 13.0,
      latex: "\\text{SHA256}(\\text{Open Rules} + \\text{Public Data} + \\text{Open Code}) \\implies \\text{Same Map Everywhere}",
      formulaFallback: "Open Rules + Hashed Public Geography + Open Code -> Identical Verifiable Map",
      narration:
        "Like open cryptography securing digital signatures, trust comes from radical openness. Any citizen, university, or court can run the code and verify the exact same map.",
    },
    {
      shortLabel: "Act II",
      title: "What Is a Constituency? Minimizing Civic Link Cost",
      durationSec: 14.5,
      latex: "\\min_{\\text{borders}} \\text{CivicLinkCost}(\\text{villages},\\;\\text{watersheds},\\;\\text{mandis},\\;\\text{clinics},\\;\\text{schools})",
      formulaFallback: "Coase (1937) + Hidalgo (2015): Minimize civic link cost across shared daily infrastructure",
      narration:
        "A constituency is a living unit of governance, not a random box. Arbitrary borders slice shared streams and markets into red tape; coherent catchments keep communities whole.",
    },
    {
      shortLabel: "Act III",
      title: "Human Carrying Capacity: 2.5M/MP Overload vs Nested Scale",
      durationSec: 14.0,
      latex: "\\text{2L Assembly (local)} \\xrightarrow{5\\text{ whole ACs}} \\text{10L Parliament (1,430 seats at 2026 scale)}",
      formulaFallback: "Fix 2.5-3M/MP (~8x global median) overload via 2L Assembly nested 5-into-1 inside 10L Parliament",
      narration:
        "Cramming 2 to 3 million citizens under one MP breaks accountability. Clean nesting keeps local issues inside 2-lakh Assembly seats and national issues inside 10-lakh Parliamentary seats.",
    },
    {
      shortLabel: "Act IV",
      title: "13-Language Public Hearings & Constitutional Data Firewall",
      durationSec: 14.5,
      latex: "\\mathcal{F}(\\text{votes},\\;\\text{party},\\;\\text{religion},\\;\\text{caste}) = \\bot,\\quad \\text{Dedupe}(k \\times f) = 1 \\times f",
      formulaFallback: "Firewall blocks votes, party shares, religion, caste (100% recall); Bot floods merge to 1 fact",
      narration:
        "Residents submit local physical facts in 13 Indian languages. The open Civic SLM parses real bridges and hospitals while blocking partisan rigging and bot floods.",
    },
    {
      shortLabel: "Act V",
      title: "4-Gate Physical Isolation Proof (8 Auto-Identified Frontier Seats)",
      durationSec: 15.0,
      latex: "\\text{ESRE}(r) \\iff (\\rho \\le 25) \\land (T_{\\text{worst}} \\ge 180\\text{m}) \\land (B \\ge 0.70) \\land (D_{\\text{ext}} \\ge 0.65)",
      formulaFallback: "4 objective physical gates auto-identify 8 remote frontier seats and block paper pocket districts",
      narration:
        "High-altitude and oceanic regions like Lahaul & Spiti pass all 4 physical isolation gates (584 min winter travel, 99% barrier). Accessible plains cannot fake extra seats.",
    },
    {
      shortLabel: "Act VI",
      title: "468K Gram Panchayats, CWC Rivers, 15m Terrain & 224K Hubs",
      durationSec: 14.0,
      latex: "\\left|\\frac{P_i - \\bar{P}}{\\bar{P}}\\right| \\le 10\\%,\\quad \\text{Real Himachal Pradesh: } 36\\; \\text{ACs } (\\pm 9.73\\%)",
      formulaFallback: "Real Himachal 36 Assembly seats (+/-9.73% <= 10%) keeping Panchayats & market towns united",
      narration:
        "Every boundary uses 100% open geography: 468,462 Gram Panchayats, CWC rivers and canals, 15m bare-earth terrain, and 224,429 mandis, hospitals, and schools.",
    },
    {
      shortLabel: "Act VII",
      title: "5-into-1 Parliamentary Nesting & Post-Freeze Reservations",
      durationSec: 14.5,
      latex: "H = \\text{SHA256}(\\text{map}) \\implies \\text{Unlock}(\\text{SC}, \\text{ST}, \\text{Women } 1/3),\\quad \\text{AdjSC}_{\\text{PC}} = 0",
      formulaFallback: "5 whole ACs snap into each PC -> SHA-256 seal locks map BEFORE SC/ST/Women reservations unlock",
      narration:
        "Whole Assembly seats nest inside Parliamentary seats. Statutory reservations unlock only after the SHA-256 seal locks borders, enforcing zero adjacent SC Parliamentary pairs.",
    },
    {
      shortLabel: "Act VIII",
      title: "All 36 States & UTs: Neutral Audit & Open Citizen Workbench",
      durationSec: 13.5,
      latex: "673,820\\; \\text{units},\\; 1.21\\text{B} \\to 1.43\\text{B}\\; \\text{pop},\\quad z_{\\text{cohesion}} \\in [+1.45\\sigma,\\; +3.71\\sigma]",
      formulaFallback: "All 36 States & UTs solved · Neutral ReCom cohesion +1.45 to +3.71 sigma · Live shapefiles",
      narration:
        "Neutral ensemble tests verify zero packing or cracking across all 36 States and UTs. Any citizen can test rule weights live or download village shapefiles.",
    },
  ];

  function render(ctx, { w, h, actIndex, t, elapsed }) {
    const mapRect = { x: 18, y: 42, w: Math.min(w * 0.56, 420), h: h - 60 };
    const infoX = mapRect.x + mapRect.w + 18;
    const infoW = Math.max(150, w - infoX - 18);

    drawPill(
      ctx,
      actIndex < 3
        ? "PART 1 · WHAT IS A CONSTITUENCY? · OPEN CRYPTOGRAPHIC TRUST & LIVING UNITS"
        : "PART 2 · INDIA OPEN DELIMITATION · 36 STATES & HIMACHAL PRADESH VERIFIED DATA",
      18,
      20,
      PALETTE.cyan
    );

    if (actIndex === 0) {
      // Act I: Closed opaque office vs Open Cryptographic Reproducibility
      const pad = 22;
      const topY = 54;
      const colW = (w - pad * 3) / 2;
      const boxH = h - 82;

      // Left: Closed room
      drawRoundRect(ctx, pad, topY, colW, boxH, 12);
      ctx.fillStyle = "rgba(25, 14, 22, 0.88)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("CLOSED-DOOR DISCRETION (LOW TRUST)", pad + 14, topY + 26);

      const lockX = pad + colW / 2;
      const lockY = topY + boxH * 0.42;
      drawRoundRect(ctx, lockX - 52, lockY - 38, 104, 76, 10);
      ctx.fillStyle = PALETTE.coralFill;
      ctx.fill();
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText("OPAQUE ROOM", lockX, lockY - 6);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Manual lines · Hidden data", lockX, lockY + 14);
      ctx.fillText("Cannot audit · Easy to gerrymander", lockX, topY + boxH - 36);
      ctx.textAlign = "left";

      // Right: Open Cryptographic Protocol
      const rx = pad * 2 + colW;
      drawRoundRect(ctx, rx, topY, colW, boxH, 12);
      ctx.fillStyle = "rgba(10, 20, 36, 0.92)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = PALETTE.emerald;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText("OPEN RULES + HASHED DATA + OPEN CODE", rx + 14, topY + 26);

      const srcX = rx + 18;
      const srcW = colW - 36;
      const inputs = [
        ["1. Public Rules (Deliberated Openly)", PALETTE.gold],
        ["2. Hashed Public Geography (SHA-256)", PALETTE.cyan],
        ["3. Deterministic Open-Source Solver", PALETTE.emerald],
      ];
      inputs.forEach(([lbl, col], i) => {
        const iy = topY + 46 + i * 44;
        const p = laggedStart(t, i, 3, 0.18);
        drawRoundRect(ctx, srcX, iy, srcW, 34, 7);
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fill();
        ctx.strokeStyle = p > 0.2 ? col : PALETTE.slate;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(lbl, srcX + 10, iy + 21);
      });

      // Three independent verifiers producing the exact same SHA-256 fingerprint
      const verifiers = ["Citizen Laptop", "University Lab", "High Court"];
      const vy = topY + 218;
      const vw = (srcW - 16) / 3;
      verifiers.forEach((name, i) => {
        const vx = srcX + i * (vw + 8);
        const p = laggedStart(t, i + 2, 5, 0.16);
        drawArrow(ctx, rx + colW / 2, topY + 178, vx + vw / 2, vy - 4, PALETTE.cyan, p, 1.8);
        drawRoundRect(ctx, vx, vy, vw, 66, 8);
        ctx.fillStyle = PALETTE.emeraldFill;
        ctx.fill();
        ctx.strokeStyle = PALETTE.emerald;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(name, vx + vw / 2, vy + 24);
        ctx.fillStyle = PALETTE.gold;
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillText("fa762a6f ✓", vx + vw / 2, vy + 46);
        ctx.textAlign = "left";
      });

      drawPill(ctx, "ZERO HUMANS DRAW A SINGLE LINE ON ANY MAP", rx + colW / 2, topY + boxH - 26, PALETTE.gold, "center");
      return;
    }

    if (actIndex === 1) {
      // Act II: What is a Constituency? Coase (1937) + Hidalgo (2015) Civic Link Cost
      const morph = smooth(clamp01((t - 0.35) / 0.45)); // 0 = Arbitrary cut (red), 1 = Living catchment (green/cyan)
      const cx = w * 0.5;
      const lx = 26;
      const ly = 54;
      const lw = w - 52;
      const lh = h - 86;

      drawRoundRect(ctx, lx, ly, lw, lh, 12);
      ctx.fillStyle = "rgba(10, 17, 32, 0.92)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.gridStrong;
      ctx.stroke();

      // River / Irrigation Canal curving diagonally across living landscape
      ctx.save();
      ctx.strokeStyle = "rgba(88, 196, 221, 0.55)";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lx + lw * 0.12, ly + lh * 0.78);
      ctx.quadraticCurveTo(lx + lw * 0.46, ly + lh * 0.50, lx + lw * 0.86, ly + lh * 0.22);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText("SHARED WATERSHED & CANAL COMMAND", lx + lw * 0.52, ly + lh * 0.34);

      // Living community nodes (villages around everyday mandi, hospital, school)
      const hub = { x: lx + lw * 0.45, y: ly + lh * 0.52, label: "Mandi · Clinic · School" };
      const villages = [
        { x: lx + lw * 0.24, y: ly + lh * 0.34, label: "Village A (Farms)" },
        { x: lx + lw * 0.30, y: ly + lh * 0.68, label: "Village B (Pasture)" },
        { x: lx + lw * 0.62, y: ly + lh * 0.62, label: "Village C (Canal)" },
        { x: lx + lw * 0.58, y: ly + lh * 0.26, label: "Village D (Forest)" },
      ];

      // Daily civic dependency links (red dashed when sliced by arbitrary box, emerald when unified)
      villages.forEach((v, idx) => {
        const sliced = morph < 0.5 && (idx === 2 || idx === 3);
        ctx.save();
        ctx.strokeStyle = sliced ? PALETTE.coral : PALETTE.emerald;
        ctx.lineWidth = sliced ? 2.2 : 2;
        if (sliced) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(v.x, v.y);
        ctx.lineTo(hub.x, hub.y);
        ctx.stroke();
        ctx.restore();
        drawGlowCircle(ctx, v.x, v.y, 6, sliced ? PALETTE.coral : PALETTE.cyan, 1);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(v.label, v.x - 36, v.y - 12);
      });
      drawGlowCircle(ctx, hub.x, hub.y, 10, PALETTE.gold, 1);
      drawPill(ctx, hub.label, hub.x, hub.y + 24, PALETTE.gold, "center");

      if (morph < 0.55) {
        // Arbitrary straight commission line slicing right through the living hub & river!
        ctx.save();
        ctx.globalAlpha = 1 - morph * 1.6;
        ctx.strokeStyle = PALETTE.coral;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.moveTo(cx + 12, ly + 18);
        ctx.lineTo(cx + 12, ly + lh - 18);
        ctx.stroke();
        ctx.restore();
        drawPill(ctx, "ARBITRARY BORDER CUTS MARKET & STREAM -> RED TAPE & FINGER-POINTING", cx, ly + 26, PALETTE.coral, "center");
      } else {
        // Organic coherent constituency polygon wrapping whole living catchment
        const poly = [
          [lx + lw * 0.14, ly + lh * 0.26],
          [lx + lw * 0.66, ly + lh * 0.14],
          [lx + lw * 0.78, ly + lh * 0.54],
          [lx + lw * 0.68, ly + lh * 0.80],
          [lx + lw * 0.20, ly + lh * 0.82],
        ];
        drawPolygon(ctx, poly, "rgba(92, 214, 141, 0.10)", PALETTE.emerald, 2.4, clamp01((morph - 0.5) * 2.2));
        drawPill(ctx, "IDEAL CONSTITUENCY: MINIMIZES CIVIC LINK COST (COASE + HIDALGO)", cx, ly + 26, PALETTE.emerald, "center");
      }

      // Cost gauge at bottom
      const costPct = lerp(84, 12, morph);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`Civic Link Cost (Everyday Red Tape): ${Math.round(costPct)}%`, lx + 16, ly + lh - 16);
      drawRoundRect(ctx, lx + 305, ly + lh - 26, Math.max(80, lw - 325), 12, 6);
      ctx.fillStyle = PALETTE.slate;
      ctx.fill();
      drawRoundRect(ctx, lx + 305, ly + lh - 26, Math.max(8, (lw - 325) * (costPct / 100)), 12, 6);
      ctx.fillStyle = morph > 0.5 ? PALETTE.emerald : PALETTE.coral;
      ctx.fill();
      return;
    }

    if (actIndex === 2) {
      // Act III: Carrying Capacity (2.5-3M / MP ~8x global median vs Nested 2L AC -> 10L PC)
      const lx = 26;
      const ly = 56;
      const lw = w - 52;

      const bars = [
        { label: "Global Democratic Median (~3L / MP)", val: 0.32, col: PALETTE.cyan },
        { label: "Rule-Bound Parliament (~10L / MP · 1,430 seats in 2026)", val: 1.0, col: PALETTE.emerald },
        { label: "Today's Frozen Lok Sabha (25L–30L / MP · ~8x median!)", val: 2.75, col: PALETTE.coral },
      ];
      bars.forEach((b, i) => {
        const p = laggedStart(t, i, 3, 0.18);
        const y = ly + i * 58;
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(b.label, lx, y + 14);
        drawRoundRect(ctx, lx, y + 22, lw, 18, 8);
        ctx.fillStyle = PALETTE.slate;
        ctx.fill();
        drawRoundRect(ctx, lx, y + 22, Math.max(12, lw * (b.val / 3.0) * p), 18, 8);
        ctx.fillStyle = b.col;
        ctx.fill();
      });

      // Nested scale architecture cards below
      const ny = ly + 190;
      const cw = (lw - 24) / 3;
      const tiers = [
        ["TIER 1 · GRAM PANCHAYAT / WARD", "468,462 Panchayats intact", "Everyday streets & community", PALETTE.cyan],
        ["TIER 2 · ASSEMBLY (~2 LAKH)", "Local water, schools, clinics, roads", "Strict ±10% population parity", PALETTE.gold],
        ["TIER 3 · PARLIAMENT (~10 LAKH)", "5 whole ACs nested cleanly inside", "1,430 Lok Sabha seats (2026)", PALETTE.emerald],
      ];
      tiers.forEach(([hdr, l1, l2, col], i) => {
        const x = lx + i * (cw + 12);
        const p = laggedStart(t, i + 1, 4, 0.18);
        drawRoundRect(ctx, x, ny, cw, h - ny - 26, 10);
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fill();
        ctx.strokeStyle = p > 0.25 ? col : PALETTE.slate;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(hdr, x + 10, ny + 26);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(l1, x + 10, ny + 56);
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(l2, x + 10, ny + 80);
        if (i < 2) {
          drawArrow(ctx, x + cw + 1, ny + 58, x + cw + 11, ny + 58, PALETTE.gold, p, 2);
        }
      });
      return;
    }

    if (actIndex === 3) {
      // Act IV: Constitutional Data Firewall & 13-Language Public Hearings
      const wallX = w * 0.50;
      const outX = w * 0.78;
      ctx.save();
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(wallX, 58);
      ctx.lineTo(wallX, h - 30);
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, "CONSTITUTIONAL DATA FIREWALL", wallX, 46, PALETTE.coral, "center");

      const packets = [
        { y: 112, label: "HI: New Kosi Road Bridge", ok: true, sub: "Physical fact -> +1 Edge" },
        { y: 186, label: "TA: Shared Govt Hospital", ok: true, sub: "Service hub -> Bound" },
        { y: 260, label: "Votes / Party / Religion / Caste", ok: false, sub: "HTTP 422 BLOCKED (100%)" },
        { y: 334, label: "5,000x Coordinated Bot Flood", ok: "dedupe", sub: "Merged Idempotently -> 1x" },
      ];

      packets.forEach((pkt, idx) => {
        const p = laggedStart(t, idx, packets.length, 0.25);
        const startX = 28;
        const stopX = pkt.ok === false ? wallX - 24 : outX - 66;
        const curX = lerp(startX, stopX, smooth(p));
        const col = pkt.ok === false ? PALETTE.coral : pkt.ok === "dedupe" ? PALETTE.gold : PALETTE.emerald;

        drawArrow(ctx, startX + 8, pkt.y, curX, pkt.y, col, clamp01(p * 1.1), 2.2);
        drawRoundRect(ctx, startX, pkt.y - 24, Math.min(210, wallX - 52), 46, 8);
        ctx.fillStyle = "rgba(12, 19, 36, 0.92)";
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(pkt.label, startX + 10, pkt.y - 5);
        ctx.fillStyle = col;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(pkt.sub, startX + 10, pkt.y + 12);

        if (pkt.ok === false && p > 0.65) {
          const bounce = (p - 0.65) / 0.35;
          drawGlowCircle(ctx, wallX - 6, pkt.y, 6 + bounce * 9, PALETTE.coral, 1 - bounce * 0.7);
          drawPill(ctx, "BLOCKED", wallX + 14, pkt.y, PALETTE.coral);
        } else if (pkt.ok !== false && p > 0.75) {
          drawGlowCircle(ctx, outX - 62, pkt.y, 5, col, 1);
          drawPill(ctx, pkt.ok === "dedupe" ? "1x SHA-256" : "VERIFIED", outX - 48, pkt.y, col);
        }
      });

      const v = state.activeCivic;
      const bCol = v.verdict === "BLOCK" ? PALETTE.coral : v.verdict === "DEDUPE" ? PALETTE.gold : PALETTE.emerald;
      drawRoundRect(ctx, 26, h - 54, w - 52, 38, 8);
      ctx.fillStyle = "rgba(10, 16, 30, 0.92)";
      ctx.fill();
      ctx.strokeStyle = bCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = bCol;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`SANDBOX TEST [${v.channel}] · ${v.hash}`, 38, h - 31);
      return;
    }

    if (actIndex === 4) {
      // Act V: 4-Gate Physical Isolation Proof (ESRE) on real Himachal districts
      const selected = hp.esre_audit.find((r) => r.id === state.selectedEsreId) || hp.esre_audit[0];
      hp.districts.forEach((d) => {
        const pts = mapRing(d.rings[0], mapRect);
        const isSel = d.code === selected.id;
        let fill = "rgba(88, 196, 221, 0.08)";
        let stroke = "rgba(148, 163, 184, 0.45)";
        if (d.is_esre) {
          fill = `rgba(244, 196, 48, ${0.22 + 0.12 * Math.sin(elapsed * 3)})`;
          stroke = PALETTE.gold;
        } else if (state.pocketDistrictAttack && d.name === "Bilaspur") {
          fill = PALETTE.coralFill;
          stroke = PALETTE.coral;
        } else if (isSel) {
          fill = PALETTE.cyanFill;
          stroke = PALETTE.cyan;
        }
        drawPolygon(ctx, pts, fill, stroke, isSel || d.is_esre ? 2.2 : 1.1, 1);
      });

      const lahaul = hp.districts.find((d) => d.is_esre);
      if (lahaul) {
        const [lx, ly] = project(lahaul.centroid[0], lahaul.centroid[1], mapRect);
        drawPill(ctx, "LAHAUL & SPITI · AUTO-CERTIFIED", lx, ly, PALETTE.gold, "center");
      }

      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(selected.name, infoX, 64);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(`Pop: ${selected.pop.toLocaleString()} · Density: ${selected.density}/km²`, infoX, 82);

      const gates = [
        { name: "1. Sparsity <=25/km² & >=60% frontier", val: `${selected.density}/km² · ${selected.frontier_pct}%`, pass: selected.gates[0] },
        { name: "2. Worst-Season Travel >=180 min", val: `${selected.travel_min} min (${selected.corridors} corr.)`, pass: selected.gates[1] },
        { name: "3. Natural Barrier >=70% perimeter", val: `${selected.barrier_pct}% barrier`, pass: selected.gates[2] },
        { name: "4. External Domination >=65% risk", val: `${selected.domination_pct}% external`, pass: selected.gates[3] },
      ];
      gates.forEach((g, idx) => {
        const p = laggedStart(t, idx, 4, 0.25);
        const gy = 102 + idx * 60;
        const col = g.pass ? PALETTE.emerald : PALETTE.coral;
        drawRoundRect(ctx, infoX, gy, infoW, 50, 8);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = p > 0.3 ? col : PALETTE.slate;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(g.name, infoX + 10, gy + 19);
        ctx.fillStyle = col;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(`${g.pass ? "PASS" : "FAIL"} · ${g.val}`, infoX + 10, gy + 37);
      });

      drawPill(
        ctx,
        selected.certified ? "CERTIFIED: 1 OF 8 FRONTIER SEATS" : "STANDARD ±10% PARITY RULE",
        infoX,
        366,
        selected.certified ? PALETTE.gold : PALETTE.cyan
      );
      if (state.pocketDistrictAttack) {
        drawPill(ctx, "POCKET-DISTRICT ATTACK: BLOCKED", infoX, 396, PALETTE.coral);
      }
      return;
    }

    if (actIndex === 5) {
      // Act VI: Real Himachal 36 Assembly Constituencies + Hub-Hinterland attraction
      hp.assembly.forEach((ac, idx) => {
        const p = laggedStart(t, idx, hp.assembly.length, 0.08);
        const pts = mapRing(ac.rings[0], mapRect);
        const color = ac.is_esre ? PALETTE.gold : PC_COLORS[idx % PC_COLORS.length];
        drawPolygon(ctx, pts, `${color}26`, color, 1.25, p);
        if (state.showMarketHubs && p > 0.5) {
          const [cx, cy] = project(ac.centroid[0], ac.centroid[1], mapRect);
          drawGlowCircle(ctx, cx, cy, 2.4, PALETTE.gold, p);
        }
      });

      ctx.fillStyle = PALETTE.cyan;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText("100% OPEN PUBLIC GEOGRAPHY", infoX, 66);
      const stats = [
        ["Gram Panchayats Intact", "468,462 LGD links nationwide"],
        ["Natural Barriers", "CWC rivers, canals, 15m DEM"],
        ["Everyday Service Hubs", "224,429 mandis/hospitals/schools"],
        ["Himachal ACs Solved", `36 seats (±${hp.max_ac_dev_pct}% <= 10%)`],
        ["Market-Town Cohesion", state.showMarketHubs ? "ACTIVE (No Market Donuts)" : "OFF (comparison)"],
      ];
      stats.forEach(([k, v], i) => {
        const y = 94 + i * 56;
        drawRoundRect(ctx, infoX, y, infoW, 46, 8);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = PALETTE.gridStrong;
        ctx.stroke();
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(k, infoX + 10, y + 17);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(v, infoX + 10, y + 34);
      });
      return;
    }

    if (actIndex === 6) {
      // Act VII: 5-into-1 Parliamentary Nesting + Post-Freeze Cryptographic Reservations
      const frozen = t > 0.42;
      hp.assembly.forEach((ac, idx) => {
        const pts = mapRing(ac.rings[0], mapRect);
        let fill = "rgba(148,163,184,0.06)";
        let stroke = "rgba(148,163,184,0.32)";
        if (frozen) {
          const rev = laggedStart((t - 0.42) / 0.58, idx, hp.assembly.length, 0.04);
          if (rev > 0.25) {
            if (ac.category === "SC") {
              fill = PALETTE.violetFill;
              stroke = PALETTE.violet;
            } else if (ac.category === "ST") {
              fill = PALETTE.goldFill;
              stroke = PALETTE.gold;
            } else if (ac.women) {
              fill = PALETTE.emeraldFill;
              stroke = PALETTE.emerald;
            }
          }
        }
        drawPolygon(ctx, pts, fill, stroke, 1.0, 1);
      });

      hp.parliament.forEach((pc, idx) => {
        const p = laggedStart(clamp01(t * 2.1), idx, hp.parliament.length, 0.18);
        const pts = mapRing(pc.rings[0], mapRect);
        const col = PC_COLORS[idx % PC_COLORS.length];
        drawPolygon(ctx, pts, "transparent", col, 2.4, p);
      });

      drawRoundRect(ctx, infoX, 58, infoW, 74, 10);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = frozen ? PALETTE.gold : PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = frozen ? PALETTE.gold : PALETTE.cyan;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(frozen ? "SEAL LOCKED: SHA-256 FROZEN" : "NESTING 5 WHOLE ACs PER PC...", infoX + 12, 82);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(`digest: ${hp.frozen_sha256}...`, infoX + 12, 104);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText("SC/ST counts unlock ONLY after seal", infoX + 12, 121);

      const res = hp.reservations;
      const legend = [
        [PALETTE.cyan, `Himachal Nesting: 36 ACs -> 7 PCs (±${hp.max_pc_dev_pct}%)`],
        [PALETTE.violet, `SC Reserved ACs: ${res.ac_sc} · PCs: ${res.pc_sc}`],
        [PALETTE.gold, `ST Reserved ACs: ${res.ac_st} · Women 1/3 ACs: ${res.ac_women}`],
        [PALETTE.emerald, `Adjacent SC PC Pairs Nationwide: 0 / 36`],
      ];
      legend.forEach(([col, text], i) => {
        const y = 156 + i * 54;
        drawRoundRect(ctx, infoX, y, infoW, 44, 8);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = frozen ? col : PALETTE.slate;
        ctx.stroke();
        drawGlowCircle(ctx, infoX + 16, y + 22, 5, col, frozen ? 1 : 0.35);
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(text, infoX + 28, y + 26);
      });
      return;
    }

    // Act VIII: All 36 States & UTs + Neutral ReCom Ensemble Audit
    const plotX = 30;
    const plotY = 66;
    const plotW = w * 0.52;
    const plotH = h - 118;
    drawRoundRect(ctx, plotX, plotY, plotW, plotH, 10);
    ctx.fillStyle = "rgba(10, 16, 30, 0.88)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.stroke();

    const baseLine = plotY + plotH - 36;
    ctx.save();
    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const z = lerp(-3.5, 4.5, u);
      const yVal = Math.exp(-0.5 * z * z);
      const px = plotX + 18 + u * (plotW - 36);
      const py = baseLine - yVal * (plotH - 94) * smooth(t);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();

    const obsU = (3.1 - -3.5) / (4.5 - -3.5);
    const obsX = plotX + 18 + obsU * (plotW - 36);
    drawArrow(ctx, obsX, plotY + 34, obsX, baseLine - 4, PALETTE.emerald, smooth(t), 2.5);
    drawPill(ctx, "COHESION (+1.45σ TO +3.71σ)", obsX, plotY + 24, PALETTE.emerald, "center");
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText("Neutral ReCom Ensemble Audit (Zero Packing)", plotX + 14, baseLine + 20);

    const lx = plotX + plotW + 18;
    const lw = Math.max(170, w - lx - 22);
    drawRoundRect(ctx, lx, plotY, lw, plotH, 10);
    ctx.fillStyle = "rgba(12, 20, 38, 0.94)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText("ALL-INDIA OPEN BENCHMARK", lx + 12, plotY + 28);
    const items = [
      "✓ 36 / 36 States & Union Territories",
      "✓ 673,820 villages, towns & wards",
      "✓ 1.21B (2011) -> 1.43B (2026 scale)",
      "✓ 1,430 Lok Sabha seats (~10L each)",
      "✓ 8 auto-identified frontier seats",
      "✓ 73.4%–100% district overlap kept",
      "✓ Live browser rule editor & SHP export",
      "✓ Open starting point for public debate",
    ];
    items.forEach((line, i) => {
      const p = laggedStart(t, i, items.length, 0.14);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = i >= 6 ? PALETTE.cyan : PALETTE.emerald;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(line, lx + 12, plotY + 56 + i * 28);
      ctx.restore();
    });
  }

  function buildSandbox(container, api) {
    // 1. 36-State verified explorer
    const stateGroup = document.createElement("div");
    stateGroup.className = "sandbox-group";
    stateGroup.innerHTML = `
      <div class="sandbox-label"><span>36-State Verified Explorer</span><span>100% India</span></div>
      <select class="sandbox-select" id="delim-state-select" aria-label="Select Indian State or Union Territory"></select>
      <div class="kv-grid" id="delim-state-kv" style="margin-top:10px"></div>
    `;
    const sel = stateGroup.querySelector("#delim-state-select");
    const kv = stateGroup.querySelector("#delim-state-kv");
    delim.states.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.slug;
      opt.textContent = `${s.name} (${s.approx_pc_2026} PC in 2026 · ${s.proposed_pc_2011} PC 2011)`;
      if (s.slug === state.selectedStateSlug) opt.selected = true;
      sel.appendChild(opt);
    });
    const renderStateKv = () => {
      const s = delim.states.find((x) => x.slug === sel.value) || delim.states[0];
      state.selectedStateSlug = s.slug;
      kv.innerHTML = `
        <div class="kv-box"><span class="kv-k">2026 / 2011 Pop.</span><span class="kv-v">${(s.pop_2026 / 1e6).toFixed(1)}M / ${(s.pop_2011 / 1e6).toFixed(1)}M</span></div>
        <div class="kv-box"><span class="kv-k">2026 Est. AC / PC</span><span class="kv-v">${s.approx_ac_2026} / ${s.approx_pc_2026}</span></div>
        <div class="kv-box"><span class="kv-k">Max AC / PC Dev</span><span class="kv-v">±${s.max_ac_dev_pct}% / ±${s.max_pc_dev_pct}%</span></div>
        <div class="kv-box"><span class="kv-k">District IoU / ESRE</span><span class="kv-v">${s.mean_district_iou}% · ${s.esre_seats} ESRE</span></div>
      `;
    };
    sel.addEventListener("change", renderStateKv);
    renderStateKv();
    container.appendChild(stateGroup);

    // 2. Multilingual Civic Firewall Tester
    const fwGroup = document.createElement("div");
    fwGroup.className = "sandbox-group";
    fwGroup.innerHTML = `
      <div class="sandbox-label"><span>Live 13-Language Civic Firewall</span><span>Act IV</span></div>
      <div class="pill-row" id="delim-fw-presets" style="margin-bottom:8px"></div>
      <textarea class="sandbox-textarea" id="delim-fw-input" aria-label="Civic submission text"></textarea>
      <div class="status-banner pass" id="delim-fw-result" style="margin-top:8px"></div>
    `;
    const presetsEl = fwGroup.querySelector("#delim-fw-presets");
    const inputEl = fwGroup.querySelector("#delim-fw-input");
    const resultEl = fwGroup.querySelector("#delim-fw-result");

    const updateFirewall = (obj) => {
      state.activeCivic = obj;
      resultEl.className = `status-banner ${obj.verdict === "BLOCK" ? "block" : obj.verdict === "DEDUPE" ? "warn" : "pass"}`;
      resultEl.innerHTML = `<strong>${obj.channel}</strong><br>${obj.reason}`;
      api.redraw();
    };

    CIVIC_PRESETS.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `toggle-pill${idx === 0 ? " active" : ""}${p.verdict === "BLOCK" ? " danger" : ""}`;
      btn.textContent = p.label;
      btn.addEventListener("click", () => {
        presetsEl.querySelectorAll(".toggle-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        inputEl.value = p.text;
        updateFirewall(p);
        api.goToAct(3, 0.85);
      });
      presetsEl.appendChild(btn);
    });
    inputEl.value = state.customCivicText;
    inputEl.addEventListener("input", () => {
      const res = classifyCivicText(inputEl.value);
      updateFirewall({ ...res, text: inputEl.value });
      api.goToAct(3, 0.85);
    });
    updateFirewall(CIVIC_PRESETS[0]);
    container.appendChild(fwGroup);

    // 3. ESRE & Safeguard Toggles
    const esreGroup = document.createElement("div");
    esreGroup.className = "sandbox-group";
    esreGroup.innerHTML = `
      <div class="sandbox-label"><span>Himachal 4-Gate ESRE Inspector</span><span>Act V</span></div>
      <div class="pill-row" id="delim-esre-pills" style="margin-bottom:8px"></div>
      <div class="pill-row">
        <button type="button" class="toggle-pill active" id="delim-hub-btn">Market Hubs: ON</button>
        <button type="button" class="toggle-pill danger" id="delim-pocket-btn">Test Pocket-District Attack</button>
      </div>
    `;
    const esrePills = esreGroup.querySelector("#delim-esre-pills");
    hp.esre_audit.slice(0, 5).forEach((row) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `toggle-pill${row.id === state.selectedEsreId ? " active" : ""}`;
      btn.textContent = `${row.name}${row.certified ? " ★" : ""}`;
      btn.addEventListener("click", () => {
        esrePills.querySelectorAll(".toggle-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.selectedEsreId = row.id;
        api.goToAct(4, 0.9);
      });
      esrePills.appendChild(btn);
    });

    const hubBtn = esreGroup.querySelector("#delim-hub-btn");
    hubBtn.addEventListener("click", () => {
      state.showMarketHubs = !state.showMarketHubs;
      hubBtn.classList.toggle("active", state.showMarketHubs);
      hubBtn.textContent = `Market Hubs: ${state.showMarketHubs ? "ON" : "OFF"}`;
      api.goToAct(5, 0.9);
    });
    const pocketBtn = esreGroup.querySelector("#delim-pocket-btn");
    pocketBtn.addEventListener("click", () => {
      state.pocketDistrictAttack = !state.pocketDistrictAttack;
      pocketBtn.classList.toggle("active", state.pocketDistrictAttack);
      api.goToAct(4, 0.9);
    });
    container.appendChild(esreGroup);
  }

  return {
    id: "delimitation",
    title: "India Open Delimitation — From Open Public Rules to Verifiable Maps",
    subtitle: "Starting from what makes an ideal governing body: open cryptographic trust, civic link costs, 36 states, and a 13-language firewall.",
    links: [
      { label: "Live 36-State Portal ↗", url: "https://india-open-delimitation.vercel.app" },
      { label: "GitHub (AGPL-3.0) ↗", url: "https://github.com/amitportal/india-open-delimitation" },
      { label: "SocArXiv Paper ↗", url: "https://osf.io/preprints/socarxiv/utwg3_v1" },
      { label: "Dataverse DOI ↗", url: "https://doi.org/10.7910/DVN/2ONWIA" },
    ],
    acts,
    render,
    buildSandbox,
  };
}
