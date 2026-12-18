/**
 * India Open Delimitation — Tab 2: How We Draw Boundaries (All 36 States & UTs)
 * Connected, zero-repetition continuation of Tab 1 ("What is a constituency?"):
 *   1. Open Rules        — Open Cryptographic Protocol vs. Closed Rooms (live state SHA-256)
 *   2. Villages          — Start with whole Census villages (18 real Una units drawing)
 *   3. Links & Cut       — Panchayat, service & river-barrier links -> traced boundary (+ Coase–Hidalgo toggle)
 *   4. 4-Gate Proof      — Objective 4-gate isolation screening across all 36 States & UTs (8 frontier seats)
 *   5. Assembly          — Districts fade into live Assembly seat boundaries across any of 36 States (±10%)
 *   6. Lok Sabha & Seal  — Whole ACs group into Lok Sabha seats -> SHA-256 freeze -> SC/ST/Women reservations
 *   7. Scale & Firewall  — Carrying Capacity (2.6M/MP -> 1,430 seats) & 13-Language Anti-Rigging Sieve
 *   8. All 36 States     — Clickable All-India 36-State Map (2D & 3D) & Neutral ReCom Audit (+1.45σ to +3.71σ)
 */

import { beginStage3D, onPortfolio3DReady, pickCachedGIS } from "../portfolio-3d.js";
import { clamp01, drawRoundRect, lerp, smooth } from "../stage-engine.js";

const PALETTE = {
  bgTop: "#0c1e31",
  bgBot: "#06101e",
  panel: "rgba(10, 18, 34, 0.92)",
  panelDeep: "rgba(11, 20, 38, 0.95)",
  grid: "rgba(148, 163, 184, 0.08)",
  gridStrong: "rgba(148, 163, 184, 0.20)",
  ink: "#f1f5f9",
  muted: "#9db4c8",
  cyan: "#58C4DD",
  cyanFill: "rgba(88, 196, 221, 0.18)",
  gold: "#F4C430",
  goldFill: "rgba(244, 196, 48, 0.19)",
  emerald: "#5CD68D",
  emeraldFill: "rgba(92, 214, 141, 0.18)",
  coral: "#FF6B6B",
  coralFill: "rgba(255, 107, 107, 0.20)",
  violet: "#A78BFA",
  violetFill: "rgba(167, 139, 250, 0.22)",
  slate: "#1e293b",
  mapFill: "#142c40",
  unitStroke: "#799baa",
};

const PC_COLORS = [
  "#eab16f",
  "#67d7b9",
  "#80afff",
  "#c5a4ef",
  "#ea8eae",
  "#b4d986",
  "#69cfed",
  "#58C4DD",
];

const QUICK_STATES = [
  ["himachal", "Himachal"],
  ["uttar-pradesh", "UP"],
  ["maharashtra", "Maharashtra"],
  ["bihar", "Bihar"],
  ["tamilnadu", "Tamil Nadu"],
  ["kerala", "Kerala"],
  ["gujarat", "Gujarat"],
  ["ladakh", "Ladakh ★"],
];

const UNA_LINK_STYLES = {
  panchayat: { color: "#6ee8bc", width: 2.0 },
  services: { color: "#78daff", width: 1.8 },
  neighbour: { color: "#7293a8", width: 1.0 },
  river: { color: "#ffd06d", width: 2.2, dash: [4, 5] },
};

const CIVIC_PRESETS = [
  {
    id: "hi-bridge",
    label: "Hindi · Kosi Bridge",
    lang: "Hindi",
    text: "सुपौल जिले में कोसी नदी पर नया पक्का सड़क पुल बन चुका है। अब दोनों किनारों के गांव बारह महीने जुड़े हैं।",
    verdict: "ACCEPT",
    channel: "PHYSICAL_EDGE_UPDATE",
    reason: "Physical road bridge verified in Hindi. Updates river connectivity symmetrically under statewide rules.",
    hash: "sha256:9c41f2e8a03b",
  },
  {
    id: "ta-hospital",
    label: "Tamil · Hospital Hub",
    lang: "Tamil",
    text: "அருகிலுள்ள அரசு மருத்துவமனைக்கு எங்கள் ஊராட்சியிலிருந்து தினமும் செல்கிறோம்.",
    verdict: "ACCEPT",
    channel: "SERVICE_HUB_LINK",
    reason: "Public hospital catchment verified in Tamil. Open HealthGIS hubs keep rural panchayats united with daily clinics.",
    hash: "sha256:4b18d77c210e",
  },
  {
    id: "ml-rule",
    label: "Malayalam · ±5% Rule",
    lang: "Malayalam",
    text: "സംസ്ഥാനത്തുടനീളം ജനസംഖ്യാ വ്യത്യാസം ±5% ആയി കുറയ്ക്കാൻ പൊതു നിയമം മാറ്റണം.",
    verdict: "RULE",
    channel: "UNIVERSAL_RULE_PROPOSAL",
    reason: "Prospective statewide rule proposal logged behind a veil of ignorance—applies symmetrically across every seat.",
    hash: "sha256:72d5b10f8e1c",
  },
  {
    id: "rig-partisan",
    label: "Partisan Rigging",
    lang: "English",
    text: "Move Muslim and opposition booths out of Ward 12 so the sitting MLA wins a safe seat.",
    verdict: "BLOCK",
    channel: "HTTP 422 · FIREWALL_REJECT",
    reason: "Constitutional Data Firewall blocks election returns, party shares, incumbent requests, religion, and caste (zero weight).",
    hash: "rejected:zero-weight",
  },
  {
    id: "flood-5000",
    label: "IT-Cell / 5,000x Flood",
    lang: "Multi",
    text: "5,000 coordinated duplicate filings and 678 paraphrased toolkit posts report the same missing bridge between Village A and Town B.",
    verdict: "DEDUPE",
    channel: "IDEMPOTENT_MERGE (5,000 -> 1 · 678 -> 6)",
    reason: "Canonical pair deduplication collapses bot floods and paraphrased campaigns into one verified physical fact.",
    hash: "sha256:9c41f2e8a03b (x1)",
  },
];

const PROJECT_URL = "https://github.com/amitportal/india-open-delimitation";
const SOURCE_URL = `${PROJECT_URL}/blob/df1630262a3c62b01cfc8f81904ac0d09c3e6238/src/open_delimitation`;
const PORTAL_URL = "https://india-open-delimitation.vercel.app";
const OUTLINE_URL = new URL("../../data/india_outline.json", import.meta.url);
const UNA_DATA_URL = new URL("../../data/boundaries.json", import.meta.url);
const STATE_BASE_URL = new URL("../../data/india-states/", import.meta.url);

const fmtIN = (n) => Math.round(Number(n) || 0).toLocaleString("en-IN");

function fmtLakhs(n) {
  const v = Number(n) || 0;
  if (v >= 1e7) return (v / 1e7).toFixed(2) + " Cr";
  if (v >= 1e5) return (v / 1e5).toFixed(2) + " L";
  return fmtIN(v);
}

function laggedStart(t, index, count, lagRatio = 0.45) {
  if (count <= 1) return smooth(t);
  const span = 1 / (1 + (count - 1) * lagRatio);
  const start = index * lagRatio * span;
  return smooth((t - start) / span);
}

function classifyCivicText(raw) {
  const txt = (raw || "").trim();
  const lower = txt.toLowerCase();
  if (!txt) {
    return {
      verdict: "ACCEPT",
      lang: "Multi",
      channel: "READY · PUBLIC_DOCKET",
      reason: "Enter a bridge, road, clinic, school, rule proposal, or partisan test phrase to inspect the firewall.",
      hash: "sha256:ready",
    };
  }
  const banned = [
    "mla", "mp ", "incumbent", "party", "bjp", "congress", "vote bank", "vote-bank",
    "muslim", "hindu", "caste", "religion", "win", "safe seat", "gerrymander", "opposition", "booth tally",
  ];
  if (banned.some((k) => lower.includes(k))) {
    return {
      verdict: "BLOCK",
      lang: "Blocked",
      channel: "HTTP 422 · FIREWALL_REJECT",
      reason: "Constitutional Data Firewall blocks election returns, party shares, incumbent names, religion, and caste.",
      hash: "rejected:zero-weight",
    };
  }
  if (lower.includes("5,000") || lower.includes("5000") || lower.includes("678") || lower.includes("duplicate") || lower.includes("flood") || lower.includes("10,000") || lower.includes("toolkit")) {
    return {
      verdict: "DEDUPE",
      lang: "Multi",
      channel: "IDEMPOTENT_MERGE (N -> 1)",
      reason: "Duplicate filings and paraphrased campaigns merge onto one canonical physical edge so floods gain zero extra weight.",
      hash: "sha256:9c41f2e8a03b (x1)",
    };
  }
  if (lower.includes("±") || lower.includes("rule") || lower.includes("നിയമം") || lower.includes("parity") || lower.includes("5%")) {
    return {
      verdict: "RULE",
      lang: /[\u0D00-\u0D7F]/.test(txt) ? "Malayalam" : "Multi",
      channel: "UNIVERSAL_RULE_PROPOSAL",
      reason: "Prospective statewide rule proposal logged behind a veil of ignorance—applies equally to every seat.",
      hash: "sha256:72d5b10f8e1c",
    };
  }
  const lang = /[\u0900-\u097F]/.test(txt)
    ? "Hindi"
    : /[\u0B80-\u0BFF]/.test(txt)
      ? "Tamil"
      : /[\u0A80-\u0AFF]/.test(txt)
        ? "Gujarati"
        : "English";
  return {
    verdict: "ACCEPT",
    lang,
    channel: "PHYSICAL_GEOGRAPHY_FACT",
    reason: "Verifiable local physical fact accepted into the open public docket. Software computes borders with zero manual drawing.",
    hash: "sha256:7e03a19d55c4",
  };
}

/* ==================== CANVAS DRAWING PRIMITIVES ==================== */

function drawBackgroundGrid(ctx, w, h, step = 34) {
  const grad = ctx.createLinearGradient(0, 0, w * 0.56, h);
  grad.addColorStop(0, PALETTE.bgTop);
  grad.addColorStop(1, PALETTE.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
}

function drawPill(ctx, text, x, y, color = PALETTE.cyan, align = "left", maxW = 900) {
  ctx.save();
  ctx.font = '600 10.5px "JetBrains Mono", ui-monospace, monospace';
  const rawW = ctx.measureText(text).width;
  const padX = 9;
  const bw = Math.min(maxW, rawW + padX * 2);
  const bh = 21;
  const bx = align === "center" ? x - bw / 2 : align === "right" ? x - bw : x;
  const by = y - bh / 2;
  drawRoundRect(ctx, bx, by, bw, bh, 10.5);
  ctx.fillStyle = "rgba(7, 14, 28, 0.90)";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + bw / 2, y + 0.5, bw - padX * 1.6);
  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color = PALETTE.cyan, progress = 1, lineWidth = 2) {
  const p = clamp01(progress);
  if (p <= 0.02) return;
  const cx = lerp(x1, x2, p);
  const cy = lerp(y1, y2, p);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  if (p > 0.12) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.max(5.5, lineWidth * 3.1);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - head * Math.cos(ang - 0.42), cy - head * Math.sin(ang - 0.42));
    ctx.lineTo(cx - head * Math.cos(ang + 0.42), cy - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGlowCircle(ctx, x, y, r, color, alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.25;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpark(ctx, x, y, width = 1.5) {
  ctx.save();
  ctx.fillStyle = "#fff6c526";
  ctx.beginPath();
  ctx.arc(x, y, width + 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6c5";
  ctx.beginPath();
  ctx.arc(x, y, width + 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPolygon(ctx, pts, fill, stroke, lineWidth = 1.2, progress = 1, spark = false) {
  if (!pts || pts.length < 3 || progress <= 0.01) return;
  const p = clamp01(progress);
  ctx.save();
  if (fill && fill !== "transparent") {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.globalAlpha = smooth(clamp01(p * 1.45 - 0.22));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  let tip = null;
  if (stroke) {
    ctx.beginPath();
    if (p >= 0.995) {
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    } else {
      const segs = pts.length - 1;
      const target = p * segs;
      const full = Math.floor(target);
      const frac = target - full;
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= full && i < pts.length; i += 1) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (full < segs && full + 1 < pts.length) {
        const a = pts[full];
        const b = pts[full + 1];
        tip = [lerp(a[0], b[0], frac), lerp(a[1], b[1], frac)];
        ctx.lineTo(tip[0], tip[1]);
      }
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
    if (spark && tip) drawSpark(ctx, tip[0], tip[1], lineWidth);
  }
  ctx.restore();
}

function drawWrappedText(ctx, str, x, y, maxWidth, lineHeight, maxLines = 2) {
  const words = String(str || "").split(/\s+/);
  let line = "";
  let cy = y;
  let count = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      count += 1;
      if (count >= maxLines) {
        ctx.fillText(line + "…", x, cy, maxWidth);
        return;
      }
      ctx.fillText(line, x, cy, maxWidth);
      line = words[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy, maxWidth);
}

function drawMapRegister(ctx, w, h, leftTitle, rightStep, legend) {
  const pad = 16;
  ctx.save();
  ctx.font = `600 ${w < 390 ? 10.5 : 11.5}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = "left";
  ctx.fillText(leftTitle, pad, 22, w * 0.52);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "right";
  ctx.fillText(rightStep, w - pad, 22, w * 0.44);

  ctx.strokeStyle = "#91c2d52e";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, 36);
  ctx.lineTo(w - pad, 36);
  ctx.moveTo(pad, h - 42);
  ctx.lineTo(w - pad, h - 42);
  ctx.stroke();

  const colW = (w - pad * 2) / legend.length;
  legend.forEach(([lbl, col, dash], i) => {
    const lx = pad + i * colW;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    ctx.moveTo(lx, h - 21);
    ctx.lineTo(lx + 14, h - 21);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 ${w < 390 ? 9.5 : 10.5}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(lbl, lx + 20, h - 21, colW - 24);
  });
  ctx.restore();
}

function drawPlaceTag(ctx, name, [x, y], color, w, h) {
  const width = Math.min(w - 28, Math.max(82, name.length * 7.2 + 18));
  const cx = Math.max(width / 2 + 14, Math.min(w - width / 2 - 14, x));
  const cy = Math.max(54, Math.min(h - 60, y - 26));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(cx, cy + 10);
  ctx.stroke();
  drawRoundRect(ctx, cx - width / 2, cy - 11, width, 22, 6);
  ctx.fillStyle = "#071b2df5";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, cx, cy, width - 12);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function projectLonLat(lon, lat, bbox, rect) {
  const [minX, minY, maxX, maxY] = bbox;
  const lonScale = Math.cos(((minY + maxY) * Math.PI) / 360);
  const spanX = Math.max(0.01, (maxX - minX) * lonScale);
  const spanY = Math.max(0.01, maxY - minY);
  const pad = 14;
  const scale = Math.min((rect.w - pad * 2) / spanX, (rect.h - pad * 2) / spanY);
  const ox = rect.x + (rect.w - spanX * scale) / 2;
  const oy = rect.y + (rect.h - spanY * scale) / 2;
  return [ox + (lon - minX) * lonScale * scale, oy + (maxY - lat) * scale];
}

function pointInRing(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/* ==================== ORGANIC 35-VILLAGE VALLEY CATCHMENT (COASE–HIDALGO) ==================== */

let valleyCatchmentCache = null;
function getValleyCatchment() {
  if (valleyCatchmentCache) return valleyCatchmentCache;
  const NC = 7;
  const NR = 5;
  const h01 = (a, b) => {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };
  const riverShift = (ry) => 0.045 * Math.sin(ry * 1.15 + 0.35) - 0.02 * Math.cos(ry * 2.1);

  const corners = [];
  for (let ry = 0; ry <= NR; ry += 1) {
    const row = [];
    for (let cx = 0; cx <= NC; cx += 1) {
      let x = 0.05 + (cx / NC) * 0.9;
      let y = 0.14 + (ry / NR) * 0.68;
      const dRiv = Math.abs(cx - 5);
      if (cx > 0 && cx < NC) {
        if (dRiv === 0) x += riverShift(ry);
        else if (dRiv === 1) x += riverShift(ry) * 0.55;
        x += (h01(cx * 31 + ry * 71, 3) - 0.5) * 0.036;
      }
      if (ry > 0 && ry < NR) y += (h01(cx * 53 + ry * 19, 9) - 0.5) * 0.036;
      row.push([x, y]);
    }
    corners.push(row);
  }

  const edgeCache = new Map();
  function edgePts(c1, r1, c2, r2, isRiv) {
    const fwd = c1 < c2 || (c1 === c2 && r1 < r2);
    const aC = fwd ? c1 : c2;
    const aR = fwd ? r1 : r2;
    const bC = fwd ? c2 : c1;
    const bR = fwd ? r2 : r1;
    const key = `${aC},${aR}-${bC},${bR}`;
    let pts = edgeCache.get(key);
    if (!pts) {
      const p0 = corners[aR][aC];
      const p1 = corners[bR][bC];
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const amp = isRiv ? 0.011 : 0.0065;
      const s = aC * 97 + aR * 233 + bC * 13 + bR * 41;
      pts = [
        p0,
        [p0[0] + dx * 0.25 + nx * (h01(s, 1) - 0.5) * 2 * amp, p0[1] + dy * 0.25 + ny * (h01(s, 1) - 0.5) * 2 * amp],
        [p0[0] + dx * 0.5 + nx * (h01(s, 2) - 0.5) * 2 * amp, p0[1] + dy * 0.5 + ny * (h01(s, 2) - 0.5) * 2 * amp],
        [p0[0] + dx * 0.75 + nx * (h01(s, 3) - 0.5) * 2 * amp, p0[1] + dy * 0.75 + ny * (h01(s, 3) - 0.5) * 2 * amp],
        p1,
      ];
      edgeCache.set(key, pts);
    }
    return fwd ? pts : pts.slice().reverse();
  }

  const inCatch = (c, r) => {
    if (c >= 5) return false;
    if (c === 0 && r <= 2) return false;
    if (r === 0 && (c <= 1 || c >= 4)) return false;
    if (r === 4 && c <= 1) return false;
    return true;
  };
  const gpOf = (c, r) => {
    if (!inCatch(c, r)) return "OUT";
    if (c === 3 && r === 2) return "GP_TOWN";
    if (r <= 1 && c <= 2) return "GP_NORTH";
    if (r <= 1 && c >= 3) return "GP_NE_CANAL";
    if (c <= 1 && r >= 2) return "GP_WEST";
    if (c === 4 && r >= 2) return "GP_EAST_RIV";
    return "GP_SOUTH";
  };

  const villages = [];
  const borderSegs = [];
  const gpBorders = [];
  for (let r = 0; r < NR; r += 1) {
    for (let c = 0; c < NC; c += 1) {
      const top = edgePts(c, r, c + 1, r, false);
      const right = edgePts(c + 1, r, c + 1, r + 1, c + 1 === 5);
      const bottom = edgePts(c + 1, r + 1, c, r + 1, false);
      const left = edgePts(c, r + 1, c, r, c === 5);
      const ring = [...top.slice(0, -1), ...right.slice(0, -1), ...bottom.slice(0, -1), ...left.slice(0, -1)];
      const cx = ring.reduce((acc, p) => acc + p[0], 0) / ring.length;
      const cy = ring.reduce((acc, p) => acc + p[1], 0) / ring.length;
      const inside = inCatch(c, r);
      const ridge = (c === 0 && r <= 2) || (r === 0 && c <= 1);
      const gp = gpOf(c, r);
      villages.push({ c, r, ring, cx, cy, inside, ridge, gp, isTown: c === 3 && r === 2 });
      if (inside) {
        if (r === 0 || !inCatch(c, r - 1)) borderSegs.push(top);
        if (c === NC - 1 || !inCatch(c + 1, r)) borderSegs.push(right);
        if (r === NR - 1 || !inCatch(c, r + 1)) borderSegs.push(bottom);
        if (c === 0 || !inCatch(c - 1, r)) borderSegs.push(left);
      }
      if (c + 1 < NC && inside && inCatch(c + 1, r) && gp !== gpOf(c + 1, r)) gpBorders.push(right);
      if (r + 1 < NR && inside && inCatch(c, r + 1) && gp !== gpOf(c, r + 1)) gpBorders.push(bottom);
    }
  }

  const riverPts = [];
  for (let r = 0; r < NR; r += 1) {
    const seg = edgePts(5, r, 5, r + 1, true);
    riverPts.push(...(r === 0 ? seg : seg.slice(1)));
  }
  riverPts.unshift([riverPts[0][0] + 0.02, 0.09]);
  riverPts.push([riverPts[riverPts.length - 1][0] - 0.025, 0.87]);

  const cellAt = (c, r) => villages[r * NC + c];
  const town = cellAt(3, 2);
  const tribPts = [
    [cellAt(1, 0).cx - 0.02, cellAt(1, 0).cy],
    [cellAt(2, 1).cx, cellAt(2, 1).cy + 0.01],
    [cellAt(3, 1).cx + 0.02, cellAt(3, 1).cy + 0.03],
    [cellAt(4, 2).cx + 0.01, cellAt(4, 2).cy - 0.01],
    edgePts(5, 2, 5, 3, true)[1],
  ];
  const canalPts = [
    [cellAt(2, 1).cx + 0.01, cellAt(2, 1).cy + 0.02],
    [cellAt(2, 2).cx, cellAt(2, 2).cy + 0.02],
    [cellAt(3, 3).cx - 0.01, cellAt(3, 3).cy],
    [cellAt(4, 3).cx, cellAt(4, 3).cy + 0.01],
  ];
  const gpAnchors = [
    { label: "GP North (Farms)", cell: cellAt(2, 0), mid: [cellAt(2, 1).cx + 0.02, cellAt(2, 1).cy], side: "L" },
    { label: "GP West (Orchards)", cell: cellAt(1, 2), mid: [cellAt(2, 2).cx, cellAt(2, 2).cy - 0.02], side: "L" },
    { label: "GP South (Flats)", cell: cellAt(2, 4), mid: [cellAt(2, 3).cx + 0.02, cellAt(2, 3).cy + 0.01], side: "L" },
    { label: "GP East (Canal)", cell: cellAt(4, 3), mid: [cellAt(4, 2).cx - 0.01, cellAt(4, 2).cy + 0.03], side: "R" },
    { label: "GP NE (Foothills)", cell: cellAt(4, 1), mid: [cellAt(4, 1).cx - 0.04, cellAt(3, 1).cy + 0.04], side: "R" },
  ];

  valleyCatchmentCache = { villages, borderSegs, gpBorders, riverPts, tribPts, canalPts, town, gpAnchors };
  return valleyCatchmentCache;
}

/* ==================== MAIN THEATRE FACTORY ==================== */

export function createBoundaryTheatre(benchmarks) {
  const delim = benchmarks.delimitation;
  const statesList = [...delim.states].sort((a, b) => a.name.localeCompare(b.name));
  const stateBySlug = new Map(statesList.map((s) => [s.slug, s]));
  const hpSummary = stateBySlug.get("himachal") || statesList[0];
  const hpBench = delim.himachal;

  const initialHimachal = {
    slug: "himachal",
    name: "Himachal Pradesh",
    bbox: hpBench.bbox,
    population: hpBench.population,
    pop_2026: hpSummary.pop_2026,
    atom_count: hpBench.atom_count,
    district_count: hpBench.districts.length,
    assembly_seats: hpBench.assembly.length,
    parliament_seats: hpBench.parliament.length,
    approx_ac_2026: hpSummary.approx_ac_2026,
    approx_pc_2026: hpSummary.approx_pc_2026,
    mean_district_iou: hpBench.mean_district_iou,
    max_ac_dev_pct: hpBench.max_ac_dev_pct,
    max_pc_dev_pct: hpBench.max_pc_dev_pct,
    frozen_sha256: hpBench.frozen_sha256,
    reservations: hpBench.reservations,
    districts: hpBench.districts,
    assembly: hpBench.assembly,
    parliament: hpBench.parliament,
    esre_audit: hpBench.esre_audit,
    rivers: [],
  };

  const bundleCache = new Map([["himachal", initialHimachal]]);
  let indiaOutline = null;
  let unaData = null;
  let loadingSlug = "";
  let outlineLoading = null;
  let unaLoading = null;

  const state = {
    actIndex: 0,
    slug: "himachal",
    bundle: initialHimachal,
    selectedEsreId: initialHimachal.esre_audit[0]?.id || "",
    selectedPcId: "",
    activeCivic: CIVIC_PRESETS[0],
    customCivicText: CIVIC_PRESETS[0].text,
    showMarketHubs: true,
    showRivers: true,
    showPanchayats: true,
    pocketDistrictAttack: false,
    manualMorph: null,
    ch3Mode: "una", // "una" (Codex real village links & cut) | "valley" (Coase–Hidalgo morph)
    ch7Mode: "scale", // "scale" (Carrying capacity 1,430 seats) | "firewall" (13-language sieve)
    unaVillage: 0,
    unaLinks: 0,
    view3d: false,
    yaw: -0.22,
    pitch: 0.72,
    lastSelectedAc: null,
  };

  let hitTargets = [];
  let api = null;
  let stateSelectEl = null;
  let stateKvEl = null;
  let quickPillsEl = null;
  let chapterPanelEl = null;
  let tooltipEl = null;
  let view3dBtn = null;
  let dragHintEl = null;
  let unsub3d = null;
  let drag = null;
  let dragMoved = false;

  const acts = [
    {
      shortLabel: "1 Open Rules",
      title: "Open Cryptographic Trust vs. Closed Commission Rooms",
      durationSec: 13.0,
      formulaFallback: "SHA-256(Open Rules + Public Geography + Open Code) => Same Map Everywhere",
      narration:
        "Before a single line is drawn, the rules, Census geography, and solver code stay completely public. Any citizen, university, or court can run the code and reproduce the exact same map and SHA-256 fingerprint.",
    },
    {
      shortLabel: "2 Villages",
      title: "Start With Whole Census Villages (18 Real Una Units)",
      durationSec: 14.0,
      formulaFallback: "673,820 villages, towns & municipal wards · Never split a Census unit",
      narration:
        "The solver starts from whole ground-level units—villages and urban wards—each carrying its boundary and Census population. Watch 18 real villages in Una district trace out before any seat line is drawn.",
    },
    {
      shortLabel: "3 Links & Cut",
      title: "Find Real Neighbour Links & Cut Along Natural Barriers",
      durationSec: 14.5,
      formulaFallback: "Same Gram Panchayat · Shared Services · Unbridged River -> Minimize Civic Link Cost",
      narration:
        "Each edge records whether neighbouring villages share a Gram Panchayat, a health or market hub, or face an unbridged river barrier. The boundary traces the lowest-cost cut—or switch to the Coase–Hidalgo valley to drag the rule morph yourself.",
    },
    {
      shortLabel: "4 4-Gate Proof",
      title: "Screen All 36 States With the 4-Gate Physical Isolation Proof",
      durationSec: 15.0,
      formulaFallback: "ESRE(r) <=> Density <=25/km2 & Travel >=180m & Barrier >=70% & ExtDom >=65%",
      narration:
        "Switch to any state to inspect its districts. Only genuinely cut-off high-mountain or oceanic regions (8 frontier seats nationwide) pass all four physical gates—blocking paper pocket districts in accessible plains.",
    },
    {
      shortLabel: "5 Assembly",
      title: "Draw Assembly Seats Across Any of India's 36 States (±10%)",
      durationSec: 14.5,
      formulaFallback: "|Pi - P_bar|/P_bar <= 10% · 468,462 Panchayats · CWC Rivers · 224,429 Hubs",
      narration:
        "Adjusted district outlines fade as proposed Assembly constituencies draw live from 100% open geography. Switch states on the right to watch Himachal (36 ACs), Uttar Pradesh (1,000 ACs), Kerala (165 ACs), or any of all 36 States & UTs generate live.",
    },
    {
      shortLabel: "6 Lok Sabha",
      title: "Group Whole Assembly Seats, Freeze SHA-256 & Unlock Reservations",
      durationSec: 15.0,
      formulaFallback: "5 Whole ACs -> 1 PC -> SHA-256 Seal Locks Borders -> Unlock(SC, ST, Women 1/3) · 0 Adj. SC PCs",
      narration:
        "Neighbouring Assembly seats group cleanly into Lok Sabha constituencies first. Only after the golden SHA-256 seal locks every border do SC, ST, and 1/3 Women reservations unlock—guaranteeing zero adjacent SC Parliamentary pairs.",
    },
    {
      shortLabel: "7 Scale & Audit",
      title: "Human Carrying Capacity (1,430 Seats) & 13-Language Firewall",
      durationSec: 14.5,
      formulaFallback: "2.6M/MP (~12x median) => 2L AC -> 10L PC (1,430 seats) · HTTP 422 Firewall & Dedupe",
      narration:
        "Why size Assembly seats near 2 lakh and Parliament near 10 lakh? Compare global MP carrying capacity across three nested tiers, or switch to the 13-language Constitutional Data Firewall to test partisan rigging and bot floods.",
    },
    {
      shortLabel: "8 All 36 States",
      title: "All 36 States & UTs: Clickable India Map & Neutral ReCom Audit",
      durationSec: 14.5,
      formulaFallback: "36 / 36 States & UTs · 673,820 Units · 1.21B -> 1.43B Pop · ReCom +1.45σ to +3.71σ",
      narration:
        "Click any of India's 36 States or Union Territories directly on the map (in 2D or 3D relief) to generate its verified boundaries in Chapters 1 and 4–6. Neutral ReCom Markov-chain ensembles confirm zero packing or cracking nationwide.",
    },
  ];

  async function ensureOutline() {
    if (indiaOutline || outlineLoading) return outlineLoading;
    outlineLoading = fetch(OUTLINE_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) {
          indiaOutline = json;
          api?.redraw();
        }
      })
      .catch(() => {});
    return outlineLoading;
  }

  async function ensureUnaData() {
    if (unaData || unaLoading) return unaLoading;
    unaLoading = fetch(UNA_DATA_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) {
          unaData = json;
          if (state.actIndex === 1 || state.actIndex === 2) renderChapterControls();
          api?.redraw();
        }
      })
      .catch(() => {});
    return unaLoading;
  }

  async function loadStateBundle(slug) {
    if (bundleCache.has(slug) && (slug !== "himachal" || bundleCache.get(slug).frozen_sha256.length >= 64)) {
      return bundleCache.get(slug);
    }
    const url = new URL(`${slug}.json`, STATE_BASE_URL);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load state data for ${slug}`);
    const json = await res.json();
    bundleCache.set(slug, json);
    return json;
  }

  async function selectState(slug, { animateMap = false } = {}) {
    if (!stateBySlug.has(slug)) return;
    state.slug = slug;
    try {
      sessionStorage.setItem("delim-active-state", slug);
    } catch (_err) {}
    loadingSlug = slug;
    syncStateSwitcherUI();
    try {
      const bundle = await loadStateBundle(slug);
      if (state.slug !== slug) return;
      state.bundle = bundle;
      const cert = bundle.esre_audit.find((r) => r.certified);
      state.selectedEsreId = (cert || bundle.esre_audit[0])?.id || "";
      state.selectedPcId = "";
      state.lastSelectedAc = null;
      loadingSlug = "";
      syncStateSwitcherUI();
      renderChapterControls();
      if (animateMap && [3, 4, 5].includes(state.actIndex)) {
        api?.goToAct(state.actIndex);
      } else {
        api?.redraw();
      }
    } catch (_err) {
      loadingSlug = "";
      api?.redraw();
    }
  }

  /* ==================== INTERACTIVE TOOLTIP ==================== */

  function hideTooltip() {
    if (tooltipEl) tooltipEl.hidden = true;
  }

  function showTooltip(px, py, title, lines) {
    if (!tooltipEl || !api?.wrap) return;
    const rect = api.wrap.getBoundingClientRect();
    tooltipEl.innerHTML =
      `<strong>${title}</strong>` +
      lines.map((l) => `<span>${l}</span>`).join("");
    tooltipEl.hidden = false;
    const tw = tooltipEl.offsetWidth || 210;
    const th = tooltipEl.offsetHeight || 68;
    const left = Math.max(8, Math.min(rect.width - tw - 8, px + 14));
    const top = Math.max(8, Math.min(rect.height - th - 8, py - th - 10 < 8 ? py + 14 : py - th - 10));
    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
  }

  /* ==================== HELPER LAYOUTS & OVERLAYS ==================== */

  function mapAndInfoRects(w, h, compact) {
    const pad = compact ? 12 : 16;
    const topY = 40;
    if (compact) {
      const mapH = Math.round((h - topY - 18) * 0.52);
      return {
        mapRect: { x: pad, y: topY, w: w - pad * 2, h: mapH },
        infoRect: { x: pad, y: topY + mapH + 10, w: w - pad * 2, h: h - topY - mapH - 24 },
      };
    }
    const mapW = Math.min(w * 0.54, 460);
    return {
      mapRect: { x: pad, y: topY, w: mapW, h: h - topY - 16 },
      infoRect: { x: pad + mapW + 14, y: topY, w: Math.max(165, w - (pad + mapW + 30)), h: h - topY - 16 },
    };
  }

  function drawStateRivers(ctx, bundle, mapRect) {
    if (!state.showRivers || !bundle?.rivers?.length) return;
    ctx.save();
    ctx.beginPath();
    (bundle.districts || []).forEach((d) => {
      (d.rings || []).forEach((ring) => {
        ring.forEach(([lon, lat], idx) => {
          const [px, py] = projectLonLat(lon, lat, bundle.bbox, mapRect);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
      });
    });
    ctx.clip();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.58)";
    ctx.lineWidth = 1.25;
    ctx.lineCap = "round";
    bundle.rivers.forEach((seg) => {
      ctx.beginPath();
      seg.forEach(([lon, lat], idx) => {
        const [px, py] = projectLonLat(lon, lat, bundle.bbox, mapRect);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });
    ctx.restore();
  }

  /* ==================== CHAPTER 1: OPEN CRYPTOGRAPHIC TRUST ==================== */

  function renderOpenTrust(ctx, w, h, t, compact) {
    const pad = compact ? 12 : 18;
    const topY = 42;
    const b = state.bundle;
    const stateName = b.name;
    const shaShort = String(b.frozen_sha256 || "fa762a6f").slice(0, 10);

    if (compact) {
      const topH = Math.min(72, Math.max(58, h * 0.18));
      const botY = topY + topH + 8;
      const botH = h - botY - 10;

      drawRoundRect(ctx, pad, topY, w - pad * 2, topH, 9);
      ctx.fillStyle = "rgba(28, 12, 20, 0.90)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.fillText("CLOSED-DOOR DISCRETION (LOW TRUST)", pad + 10, topY + 18, w - pad * 2 - 20);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
      drawWrappedText(ctx, "Opaque room · Manual lines · Hidden data · Zero citizen audit", pad + 10, topY + 37, w - pad * 2 - 20, 14, 2);

      drawRoundRect(ctx, pad, botY, w - pad * 2, botH, 9);
      ctx.fillStyle = PALETTE.panel;
      ctx.fill();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = PALETTE.emerald;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.fillText("OPEN CRYPTOGRAPHIC PROTOCOL (HIGH TRUST)", pad + 10, botY + 18, w - pad * 2 - 20);

      const steps = [
        ["1. Public Rules (Deliberated Openly)", PALETTE.gold],
        ["2. Hashed Public Geography (SHA-256)", PALETTE.cyan],
        ["3. Deterministic Open-Source Solver", PALETTE.emerald],
      ];
      const stepH = Math.max(24, Math.min(34, (botH - 106) / 3));
      steps.forEach(([lbl, col], i) => {
        const iy = botY + 30 + i * (stepH + 5);
        const p = laggedStart(t, i, 3, 0.2);
        drawRoundRect(ctx, pad + 10, iy, w - pad * 2 - 20, stepH, 6);
        ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
        ctx.fill();
        ctx.strokeStyle = p > 0.2 ? col : PALETTE.slate;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.fillText(lbl, pad + 18, iy + stepH / 2 + 3, w - pad * 2 - 36);
      });

      const vy = botY + 34 + 3 * (stepH + 5) + 14;
      const vw = (w - pad * 2 - 32) / 3;
      const vh = Math.max(44, botY + botH - vy - 10);
      ["Citizen", "University", "High Court"].forEach((name, i) => {
        const vx = pad + 10 + i * (vw + 6);
        const p = laggedStart(t, i + 2, 5, 0.16);
        drawArrow(ctx, w / 2, vy - 14, vx + vw / 2, vy - 3, PALETTE.cyan, p, 1.5);
        drawRoundRect(ctx, vx, vy, vw, vh, 6);
        ctx.fillStyle = PALETTE.emeraldFill;
        ctx.fill();
        ctx.strokeStyle = PALETTE.emerald;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = PALETTE.ink;
        ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(name, vx + vw / 2, vy + vh * 0.36, vw - 6);
        ctx.fillStyle = PALETTE.gold;
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillText(shaShort.slice(0, 8) + " ✓", vx + vw / 2, vy + vh * 0.72, vw - 6);
        ctx.textAlign = "left";
      });
      return;
    }

    const boxH = h - topY - 16;
    const leftW = (w - pad * 3) * 0.41;
    const rightX = pad * 2 + leftW;
    const rightW = w - rightX - pad;

    drawRoundRect(ctx, pad, topY, leftW, boxH, 12);
    ctx.fillStyle = "rgba(26, 12, 20, 0.90)";
    ctx.fill();
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = PALETTE.coral;
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    drawWrappedText(ctx, "CLOSED-DOOR DISCRETION (LOW TRUST)", pad + 14, topY + 24, leftW - 28, 14, 2);

    const cxL = pad + leftW / 2;
    const cyL = topY + boxH * 0.41;
    const bwL = Math.min(176, leftW - 28);
    drawRoundRect(ctx, cxL - bwL / 2, cyL - 42, bwL, 84, 10);
    ctx.fillStyle = PALETTE.coralFill;
    ctx.fill();
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.coral;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText("OPAQUE BACKROOM", cxL, cyL - 12);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Manual pencil lines", cxL, cyL + 8);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText("Hidden data · Zero audit", cxL, cyL + 26);

    ctx.textAlign = "left";
    ctx.font = '10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = "#fca5a5";
    [
      "• Secret inputs & partisan pressure",
      "• Citizens cannot reproduce map",
      "• Easy to gerrymander & contest",
    ].forEach((line, i) => {
      drawWrappedText(ctx, line, pad + 14, topY + boxH * 0.68 + i * 24, leftW - 28, 14, 2);
    });

    drawRoundRect(ctx, rightX, topY, rightW, boxH, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.emerald;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = PALETTE.emerald;
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    drawWrappedText(ctx, "OPEN CRYPTOGRAPHIC PROTOCOL (HIGH TRUST)", rightX + 14, topY + 24, rightW - 28, 14, 2);

    const srcX = rightX + 14;
    const srcW = rightW - 28;
    const steps = [
      ["1. Publicly Contested Universal Rules", PALETTE.gold],
      ["2. Hashed Public Geography (SHA-256)", PALETTE.cyan],
      ["3. Deterministic Open-Source Solver", PALETTE.emerald],
    ];
    steps.forEach(([lbl, col], i) => {
      const iy = topY + 46 + i * 44;
      const p = laggedStart(t, i, 3, 0.22);
      drawRoundRect(ctx, srcX, iy, srcW, 34, 7);
      ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
      ctx.fill();
      ctx.strokeStyle = p > 0.2 ? col : PALETTE.slate;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillText(lbl, srcX + 10, iy + 21, srcW - 20);
    });

    const vy = topY + 206;
    const vh = Math.min(72, Math.max(54, boxH - 252));
    const vw = (srcW - 14) / 3;
    ["Citizen Laptop", "University Lab", "High Court"].forEach((name, i) => {
      const vx = srcX + i * (vw + 7);
      const p = laggedStart(t, i + 2, 5, 0.16);
      drawArrow(ctx, rightX + rightW / 2, topY + 174, vx + vw / 2, vy - 4, PALETTE.cyan, p, 1.8);
      drawRoundRect(ctx, vx, vy, vw, vh, 8);
      ctx.fillStyle = PALETTE.emeraldFill;
      ctx.fill();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(name, vx + vw / 2, vy + vh * 0.36, vw - 8);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillText(shaShort.slice(0, 8) + " ✓", vx + vw / 2, vy + vh * 0.72, vw - 8);
      ctx.textAlign = "left";
    });

    drawPill(
      ctx,
      `LIVE SEAL (${stateName.toUpperCase()}): ZERO HUMANS DRAW A SINGLE LINE`,
      rightX + rightW / 2,
      topY + boxH - 22,
      PALETTE.gold,
      "center",
      rightW - 18,
    );
  }

  /* ==================== CHAPTER 2 & 3: REAL UNA VILLAGES, LINKS & COASE–HIDALGO ==================== */

  function renderUnaScene(ctx, w, h, t, showLinks) {
    if (!unaData) {
      drawPill(ctx, "Loading real Una 18-village Census map…", w / 2, h / 2, PALETTE.cyan, "center");
      return;
    }
    const local = unaData.local;
    const units = local.units;
    const mapRect = { x: 18, y: 42, w: w - 36, h: h - 92 };
    const drawProgress = showLinks ? 1 : clamp01(t * 1.68 + 0.06);
    const boundary = showLinks ? smooth((t - 0.34) * 2.55) : 0;
    const proj = ([lon, lat]) => projectLonLat(lon, lat, local.bbox, mapRect);

    units.forEach((unit, i) => {
      const selected = !showLinks && i === state.unaVillage;
      const frac = showLinks ? 1 : laggedStart(drawProgress, i, units.length, 0.14);
      const tint = i < units.length / 2 ? "#6ee8bc" : "#78daff";
      const fillHex = boundary > 0
        ? tint + Math.round(boundary * 88 + 18).toString(16).padStart(2, "0")
        : PALETTE.mapFill;
      unit.rings.forEach((ring) => {
        const pts = ring.map(proj);
        drawPolygon(ctx, pts, fillHex, selected ? PALETTE.gold : PALETTE.unitStroke, selected ? 1.9 : 0.95, frac, !showLinks && frac < 0.99);
        hitTargets.push({
          pts,
          kind: "una-village",
          index: i,
          title: unit.name,
          lines: [
            `2011 Census: ${fmtIN(unit.population)} residents`,
            `Proposed seat: ${unit.seat}`,
            "Click to inspect this village",
          ],
        });
      });
    });

    if (!showLinks) {
      const sel = units[state.unaVillage];
      if (sel) drawPlaceTag(ctx, sel.name, proj(sel.point), PALETTE.gold, w, h);
      drawMapRegister(ctx, w, h, "Una District · Himachal Pradesh", `${fmtIN(units.length)} whole villages`, [
        ["Village boundary", PALETTE.unitStroke],
        ["Selected village", PALETTE.gold],
      ]);
      return;
    }

    const nodes = units.map((u) => proj(u.point));
    const edges = local.links.filter(([a, b]) => state.unaLinks === 0 || (units[a].seat === units[b].seat) === (state.unaLinks === 1));
    edges.forEach(([a, b, kind], i) => {
      const p = laggedStart(Math.min(1, 1.65 * t + 0.05), i, edges.length, 0.04);
      if (p <= 0.02) return;
      const from = nodes[a];
      const to = nodes[b];
      const st = UNA_LINK_STYLES[kind] || UNA_LINK_STYLES.neighbour;
      const cross = units[a].seat !== units[b].seat;
      ctx.save();
      ctx.globalAlpha = cross ? lerp(0.92, 0.44, boundary) : 0.88;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.width;
      if (st.dash) ctx.setLineDash(st.dash);
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(lerp(from[0], to[0], p), lerp(from[1], to[1], p));
      ctx.stroke();
      ctx.restore();
    });

    nodes.forEach(([x, y]) => drawGlowCircle(ctx, x, y, 2.2, PALETTE.ink, 0.95));

    if (boundary > 0.01) {
      local.boundary.forEach((seg) => {
        const pts = seg.map(proj);
        ctx.save();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        const segs = pts.length - 1;
        const target = boundary * segs;
        const full = Math.floor(target);
        const frac = target - full;
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i <= full && i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
        let tip = null;
        if (full < segs && full + 1 < pts.length) {
          tip = [lerp(pts[full][0], pts[full + 1][0], frac), lerp(pts[full][1], pts[full + 1][1], frac)];
          ctx.lineTo(tip[0], tip[1]);
        }
        ctx.stroke();
        if (tip) drawSpark(ctx, tip[0], tip[1], 2.5);
        ctx.restore();
      });
    }

    const stepText = boundary > 0.5 ? "Proposed Assembly boundary" : `${fmtIN(edges.length)} real links in view`;
    drawMapRegister(ctx, w, h, "Village links · Una", stepText, [
      ["Same panchayat", "#6ee8bc"],
      ["Shared services", "#78daff"],
      [boundary > 0.5 ? "Seat boundary" : "River barrier", PALETTE.gold, boundary > 0.5 ? [] : [4, 5]],
    ]);
  }

  function renderValleyCatchment(ctx, w, h, t, compact) {
    const morph = state.manualMorph !== null ? state.manualMorph : smooth(clamp01((t - 0.28) / 0.46));
    const lx = compact ? 12 : 18;
    const ly = 42;
    const lw = w - lx * 2;
    const lh = h - ly - 16;
    const cx = lx + lw * 0.5;
    const toX = (nx) => lx + nx * lw;
    const toY = (ny) => ly + ny * lh;

    drawRoundRect(ctx, lx, ly, lw, lh, 12);
    ctx.fillStyle = "#091221";
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.stroke();

    const vc = getValleyCatchment();
    const cutX = toX(0.515);

    ctx.save();
    drawRoundRect(ctx, lx + 2, ly + 2, lw - 4, lh - 4, 10);
    ctx.clip();

    const ridgeGrad = ctx.createRadialGradient(toX(0.1), toY(0.18), 8, toX(0.14), toY(0.24), lw * 0.34);
    ridgeGrad.addColorStop(0, "rgba(180, 120, 48, 0.28)");
    ridgeGrad.addColorStop(1, "rgba(180, 120, 48, 0)");
    ctx.fillStyle = ridgeGrad;
    ctx.fillRect(lx, ly, lw, lh);

    const gpFill = {
      GP_TOWN: "rgba(244, 196, 48, 0.16)",
      GP_NORTH: "rgba(92, 214, 141, 0.14)",
      GP_NE_CANAL: "rgba(88, 196, 221, 0.14)",
      GP_WEST: "rgba(56, 189, 248, 0.12)",
      GP_EAST_RIV: "rgba(45, 212, 191, 0.14)",
      GP_SOUTH: "rgba(134, 239, 172, 0.12)",
      OUT: "rgba(30, 41, 59, 0.28)",
    };

    vc.villages.forEach((v) => {
      const pts = v.ring.map((p) => [toX(p[0]), toY(p[1])]);
      let fill = v.ridge ? "rgba(120, 82, 42, 0.22)" : "rgba(15, 23, 42, 0.45)";
      if (v.inside) {
        if (morph < 0.5) fill = toX(v.cx) > cutX ? "rgba(255, 107, 107, 0.15)" : "rgba(88, 196, 221, 0.13)";
        else fill = state.showPanchayats ? gpFill[v.gp] || "rgba(92, 214, 141, 0.14)" : "rgba(92, 214, 141, 0.13)";
      }
      drawPolygon(ctx, pts, fill, v.inside ? "rgba(148, 163, 184, 0.28)" : "rgba(71, 85, 105, 0.22)", 0.85, 1);
    });

    if (state.showPanchayats) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.48)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      vc.gpBorders.forEach((seg) => {
        ctx.beginPath();
        seg.forEach((p, idx) => (idx ? ctx.lineTo(toX(p[0]), toY(p[1])) : ctx.moveTo(toX(p[0]), toY(p[1]))));
        ctx.stroke();
      });
      ctx.restore();
    }

    if (state.showRivers) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.52)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      vc.riverPts.forEach((p, i) => (i ? ctx.lineTo(toX(p[0]), toY(p[1])) : ctx.moveTo(toX(p[0]), toY(p[1]))));
      ctx.stroke();
      ctx.strokeStyle = "rgba(88, 196, 221, 0.65)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      vc.tribPts.forEach((p, i) => (i ? ctx.lineTo(toX(p[0]), toY(p[1])) : ctx.moveTo(toX(p[0]), toY(p[1]))));
      ctx.stroke();
      ctx.strokeStyle = "rgba(45, 212, 191, 0.65)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      vc.canalPts.forEach((p, i) => (i ? ctx.lineTo(toX(p[0]), toY(p[1])) : ctx.moveTo(toX(p[0]), toY(p[1]))));
      ctx.stroke();
      ctx.restore();
    }

    const hx = toX(vc.town.cx);
    const hy = toY(vc.town.cy);
    if (state.showMarketHubs) {
      vc.gpAnchors.forEach((gp) => {
        const vx = toX(gp.cell.cx);
        const vy = toY(gp.cell.cy);
        const mx = toX(gp.mid[0]);
        const my = toY(gp.mid[1]);
        const sliced = morph < 0.5 && gp.side === "R";
        ctx.save();
        ctx.strokeStyle = sliced ? PALETTE.coral : PALETTE.emerald;
        ctx.lineWidth = sliced ? 2.2 : 1.9;
        if (sliced) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.quadraticCurveTo(mx, my, hx, hy);
        ctx.stroke();
        ctx.restore();
        drawGlowCircle(ctx, vx, vy, 4.5, sliced ? PALETTE.coral : PALETTE.cyan, 0.95);
        if (!compact) {
          ctx.fillStyle = PALETTE.ink;
          ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = "center";
          ctx.fillText(gp.label, vx, vy - 10);
          ctx.textAlign = "left";
        }
      });
      drawGlowCircle(ctx, hx, hy, 8.5, PALETTE.gold, 1);
      drawPill(ctx, "Mandi · Clinic · School", hx, hy + 20, PALETTE.gold, "center", lw - 24);
    }

    if (morph < 0.52) {
      ctx.save();
      ctx.globalAlpha = 1 - morph * 1.7;
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(cutX, ly + 18);
      ctx.lineTo(cutX, ly + lh - 46);
      ctx.stroke();
      ctx.restore();
      drawPill(ctx, "ARBITRARY BORDER CUTS MARKET & CANAL -> RED TAPE", cx, ly + 22, PALETTE.coral, "center", lw - 20);
    } else {
      const alpha = clamp01((morph - 0.5) * 2.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(92, 214, 141, 0.32)";
      ctx.lineWidth = 7;
      vc.borderSegs.forEach((seg) => {
        ctx.beginPath();
        seg.forEach((p, idx) => (idx ? ctx.lineTo(toX(p[0]), toY(p[1])) : ctx.moveTo(toX(p[0]), toY(p[1]))));
        ctx.stroke();
      });
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.6;
      vc.borderSegs.forEach((seg) => {
        ctx.beginPath();
        seg.forEach((p, idx) => (idx ? ctx.lineTo(toX(p[0]), toY(p[1])) : ctx.moveTo(toX(p[0]), toY(p[1]))));
        ctx.stroke();
      });
      ctx.restore();
      drawPill(ctx, "LIVING CATCHMENT: SNAPS TO RIDGE & RIVER (COASE + HIDALGO)", cx, ly + 22, PALETTE.emerald, "center", lw - 20);
    }
    ctx.restore();

    const costPct = Math.round(lerp(84, 12, morph));
    const barY = ly + lh - 26;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillText(`Civic Link Cost: ${costPct}%`, lx + 14, barY + 9);
    const gx = lx + (compact ? 148 : 178);
    const gw = Math.max(60, lw - (compact ? 162 : 194));
    drawRoundRect(ctx, gx, barY, gw, 12, 6);
    ctx.fillStyle = PALETTE.slate;
    ctx.fill();
    drawRoundRect(ctx, gx, barY, Math.max(8, gw * (costPct / 100)), 12, 6);
    ctx.fillStyle = morph > 0.5 ? PALETTE.emerald : PALETTE.coral;
    ctx.fill();
  }

  /* ==================== 3D GIS RELIEF RENDERER (CH 4, 5, 6, 8) ==================== */

  function render3DGisView(ctx, w, h, actIndex, t) {
    const b = state.bundle;
    const reveal = 0.25 + 0.75 * smooth(t * 2.2);
    const stage = beginStage3D(ctx, w, h, {
      yaw: state.yaw,
      pitch: state.pitch,
      dist: 14.2,
      target: [0, 0.35, 0],
      fov: 35,
    });
    stage.floorGrid(11.4, 9.8, -0.03, "#6fc4ea", 10);

    let caption = "";
    if (actIndex === 3) {
      const esreById = new Map(b.esre_audit.map((r) => [r.id, r]));
      const sel = esreById.get(state.selectedEsreId) || b.esre_audit[0];
      stage.extrudeGIS(
        `bound3d:dist:${b.slug}`,
        b.districts.map((d) => ({ ...d, id: d.code })),
        b.bbox,
        (d) => {
          const audit = esreById.get(d.code);
          const active = sel && d.code === sel.id;
          const barrierH = audit ? 0.25 + (audit.barrier_pct / 100) * 1.4 + (audit.certified ? 0.45 : 0) : 0.45;
          const isAttack = state.pocketDistrictAttack && !d.is_esre && active;
          return {
            height: barrierH * reveal + (active ? 0.22 : 0),
            baseY: active ? 0.1 : 0,
            color: d.is_esre ? PALETTE.gold : isAttack ? PALETTE.coral : active ? PALETTE.cyan : "#4b7b95",
            active,
            opacity: active ? 1 : 0.86,
          };
        },
        10.0,
      );
      caption = `${b.name} · 3D 4-Gate Isolation Relief (${b.district_count} districts)`;
    } else if (actIndex === 4) {
      const pcIdxMap = new Map(b.parliament.map((p, i) => [p.id, i]));
      stage.extrudeGIS(
        `bound3d:ac:${b.slug}`,
        b.assembly,
        b.bbox,
        (ac, id) => {
          const idx = pcIdxMap.get(ac.pc_id) || 0;
          const active = state.lastSelectedAc?.id === id;
          const popScale = Math.max(0.2, Math.min(1.0, (ac.pop || 180000) / 225000));
          return {
            height: (ac.is_esre ? 1.45 : 0.3 + popScale * 0.72) * reveal + (active ? 0.28 : 0),
            baseY: active ? 0.1 : 0,
            color: ac.is_esre ? PALETTE.gold : PC_COLORS[idx % PC_COLORS.length],
            active,
            opacity: 0.92,
          };
        },
        10.0,
      );
      caption = `${b.name} · ${b.assembly_seats} Assembly Seats (±${b.max_ac_dev_pct}% <= 10%)`;
    } else if (actIndex === 5) {
      const frozen = t > 0.52;
      stage.extrudeGIS(
        `bound3d:pc:${b.slug}`,
        b.parliament,
        b.bbox,
        (pc, id) => {
          const idx = b.parliament.findIndex((p) => p.id === id);
          const active = state.selectedPcId === id;
          let col = PC_COLORS[Math.max(0, idx) % PC_COLORS.length];
          if (frozen) {
            if (pc.category === "SC") col = PALETTE.violet;
            else if (pc.category === "ST") col = PALETTE.gold;
            else if (pc.women) col = PALETTE.emerald;
          }
          return {
            height: (0.42 + (pc.ac_count || 5) * 0.11) * reveal + (active ? 0.25 : 0),
            baseY: active ? 0.12 : 0,
            color: col,
            active,
            opacity: !state.selectedPcId || active ? 0.96 : 0.42,
          };
        },
        10.0,
      );
      caption = `${b.name} · ${b.assembly_seats} ACs -> ${b.parliament_seats} PCs · ${frozen ? "SHA-256 Frozen" : "Nesting"}`;
    } else if (actIndex === 7 && indiaOutline) {
      stage.extrudeGIS(
        "bound3d:india36",
        indiaOutline.states.map((st) => ({ ...st, id: st.slug })),
        indiaOutline.bbox,
        (st) => {
          const active = st.slug === state.slug;
          const hVal = 0.2 + Math.min(1.4, (st.approx_pc_2026 || 1) / 85);
          return {
            height: hVal * reveal + (active ? 0.35 : 0),
            baseY: active ? 0.14 : 0,
            color: active ? PALETTE.gold : st.esre_seats > 0 ? PALETTE.cyan : PALETTE.emerald,
            active,
            opacity: active ? 1 : 0.88,
          };
        },
        10.2,
      );
      caption = "All 36 States & UTs · Click any state tower to load its verified maps";
    }
    stage.flush();
    drawPill(ctx, caption, w / 2, h - 22, PALETTE.gold, "center", w - 24);
  }

  /* ==================== CHAPTER 4: 4-GATE PHYSICAL ISOLATION (ALL 36 STATES) ==================== */

  function renderFourGateProof(ctx, w, h, t, elapsed, compact) {
    if (state.view3d) {
      render3DGisView(ctx, w, h, 3, t);
      return;
    }
    const { mapRect, infoRect } = mapAndInfoRects(w, h, compact);
    const b = state.bundle;
    const selected = b.esre_audit.find((r) => r.id === state.selectedEsreId) || b.esre_audit[0];

    b.districts.forEach((d, idx) => {
      const p = laggedStart(clamp01(t * 1.65 + 0.12), idx, b.districts.length, 0.04);
      const isSel = selected && d.code === selected.id;
      const isAttack = state.pocketDistrictAttack && !d.is_esre && (isSel || b.districts[0] === d);
      let fill = "rgba(88, 196, 221, 0.08)";
      let stroke = "rgba(148, 163, 184, 0.45)";
      if (d.is_esre) {
        fill = `rgba(244, 196, 48, ${0.22 + 0.12 * Math.sin(elapsed * 3)})`;
        stroke = PALETTE.gold;
      } else if (isAttack) {
        fill = PALETTE.coralFill;
        stroke = PALETTE.coral;
      } else if (isSel) {
        fill = PALETTE.cyanFill;
        stroke = PALETTE.cyan;
      }
      d.rings.forEach((ring) => {
        const pts = ring.map(([lon, lat]) => projectLonLat(lon, lat, b.bbox, mapRect));
        drawPolygon(ctx, pts, fill, stroke, isSel || d.is_esre ? 2.1 : 1.0, p, b.districts.length <= 24 && p < 0.99);
        hitTargets.push({
          pts,
          kind: "district",
          id: d.code,
          title: d.name + (d.is_esre ? " ★ ESRE Frontier" : ""),
          lines: [
            `Population: ${fmtLakhs(d.pop)} (${fmtIN(d.pop)})`,
            `Assembly seats: ${d.ac_seats} · District IoU: ${d.iou}%`,
            "Click to inspect all 4 physical gates",
          ],
        });
      });
    });
    drawStateRivers(ctx, b, mapRect);

    const esreDist = b.districts.find((d) => d.is_esre);
    if (esreDist) {
      const [lx, ly] = projectLonLat(esreDist.centroid[0], esreDist.centroid[1], b.bbox, mapRect);
      drawPill(ctx, `${esreDist.name.toUpperCase()} · AUTO-CERTIFIED`, lx, Math.max(mapRect.y + 18, Math.min(mapRect.y + mapRect.h - 18, ly)), PALETTE.gold, "center", mapRect.w - 16);
    } else {
      drawPill(ctx, `${b.name.toUpperCase()} · 0 ESRE (ALL STANDARD ±10%)`, mapRect.x + mapRect.w / 2, mapRect.y + mapRect.h - 14, PALETTE.cyan, "center", mapRect.w - 16);
    }

    if (!selected) return;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${selected.name} (${b.name})`, infoRect.x, infoRect.y + 16, infoRect.w);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillText(`Pop: ${fmtIN(selected.pop)} · Density: ${selected.density}/km²`, infoRect.x, infoRect.y + 33, infoRect.w);

    const gates = [
      { name: "1. Sparsity <=25/km² & >=60% frontier", val: `${selected.density}/km² · ${selected.frontier_pct}%`, pass: selected.gates[0] },
      { name: "2. Worst-Season Travel >=180 min", val: `${selected.travel_min} min (${selected.corridors} corr.)`, pass: selected.gates[1] },
      { name: "3. Natural Barrier >=70% perimeter", val: `${selected.barrier_pct}% barrier`, pass: selected.gates[2] },
      { name: "4. External Domination >=65% risk", val: `${selected.domination_pct}% external`, pass: selected.gates[3] },
    ];
    const gStep = Math.min(58, Math.max(32, (infoRect.h - 94) / 4));
    gates.forEach((g, idx) => {
      const p = laggedStart(t, idx, 4, 0.22);
      const gy = infoRect.y + 46 + idx * gStep;
      const gh = Math.max(28, gStep - 6);
      const col = g.pass ? PALETTE.emerald : PALETTE.coral;
      drawRoundRect(ctx, infoRect.x, gy, infoRect.w, gh, 7);
      ctx.fillStyle = PALETTE.panelDeep;
      ctx.fill();
      ctx.strokeStyle = p > 0.25 ? col : PALETTE.slate;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(g.name, infoRect.x + 9, gy + Math.min(14, gh * 0.42), infoRect.w - 18);
      ctx.fillStyle = col;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(`${g.pass ? "PASS" : "FAIL"} · ${g.val}`, infoRect.x + 9, gy + gh - 7, infoRect.w - 18);
    });

    const badgeY = infoRect.y + 46 + gates.length * gStep + 14;
    drawPill(
      ctx,
      selected.certified ? "CERTIFIED: 1 OF 8 FRONTIER SEATS" : "STANDARD ±10% PARITY RULE",
      infoRect.x,
      Math.min(infoRect.y + infoRect.h - 12, badgeY),
      selected.certified ? PALETTE.gold : PALETTE.cyan,
      "left",
      infoRect.w,
    );
    if (state.pocketDistrictAttack && !compact) {
      drawPill(ctx, "POCKET-DISTRICT ATTACK: REJECTED", infoRect.x, Math.min(infoRect.y + infoRect.h - 10, badgeY + 26), PALETTE.coral, "left", infoRect.w);
    }
  }

  /* ==================== CHAPTER 5: DISTRICTS FADE -> ASSEMBLY SEATS DRAW (ALL 36 STATES) ==================== */

  function renderAssemblyDraw(ctx, w, h, t, compact) {
    if (state.view3d) {
      render3DGisView(ctx, w, h, 4, t);
      return;
    }
    const { mapRect, infoRect } = mapAndInfoRects(w, h, compact);
    const b = state.bundle;
    const acCount = b.assembly.length;
    const lag = acCount > 240 ? 0.008 : acCount > 90 ? 0.025 : 0.075;
    const drawT = clamp01(t / 0.92);

    // 1. Adjusted district outlines start bright and gently fade as Assembly seats trace over them (Codex Ch 3 craft!)
    const distAlpha = 1 - smooth(drawT) * 0.78;
    ctx.save();
    ctx.globalAlpha = distAlpha;
    b.districts.forEach((d) => {
      d.rings.forEach((ring) => {
        const pts = ring.map(([lon, lat]) => projectLonLat(lon, lat, b.bbox, mapRect));
        drawPolygon(ctx, pts, PALETTE.mapFill, "#bfccd5", 1.05, 1);
      });
    });
    ctx.restore();

    // 2. Proposed Assembly constituencies trace out live with spark tips on focused states
    let drawnCount = 0;
    const useSpark = acCount <= 80;
    b.assembly.forEach((ac, idx) => {
      const p = laggedStart(drawT, idx, acCount, lag);
      if (p > 0.6) drawnCount += 1;
      const col = ac.is_esre ? PALETTE.gold : PC_COLORS[idx % PC_COLORS.length];
      ac.rings.forEach((ring) => {
        const pts = ring.map(([lon, lat]) => projectLonLat(lon, lat, b.bbox, mapRect));
        const isPicked = state.lastSelectedAc?.id === ac.id;
        drawPolygon(ctx, pts, isPicked ? col + "66" : col + "29", isPicked ? PALETTE.ink : col, acCount > 160 ? 0.75 : 1.25, p, useSpark && p > 0.05 && p < 0.98);
        hitTargets.push({
          pts,
          kind: "ac",
          item: ac,
          title: ac.name,
          lines: [
            `District: ${ac.district || b.name}`,
            `Pop: ${fmtIN(ac.pop)} (${ac.dev_pct >= 0 ? "+" : ""}${ac.dev_pct}% dev)`,
            `Category: ${ac.category}${ac.women ? " · Women 1/3" : ""}`,
          ],
        });
      });
      if (state.showMarketHubs && p > 0.55) {
        const [cx, cy] = projectLonLat(ac.centroid[0], ac.centroid[1], b.bbox, mapRect);
        drawGlowCircle(ctx, cx, cy, acCount > 160 ? 1.5 : 2.3, PALETTE.gold, p * 0.9);
      }
    });
    drawStateRivers(ctx, b, mapRect);
    drawPill(
      ctx,
      `${b.name.toUpperCase()} · ${drawnCount} / ${acCount} ASSEMBLY SEATS`,
      mapRect.x + mapRect.w / 2,
      mapRect.y + mapRect.h - 14,
      PALETTE.cyan,
      "center",
      mapRect.w - 16,
    );

    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(`${b.name.toUpperCase()} · 100% OPEN GEOGRAPHY`, infoRect.x, infoRect.y + 16, infoRect.w);

    const stats = [
      ["Assembly Constituencies", `${b.assembly_seats} seats (max dev ±${b.max_ac_dev_pct}% <= 10%)`],
      ["District Continuity (IoU)", `${b.mean_district_iou}% mean overlap · ${b.district_count} districts`],
      ["Gram Panchayats & Terrain", "468,462 LGD links · CWC rivers · 15m DEM"],
      ["Everyday Service Hubs", "224,429 mandis, hospitals & schools"],
      ["Market-Town Cohesion", state.showMarketHubs ? "ACTIVE (No Market Donuts)" : "HIDDEN (Toggle ON to compare)"],
    ];
    const step = Math.min(58, Math.max(30, (infoRect.h - 26) / stats.length));
    stats.forEach(([k, v], i) => {
      const y = infoRect.y + 28 + i * step;
      const bh = Math.max(26, step - 6);
      drawRoundRect(ctx, infoRect.x, y, infoRect.w, bh, 7);
      ctx.fillStyle = PALETTE.panelDeep;
      ctx.fill();
      ctx.strokeStyle = i === 4 && state.showMarketHubs ? PALETTE.gold : PALETTE.gridStrong;
      ctx.stroke();
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '9.5px "JetBrains Mono", monospace';
      ctx.fillText(k, infoRect.x + 9, y + Math.min(13, bh * 0.42), infoRect.w - 18);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(v, infoRect.x + 9, y + bh - 6, infoRect.w - 18);
    });
  }

  /* ==================== CHAPTER 6: WHOLE ACs GROUP INTO LOK SABHA + POST-FREEZE SEAL ==================== */

  function renderLokSabhaSeal(ctx, w, h, t, compact) {
    if (state.view3d) {
      render3DGisView(ctx, w, h, 5, t);
      return;
    }
    const { mapRect, infoRect } = mapAndInfoRects(w, h, compact);
    const b = state.bundle;
    const frozen = t > 0.52;
    const acCount = b.assembly.length;
    const pcIdxMap = new Map(b.parliament.map((pc, i) => [pc.id, i]));
    const acLag = acCount > 240 ? 0.006 : acCount > 90 ? 0.02 : 0.04;

    // Phase 1 (0..0.52): Assembly seats fill with their Parliamentary group's colour (Codex Ch 4 craft!)
    // Phase 2 (0.52..1.0): SHA-256 locks and post-freeze SC/ST/Women reservations unlock
    b.assembly.forEach((ac, idx) => {
      const pcIndex = pcIdxMap.get(ac.pc_id) ?? 0;
      const pcColor = PC_COLORS[pcIndex % PC_COLORS.length];
      const dimOthers = state.selectedPcId && ac.pc_id !== state.selectedPcId;
      let fill = "#25496744";
      let stroke = "#8ba9be55";

      if (!frozen) {
        const join = laggedStart(clamp01(t / 0.48), pcIndex, b.parliament.length, 0.14);
        if (join > 0.05) {
          const alphaHex = Math.round(lerp(0.14, 0.52, join) * 255).toString(16).padStart(2, "0");
          fill = pcColor + alphaHex;
          stroke = "#102d42";
        }
      } else {
        const rev = laggedStart((t - 0.52) / 0.44, idx, acCount, acLag);
        fill = "rgba(148,163,184,0.08)";
        stroke = "rgba(148,163,184,0.28)";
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
      if (dimOthers) ctx.globalAlpha = 0.24;
      ac.rings.forEach((ring) => {
        const pts = ring.map(([lon, lat]) => projectLonLat(lon, lat, b.bbox, mapRect));
        drawPolygon(ctx, pts, fill, stroke, acCount > 160 ? 0.6 : 0.95, 1);
      });
      ctx.globalAlpha = 1;
    });
    drawStateRivers(ctx, b, mapRect);

    // Bold Parliamentary outlines trace around exact whole-AC groups with spark tip
    let groupedCount = 0;
    const useSpark = b.parliament.length <= 35;
    b.parliament.forEach((pc, idx) => {
      const p = laggedStart(clamp01(t / 0.52), idx, b.parliament.length, 0.14);
      if (p > 0.75) groupedCount += 1;
      const col = PC_COLORS[idx % PC_COLORS.length];
      const focus = state.selectedPcId === pc.id;
      const dimmed = state.selectedPcId && !focus;
      pc.rings.forEach((ring) => {
        const pts = ring.map(([lon, lat]) => projectLonLat(lon, lat, b.bbox, mapRect));
        drawPolygon(ctx, pts, focus ? col + "22" : "transparent", dimmed ? col + "55" : col, focus ? 2.8 : 2.1, p, useSpark && p > 0.05 && p < 0.98);
        hitTargets.push({
          pts,
          kind: "pc",
          id: pc.id,
          title: `${pc.name} (Lok Sabha)`,
          lines: [
            `Nested whole ACs: ${pc.ac_count}`,
            `Pop: ${fmtIN(pc.pop)} (${pc.dev_pct >= 0 ? "+" : ""}${pc.dev_pct}% dev)`,
            `Post-freeze: ${pc.category}${pc.women ? " · Women 1/3" : ""}`,
          ],
        });
      });
    });

    if (state.selectedPcId) {
      const focused = b.parliament.find((p) => p.id === state.selectedPcId);
      if (focused) {
        const pt = projectLonLat(focused.centroid[0], focused.centroid[1], b.bbox, mapRect);
        drawPlaceTag(ctx, focused.name, pt, PALETTE.gold, mapRect.x + mapRect.w, mapRect.y + mapRect.h);
      }
    }

    drawPill(
      ctx,
      frozen ? `${b.parliament_seats} LOK SABHA SEATS · SEALED & RESERVED` : `GROUPING ${groupedCount} / ${b.parliament_seats} LOK SABHA SEATS`,
      mapRect.x + mapRect.w / 2,
      mapRect.y + mapRect.h - 14,
      frozen ? PALETTE.gold : PALETTE.emerald,
      "center",
      mapRect.w - 16,
    );

    const sealH = compact ? 58 : 72;
    drawRoundRect(ctx, infoRect.x, infoRect.y + 2, infoRect.w, sealH, 9);
    ctx.fillStyle = PALETTE.panelDeep;
    ctx.fill();
    ctx.strokeStyle = frozen ? PALETTE.gold : PALETTE.cyan;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = frozen ? PALETTE.gold : PALETTE.cyan;
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillText(frozen ? "SEAL LOCKED: SHA-256 FROZEN" : "GROUPING WHOLE ACs INTO PCs…", infoRect.x + 10, infoRect.y + 20, infoRect.w - 20);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText(`digest: ${String(b.frozen_sha256 || "").slice(0, 18)}…`, infoRect.x + 10, infoRect.y + 39, infoRect.w - 20);
    if (!compact) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("SC/ST/Women unlock strictly AFTER borders lock", infoRect.x + 10, infoRect.y + 58, infoRect.w - 20);
    }

    const res = b.reservations || {};
    const legend = [
      [PALETTE.cyan, `${b.name}: ${b.assembly_seats} ACs -> ${b.parliament_seats} PCs (±${b.max_pc_dev_pct}%)`],
      [PALETTE.violet, `SC Reserved: ${res.ac_sc || 0} ACs · ${res.pc_sc || 0} PCs`],
      [PALETTE.gold, `ST Reserved: ${res.ac_st || 0} ACs · ${res.pc_st || 0} PCs`],
      [PALETTE.emerald, `Women 1/3: ${res.ac_women || 0} ACs · Adj. SC PCs: ${res.pc_adjacent_sc_pairs || 0} / 36`],
    ];
    const step = Math.min(52, Math.max(27, (infoRect.h - sealH - 12) / legend.length));
    legend.forEach(([col, txt], i) => {
      const y = infoRect.y + sealH + 10 + i * step;
      const bh = Math.max(24, step - 6);
      drawRoundRect(ctx, infoRect.x, y, infoRect.w, bh, 7);
      ctx.fillStyle = PALETTE.panelDeep;
      ctx.fill();
      ctx.strokeStyle = frozen ? col : PALETTE.slate;
      ctx.stroke();
      drawGlowCircle(ctx, infoRect.x + 14, y + bh / 2, 4.5, col, frozen ? 1 : 0.35);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillText(txt, infoRect.x + 25, y + bh / 2 + 3.5, infoRect.w - 32);
    });
  }

  /* ==================== CHAPTER 7: CARRYING CAPACITY + 13-LANGUAGE FIREWALL ==================== */

  function renderCarryingCapacity(ctx, w, h, t, compact) {
    const pad = compact ? 12 : 18;
    const topY = 42;
    const fullW = w - pad * 2;
    const chartH = Math.min(188, h * 0.44);

    drawRoundRect(ctx, pad, topY, fullW, chartH, 10);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.stroke();

    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText("CITIZENS PER NATIONAL MP — OVERLOAD VS. GLOBAL MEDIAN", pad + 12, topY + 19, fullW - 24);

    const bars = [
      { lbl: "UK Commons (1.05L / MP)", val: 1.05, col: "#38bdf8" },
      { lbl: "Global Peer Median (2.21L / MP)", val: 2.21, col: PALETTE.gold },
      { lbl: "Open Equal-Vote (10.0L · 1,430 seats)", val: 10.0, col: PALETTE.emerald },
      { lbl: "Enacted 2026 Bill (17.3L · 824 seats)", val: 17.3, col: "#fb923c" },
      { lbl: "Frozen Lok Sabha (26.3L · ~12× median)", val: 26.3, col: PALETTE.coral },
    ];
    const lblW = compact ? fullW * 0.5 : Math.min(256, fullW * 0.44);
    const barX = pad + 12 + lblW;
    const barW = Math.max(54, fullW - lblW - 64);
    const rowH = (chartH - 34) / bars.length;

    const medX = barX + barW * (2.21 / 28);
    ctx.save();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(medX, topY + 28);
    ctx.lineTo(medX, topY + chartH - 8);
    ctx.stroke();
    ctx.restore();

    bars.forEach((b, i) => {
      const p = laggedStart(t, i, bars.length, 0.16);
      const y = topY + 32 + i * rowH;
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(b.lbl, pad + 12, y + 10, lblW - 8);
      drawRoundRect(ctx, barX, y + 1, barW, 12, 6);
      ctx.fillStyle = PALETTE.slate;
      ctx.fill();
      drawRoundRect(ctx, barX, y + 1, Math.max(6, barW * (b.val / 28) * p), 12, 6);
      ctx.fillStyle = b.col;
      ctx.fill();
      ctx.fillStyle = b.col;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.fillText(b.val.toFixed(1) + "L", barX + barW + 6, y + 10);
    });

    const ny = topY + chartH + 12;
    const nh = h - ny - 14;
    const showStar = !compact;
    const leftW = showStar ? fullW * 0.31 : 0;
    const rightX = showStar ? pad + leftW + 10 : pad;
    const rightW = showStar ? fullW - leftW - 10 : fullW;

    if (showStar) {
      drawRoundRect(ctx, pad, ny, leftW, nh, 10);
      ctx.fillStyle = "rgba(28, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = PALETTE.coral;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      drawWrappedText(ctx, "OVERLOADED STAR (26L/MP)", pad + 10, ny + 18, leftW - 20, 12, 2);

      const scx = pad + leftW / 2;
      const scy = ny + nh * 0.56;
      const rad = Math.min(leftW * 0.33, nh * 0.27);
      for (let k = 0; k < 12; k += 1) {
        const ang = (k / 12) * Math.PI * 2;
        const vx = scx + Math.cos(ang) * rad;
        const vy = scy + Math.sin(ang) * rad;
        ctx.strokeStyle = "rgba(255, 107, 107, 0.42)";
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(scx, scy);
        ctx.stroke();
        drawGlowCircle(ctx, vx, vy, 2.8, PALETTE.coral, 0.8);
      }
      drawGlowCircle(ctx, scx, scy, 10, PALETTE.coral, 1);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillText("1 MP", scx, scy + 3);
      ctx.fillStyle = "#fca5a5";
      ctx.font = '9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Accountability breaks", scx, ny + nh - 10, leftW - 12);
      ctx.textAlign = "left";
    }

    drawRoundRect(ctx, rightX, ny, rightW, nh, 10);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.emerald;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.emerald;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText("3-TIER NESTED CARRYING CAPACITY", rightX + 12, ny + 19, rightW - 24);

    const tiers = [
      ["TIER 1 · PANCHAYAT", "468,462 GPs intact", "Streets & commons", PALETTE.cyan],
      ["TIER 2 · ASSEMBLY (~2L)", "Local water & clinics", "Strict ±10% parity", PALETTE.gold],
      ["TIER 3 · PARLIAMENT (~10L)", "5 whole ACs nested", "1,430 seats (2026)", PALETTE.emerald],
    ];
    const cw = (rightW - 32) / 3;
    tiers.forEach(([hdr, l1, l2, col], i) => {
      const tx = rightX + 10 + i * (cw + 6);
      const ty = ny + 30;
      const th = nh - 40;
      const p = laggedStart(t, i + 1, 4, 0.16);
      drawRoundRect(ctx, tx, ty, cw, th, 7);
      ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
      ctx.fill();
      ctx.strokeStyle = p > 0.25 ? col : PALETTE.slate;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      drawWrappedText(ctx, hdr, tx + 7, ty + 16, cw - 14, 12, 2);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      drawWrappedText(ctx, l1, tx + 7, ty + 44, cw - 14, 13, 2);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '9.5px "Plus Jakarta Sans", sans-serif';
      drawWrappedText(ctx, l2, tx + 7, ty + 72, cw - 14, 12, 2);

      if (th > 145) {
        const vx = tx + cw / 2;
        const vy = ty + th * 0.68;
        const vr = Math.min(cw * 0.3, th * 0.17);
        if (i === 0) {
          for (let g = 0; g < 9; g += 1) {
            drawGlowCircle(ctx, vx + ((g % 3) - 1) * vr * 0.62, vy + (Math.floor(g / 3) - 1) * vr * 0.62, 3.2, col, 0.35 + 0.65 * p);
          }
        } else if (i === 1) {
          for (let k = 0; k < 5; k += 1) {
            const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
            const px = vx + Math.cos(ang) * vr * 0.72;
            const py = vy + Math.sin(ang) * vr * 0.72;
            ctx.strokeStyle = col + "66";
            ctx.beginPath();
            ctx.moveTo(vx, vy);
            ctx.lineTo(px, py);
            ctx.stroke();
            drawGlowCircle(ctx, px, py, 4.2, col, 0.4 + 0.6 * p);
          }
          drawGlowCircle(ctx, vx, vy, 5.2, PALETTE.ink, p);
        } else {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.fillStyle = col + "1c";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let k = 0; k < 5; k += 1) {
            const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
            const px = vx + Math.cos(ang) * vr;
            const py = vy + Math.sin(ang) * vr;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          for (let k = 0; k < 5; k += 1) {
            const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
            drawGlowCircle(ctx, vx + Math.cos(ang) * vr * 0.56, vy + Math.sin(ang) * vr * 0.56, 3.8, PALETTE.gold, p);
          }
          ctx.restore();
        }
      }
      if (i < 2) drawArrow(ctx, tx + cw, ty + th / 2, tx + cw + 6, ty + th / 2, PALETTE.gold, p, 1.8);
    });
  }

  function renderFirewall(ctx, w, h, t, elapsed, compact) {
    const pad = compact ? 12 : 18;
    const wallX = w * (compact ? 0.56 : 0.51);
    const outX = w * (compact ? 0.76 : 0.75);

    ctx.save();
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 2.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(wallX, 56);
    ctx.lineTo(wallX, h - 62);
    ctx.stroke();
    ctx.restore();
    drawPill(ctx, "CONSTITUTIONAL DATA FIREWALL", wallX, 44, PALETTE.coral, "center", w - 24);

    const rows = [
      { label: "Rule Debate: ±5% Parity (ML)", sub: "Veil of Ignorance -> Statewide", kind: "RULE" },
      { label: "HI / TA: Bridge & Hospital Fact", sub: "13 Languages -> Physical Edge", kind: "ACCEPT" },
      { label: "Votes / Party / Religion / Caste", sub: "HTTP 422 BLOCKED (100%)", kind: "BLOCK" },
      { label: "IT-Cell (678) & 5,000x Flood", sub: "Merged Idempotently -> 1x", kind: "DEDUPE" },
    ];
    const startY = 82;
    const availH = h - 146;
    const stepY = Math.min(118, Math.max(54, availH / rows.length));
    const offsetY = Math.max(0, (availH - stepY * rows.length) * 0.45);
    const boxW = Math.min(230, wallX - pad - 18);

    rows.forEach((row, idx) => {
      const y = startY + offsetY + idx * stepY + stepY * 0.4;
      const p = laggedStart(t, idx, rows.length, 0.22);
      const col =
        row.kind === "BLOCK"
          ? PALETTE.coral
          : row.kind === "DEDUPE"
            ? PALETTE.gold
            : row.kind === "RULE"
              ? PALETTE.cyan
              : PALETTE.emerald;

      const stopX = row.kind === "BLOCK" ? wallX - 14 : outX - 12;
      const curX = lerp(pad + boxW, stopX, smooth(p));

      if (row.kind === "DEDUPE") {
        for (let k = -2; k <= 2; k += 1) {
          ctx.save();
          ctx.strokeStyle = "rgba(244, 196, 48, 0.35)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(pad + boxW, y + k * 6);
          ctx.lineTo(wallX, y);
          ctx.stroke();
          ctx.restore();
        }
        drawArrow(ctx, wallX, y, Math.max(wallX, curX), y, col, clamp01((p - 0.3) / 0.7), 2.2);
      } else {
        drawArrow(ctx, pad + boxW + 2, y, curX, y, col, clamp01(p * 1.15), 2.1);
      }

      drawRoundRect(ctx, pad, y - 22, boxW, 44, 8);
      ctx.fillStyle = PALETTE.panelDeep;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(row.label, pad + 9, y - 5, boxW - 18);
      ctx.fillStyle = col;
      ctx.font = '9.5px "JetBrains Mono", monospace';
      ctx.fillText(row.sub, pad + 9, y + 12, boxW - 18);

      if (row.kind === "BLOCK" && p > 0.62) {
        drawGlowCircle(ctx, wallX - 5, y, 5 + 3 * Math.sin(elapsed * 5), PALETTE.coral, 0.85);
        drawPill(ctx, "HTTP 422", wallX + 10, y, PALETTE.coral, "left", w - wallX - 18);
      } else if (row.kind !== "BLOCK" && p > 0.72) {
        drawGlowCircle(ctx, outX - 10, y, 4.5, col, 1);
        const tag = row.kind === "DEDUPE" ? "1x SHA-256" : row.kind === "RULE" ? "RULE" : "VERIFIED";
        drawPill(ctx, tag, outX, y, col, "left", w - outX - 10);
      }
    });

    const v = state.activeCivic;
    const bCol = v.verdict === "BLOCK" ? PALETTE.coral : v.verdict === "DEDUPE" ? PALETTE.gold : v.verdict === "RULE" ? PALETTE.cyan : PALETTE.emerald;
    drawRoundRect(ctx, pad, h - 50, w - pad * 2, 36, 8);
    ctx.fillStyle = PALETTE.panelDeep;
    ctx.fill();
    ctx.strokeStyle = bCol;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = bCol;
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillText(`SANDBOX [${v.channel}] · ${v.hash}`, pad + 12, h - 28, w - pad * 2 - 24);
  }

  /* ==================== CHAPTER 8: ALL 36 STATES INDIA MAP & RECOM AUDIT ==================== */

  function renderAllIndia(ctx, w, h, t, elapsed, compact) {
    if (state.view3d && indiaOutline) {
      render3DGisView(ctx, w, h, 7, t);
      return;
    }
    const { mapRect, infoRect } = mapAndInfoRects(w, h, compact);

    drawRoundRect(ctx, mapRect.x, mapRect.y, mapRect.w, mapRect.h, 10);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.stroke();

    if (indiaOutline?.states?.length) {
      indiaOutline.states.forEach((st, idx) => {
        const p = laggedStart(t, idx, indiaOutline.states.length, 0.04);
        const isSel = st.slug === state.slug;
        const fill = isSel
          ? `rgba(244, 196, 48, ${0.32 + 0.1 * Math.sin(elapsed * 3)})`
          : st.esre_seats > 0
            ? "rgba(88, 196, 221, 0.24)"
            : "rgba(92, 214, 141, 0.17)";
        const stroke = isSel ? PALETTE.gold : st.esre_seats > 0 ? PALETTE.cyan : PALETTE.emerald;
        st.rings.forEach((ring) => {
          const pts = ring.map(([lon, lat]) => projectLonLat(lon, lat, indiaOutline.bbox, mapRect));
          drawPolygon(ctx, pts, fill, stroke, isSel ? 2.0 : 0.9, p);
          hitTargets.push({
            pts,
            kind: "state",
            slug: st.slug,
            title: `${st.name} (Click to load live maps)`,
            lines: [
              `2026 Est: ${st.approx_pc_2026} PCs · ${st.approx_ac_2026} ACs`,
              `Max AC Dev: ±${st.max_ac_dev_pct}% · District IoU: ${st.mean_district_iou}%`,
            ],
          });
        });
      });
    } else {
      statesList.forEach((st, idx) => {
        const p = laggedStart(t, idx, statesList.length, 0.04);
        const [px, py] = projectLonLat(st.centroid[0], st.centroid[1], [68, 6.5, 97.5, 37.2], mapRect);
        drawGlowCircle(ctx, px, py, st.slug === state.slug ? 6 : 3.5, st.slug === state.slug ? PALETTE.gold : PALETTE.emerald, p);
      });
    }

    drawPill(
      ctx,
      "CLICK ANY STATE TO GENERATE LIVE MAPS (36 / 36 VERIFIED)",
      mapRect.x + mapRect.w / 2,
      mapRect.y + mapRect.h - 14,
      PALETTE.gold,
      "center",
      mapRect.w - 16,
    );

    const curveH = Math.min(162, infoRect.h * 0.43);
    drawRoundRect(ctx, infoRect.x, infoRect.y, infoRect.w, curveH, 10);
    ctx.fillStyle = PALETTE.panelDeep;
    ctx.fill();
    ctx.strokeStyle = PALETTE.gridStrong;
    ctx.stroke();

    const baseLine = infoRect.y + curveH - 24;
    ctx.save();
    ctx.beginPath();
    const steps = 60;
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const z = lerp(-3.5, 4.5, u);
      const yVal = Math.exp(-0.5 * z * z);
      const px = infoRect.x + 14 + u * (infoRect.w - 28);
      const py = baseLine - yVal * Math.max(24, curveH - 64) * smooth(t);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.restore();

    const obsU = (3.1 - -3.5) / 8.0;
    const obsX = infoRect.x + 14 + obsU * (infoRect.w - 28);
    drawArrow(ctx, obsX, infoRect.y + 30, obsX, baseLine - 4, PALETTE.emerald, smooth(t), 2.2);
    drawPill(ctx, "COHESION (+1.45σ TO +3.71σ)", infoRect.x + infoRect.w - 8, infoRect.y + 18, PALETTE.emerald, "right", infoRect.w - 16);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '9.5px "JetBrains Mono", monospace';
    ctx.fillText("Neutral ReCom Ensemble Audit · Zero Packing", infoRect.x + 10, baseLine + 14, infoRect.w - 20);

    const cardY = infoRect.y + curveH + 10;
    const cardH = infoRect.h - curveH - 10;
    drawRoundRect(ctx, infoRect.x, cardY, infoRect.w, cardH, 10);
    ctx.fillStyle = PALETTE.panelDeep;
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText("ALL-INDIA OPEN DELIMITATION BENCHMARK", infoRect.x + 10, cardY + 18, infoRect.w - 20);

    const items = compact
      ? [
          "✓ 36 / 36 States & UTs · 673,820 units",
          "✓ 1.21B -> 1.43B pop · 1,430 Lok Sabha seats",
          "✓ 8 frontier seats · 0 adjacent SC PCs",
          "✓ 73.4%–100% district overlap · SHP export",
        ]
      : [
          "✓ 36 / 36 States & Union Territories solved",
          "✓ 673,820 villages, towns & municipal wards",
          "✓ 1.21B (2011) -> 1.43B (2026 · 1,430 PCs)",
          "✓ 8 auto-identified remote frontier seats",
          "✓ 0 adjacent SC Parliamentary pairs nationwide",
          "✓ 73.4%–100% district overlap · SHP export",
        ];
    const rowStep = Math.min(26, Math.max(15, (cardH - 30) / items.length));
    items.forEach((line, i) => {
      const p = laggedStart(t, i, items.length, 0.14);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = i >= items.length - 2 ? PALETTE.cyan : PALETTE.emerald;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(line, infoRect.x + 10, cardY + 35 + i * rowStep, infoRect.w - 20);
      ctx.restore();
    });
  }

  /* ==================== MAIN RENDER ENTRYPOINT ==================== */

  function render(ctx, { w, h, actIndex, t, elapsed }) {
    state.actIndex = actIndex;
    hitTargets = [];
    const compact = w < 540;
    const can3d = actIndex === 3 || actIndex === 4 || actIndex === 5 || (actIndex === 7 && Boolean(indiaOutline));

    if (view3dBtn) {
      view3dBtn.hidden = !can3d;
      view3dBtn.textContent = state.view3d ? "View 2D Vector" : "View 3D Relief";
    }
    if (dragHintEl) dragHintEl.hidden = !(can3d && state.view3d);

    drawBackgroundGrid(ctx, w, h, 34);

    // Chapters 2 & 3 (Una mode) draw their own crisp cartographic register header
    const hasOwnRegister = actIndex === 1 || (actIndex === 2 && state.ch3Mode === "una");
    if (!hasOwnRegister) {
      const topBanner =
        actIndex === 0 || actIndex === 2 || actIndex === 6
          ? `INDIA OPEN DELIMITATION · ${state.bundle.name.toUpperCase()} · OPEN RULES TO VERIFIABLE MAPS`
          : loadingSlug
            ? `LOADING VERIFIED MAP FOR ${stateBySlug.get(loadingSlug)?.name.toUpperCase() || loadingSlug}…`
            : `LIVE 36-STATE MAP BUILDER · ${state.bundle.name.toUpperCase()} (${state.bundle.assembly_seats} ACs -> ${state.bundle.parliament_seats} PCs)`;
      drawPill(ctx, topBanner, 14, 20, loadingSlug ? PALETTE.gold : PALETTE.cyan, "left", w - (can3d ? 148 : 28));
    }

    if (actIndex === 0) return renderOpenTrust(ctx, w, h, t, compact);
    if (actIndex === 1) return renderUnaScene(ctx, w, h, t, false);
    if (actIndex === 2) {
      return state.ch3Mode === "una" ? renderUnaScene(ctx, w, h, t, true) : renderValleyCatchment(ctx, w, h, t, compact);
    }
    if (actIndex === 3) return renderFourGateProof(ctx, w, h, t, elapsed, compact);
    if (actIndex === 4) return renderAssemblyDraw(ctx, w, h, t, compact);
    if (actIndex === 5) return renderLokSabhaSeal(ctx, w, h, t, compact);
    if (actIndex === 6) {
      return state.ch7Mode === "scale" ? renderCarryingCapacity(ctx, w, h, t, compact) : renderFirewall(ctx, w, h, t, elapsed, compact);
    }
    return renderAllIndia(ctx, w, h, t, elapsed, compact);
  }

  /* ==================== SANDBOX UI ==================== */

  function syncStateSwitcherUI() {
    if (stateSelectEl && stateSelectEl.value !== state.slug) stateSelectEl.value = state.slug;
    if (quickPillsEl) {
      quickPillsEl.querySelectorAll("button").forEach((b) => {
        b.classList.toggle("active", b.dataset.slug === state.slug);
      });
    }
    if (stateKvEl) {
      const s = stateBySlug.get(state.slug) || statesList[0];
      stateKvEl.innerHTML = `
        <div class="kv-box"><span class="kv-k">2026 / 2011 Pop.</span><span class="kv-v">${(s.pop_2026 / 1e6).toFixed(1)}M / ${(s.pop_2011 / 1e6).toFixed(1)}M</span></div>
        <div class="kv-box"><span class="kv-k">2026 Est. AC / PC</span><span class="kv-v">${s.approx_ac_2026} / ${s.approx_pc_2026}</span></div>
        <div class="kv-box"><span class="kv-k">Max AC / PC Dev</span><span class="kv-v">±${s.max_ac_dev_pct}% / ±${s.max_pc_dev_pct}%</span></div>
        <div class="kv-box"><span class="kv-k">District IoU · ESRE</span><span class="kv-v">${s.mean_district_iou}% · ${s.esre_seats} ESRE</span></div>
      `;
    }
  }

  function renderChapterControls() {
    if (!chapterPanelEl) return;
    const i = state.actIndex;
    const b = state.bundle;
    chapterPanelEl.innerHTML = "";

    // Ch 1: Open Rules
    if (i === 0) {
      chapterPanelEl.innerHTML = `
        <div class="sandbox-label"><span>Cryptographic Seal Inspector</span><span>Chapter 1</span></div>
        <div class="outcome" role="status">
          <strong>${b.name} · Deterministic SHA-256</strong>
          Public rules + hashed Census geography + open solver produce one identical map on any computer.
        </div>
        <details class="bound-details">
          <summary>View full SHA-256 fingerprint</summary>
          <p><code style="overflow-wrap:anywhere">${b.frozen_sha256}</code></p>
        </details>
      `;
      return;
    }

    // Ch 2: Real Una Villages (Codex Ch 1 preserved!)
    if (i === 1) {
      const lbl = document.createElement("div");
      lbl.className = "sandbox-label";
      lbl.innerHTML = `<span>Select a Village · Una, HP</span><span>Chapter 2</span>`;
      chapterPanelEl.appendChild(lbl);
      if (!unaData) {
        const msg = document.createElement("div");
        msg.className = "outcome";
        msg.textContent = "Loading 18 real Census villages from Una district…";
        chapterPanelEl.appendChild(msg);
        return;
      }
      const villages = unaData.local.units;
      const sel = document.createElement("select");
      sel.className = "sandbox-select";
      sel.setAttribute("aria-label", "Select a village in Una district");
      villages.forEach((u, idx) => sel.add(new Option(`${u.name} (${fmtIN(u.population)})`, idx, false, idx === state.unaVillage)));
      sel.addEventListener("change", () => {
        api?.pause();
        state.unaVillage = sel.selectedIndex;
        api?.seek(1);
        renderChapterControls();
      });
      chapterPanelEl.appendChild(sel);

      const u = villages[state.unaVillage];
      const out = document.createElement("div");
      out.className = "outcome";
      out.innerHTML = `<strong>${u.name} · ${fmtIN(u.population)} residents</strong>Whole 2011 Census village unit. Click any village on the map or pick above to inspect it.`;
      chapterPanelEl.appendChild(out);
      return;
    }

    // Ch 3: Village Links & Cut (Codex Ch 2 default + Coase–Hidalgo toggle!)
    if (i === 2) {
      const lbl = document.createElement("div");
      lbl.className = "sandbox-label";
      lbl.innerHTML = `<span>Links &amp; Civic Link Cost</span><span>Chapter 3</span>`;
      chapterPanelEl.appendChild(lbl);

      const modeRow = document.createElement("div");
      modeRow.className = "pill-row";
      [
        ["una", "Real Una Links (18)"],
        ["valley", "Coase–Hidalgo Morph"],
      ].forEach(([mode, text]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `toggle-pill${state.ch3Mode === mode ? " active" : ""}`;
        btn.textContent = text;
        btn.addEventListener("click", () => {
          api?.pause();
          state.ch3Mode = mode;
          renderChapterControls();
          api?.redraw();
        });
        modeRow.appendChild(btn);
      });
      chapterPanelEl.appendChild(modeRow);

      if (state.ch3Mode === "una") {
        const linkRow = document.createElement("div");
        linkRow.className = "pill-row";
        linkRow.style.marginTop = "8px";
        ["All links", "Within seats", "Across boundary"].forEach((txt, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `toggle-pill${state.unaLinks === idx ? " active" : ""}`;
          btn.textContent = txt;
          btn.addEventListener("click", () => {
            api?.pause();
            state.unaLinks = idx;
            api?.seek(idx === 0 ? 0.35 : 1);
            renderChapterControls();
          });
          linkRow.appendChild(btn);
        });
        chapterPanelEl.appendChild(linkRow);

        const out = document.createElement("div");
        out.className = "outcome";
        if (unaData) {
          const [first, second] = unaData.local.focus.map((idx) => unaData.local.units[idx].name);
          const msgs = [
            ["All links", `A dashed gold line marks the unbridged river barrier between ${first} and ${second}.`],
            ["Inside seats", "Both villages on each line belong to the same proposed Assembly constituency."],
            ["Across the boundary", "Each line connects neighbouring villages placed in different Assembly constituencies."],
          ];
          const [hText, bodyText] = msgs[state.unaLinks];
          out.innerHTML = `<strong>${hText}</strong>${bodyText}`;
        } else {
          out.textContent = "Loading real Una village links…";
        }
        chapterPanelEl.appendChild(out);
      } else {
        const rangeWrap = document.createElement("label");
        rangeWrap.className = "story-slider";
        rangeWrap.style.marginTop = "10px";
        const val = state.manualMorph !== null ? Math.round(state.manualMorph * 100) : 78;
        rangeWrap.innerHTML = `Boundary Rule Morph <b>${val}%</b><input type="range" min="0" max="100" value="${val}" aria-label="Morph between arbitrary border and organic catchment">`;
        const inp = rangeWrap.querySelector("input");
        const outEl = rangeWrap.querySelector("b");
        inp.addEventListener("input", () => {
          api?.pause();
          state.manualMorph = Number(inp.value) / 100;
          outEl.textContent = `${inp.value}%`;
          api?.redraw();
        });
        chapterPanelEl.appendChild(rangeWrap);

        const layersRow = document.createElement("div");
        layersRow.className = "pill-row";
        layersRow.style.marginTop = "8px";
        [
          ["Rivers & Canals", "showRivers"],
          ["Gram Panchayats", "showPanchayats"],
          ["Mandis & Clinics", "showMarketHubs"],
        ].forEach(([labelText, key]) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `toggle-pill${state[key] ? " active" : ""}`;
          btn.textContent = labelText;
          btn.addEventListener("click", () => {
            state[key] = !state[key];
            btn.classList.toggle("active", state[key]);
            api?.redraw();
          });
          layersRow.appendChild(btn);
        });
        chapterPanelEl.appendChild(layersRow);
      }
      return;
    }

    // Ch 4: 4-Gate Isolation Proof (All 36 States)
    if (i === 3) {
      const lbl = document.createElement("div");
      lbl.className = "sandbox-label";
      lbl.innerHTML = `<span>4-Gate ESRE Inspector · ${b.name}</span><span>Chapter 4</span>`;
      chapterPanelEl.appendChild(lbl);

      const sel = document.createElement("select");
      sel.className = "sandbox-select";
      sel.setAttribute("aria-label", "Select district to audit against 4 physical gates");
      const sortedEsre = [...b.esre_audit].sort((a, c) => Number(c.certified) - Number(a.certified) || a.name.localeCompare(c.name));
      sortedEsre.forEach((row) => {
        sel.add(new Option(`${row.name}${row.certified ? " ★ Frontier" : ""}`, row.id, false, row.id === state.selectedEsreId));
      });
      sel.addEventListener("change", () => {
        api?.pause();
        state.selectedEsreId = sel.value;
        api?.seek(0.95);
        renderChapterControls();
      });
      chapterPanelEl.appendChild(sel);

      const pillRow = document.createElement("div");
      pillRow.className = "pill-row";
      pillRow.style.marginTop = "8px";
      sortedEsre.slice(0, 4).forEach((row) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `toggle-pill${row.id === state.selectedEsreId ? " active" : ""}`;
        btn.textContent = `${row.name}${row.certified ? " ★" : ""}`;
        btn.addEventListener("click", () => {
          api?.pause();
          state.selectedEsreId = row.id;
          api?.seek(0.95);
          renderChapterControls();
        });
        pillRow.appendChild(btn);
      });
      chapterPanelEl.appendChild(pillRow);

      const attackRow = document.createElement("div");
      attackRow.className = "pill-row";
      attackRow.style.marginTop = "8px";
      const attackBtn = document.createElement("button");
      attackBtn.type = "button";
      attackBtn.className = `toggle-pill danger${state.pocketDistrictAttack ? " active" : ""}`;
      attackBtn.textContent = state.pocketDistrictAttack ? "Pocket-District Attack: BLOCKED" : "Test Pocket-District Attack";
      attackBtn.addEventListener("click", () => {
        api?.pause();
        state.pocketDistrictAttack = !state.pocketDistrictAttack;
        renderChapterControls();
        api?.redraw();
      });
      attackRow.appendChild(attackBtn);
      chapterPanelEl.appendChild(attackRow);
      return;
    }

    // Ch 5: Assembly Seat Drawing (Codex Ch 3 + All 36 States!)
    if (i === 4) {
      const lbl = document.createElement("div");
      lbl.className = "sandbox-label";
      lbl.innerHTML = `<span>Assembly Drawing · ${b.name}</span><span>Chapter 5</span>`;
      chapterPanelEl.appendChild(lbl);

      const stageRow = document.createElement("div");
      stageRow.className = "pill-row";
      [
        ["Districts", 0],
        ["Drawing seats", 0.42],
        ["Finished map", 1],
      ].forEach(([txt, frac]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toggle-pill";
        btn.textContent = txt;
        btn.addEventListener("click", () => {
          api?.pause();
          api?.seek(frac);
        });
        stageRow.appendChild(btn);
      });
      chapterPanelEl.appendChild(stageRow);

      const layerRow = document.createElement("div");
      layerRow.className = "pill-row";
      layerRow.style.marginTop = "8px";
      const hubBtn = document.createElement("button");
      hubBtn.type = "button";
      hubBtn.className = `toggle-pill${state.showMarketHubs ? " active" : ""}`;
      hubBtn.textContent = `Market Hubs: ${state.showMarketHubs ? "ON" : "OFF"}`;
      hubBtn.addEventListener("click", () => {
        state.showMarketHubs = !state.showMarketHubs;
        renderChapterControls();
        api?.redraw();
      });
      const rivBtn = document.createElement("button");
      rivBtn.type = "button";
      rivBtn.className = `toggle-pill${state.showRivers ? " active" : ""}`;
      rivBtn.textContent = `CWC Rivers: ${state.showRivers ? "ON" : "OFF"}`;
      rivBtn.addEventListener("click", () => {
        state.showRivers = !state.showRivers;
        renderChapterControls();
        api?.redraw();
      });
      layerRow.append(hubBtn, rivBtn);
      chapterPanelEl.appendChild(layerRow);

      const out = document.createElement("div");
      out.className = "outcome";
      if (state.lastSelectedAc) {
        const ac = state.lastSelectedAc;
        out.innerHTML = `<strong>${ac.name} (${ac.district})</strong>${fmtIN(ac.pop)} residents (${ac.dev_pct >= 0 ? "+" : ""}${ac.dev_pct}% from target) · ${ac.category}${ac.women ? " · Women 1/3" : ""}.`;
      } else {
        out.innerHTML = `<strong>${b.assembly_seats} Assembly seats generated (±${b.max_ac_dev_pct}%)</strong>Switch any state above to watch districts dissolve into its verified Assembly boundaries.`;
      }
      chapterPanelEl.appendChild(out);
      return;
    }

    // Ch 6: Lok Sabha Grouping & Post-Freeze Seal (Codex Ch 4 + All 36 States + Reservations!)
    if (i === 5) {
      const lbl = document.createElement("div");
      lbl.className = "sandbox-label";
      lbl.innerHTML = `<span>Lok Sabha Grouping &amp; Seal · ${b.name}</span><span>Chapter 6</span>`;
      chapterPanelEl.appendChild(lbl);

      const phaseRow = document.createElement("div");
      phaseRow.className = "pill-row";
      phaseRow.style.marginBottom = "8px";
      [
        ["1. Group Whole ACs", 0.44],
        ["2. Post-Freeze Reservations", 0.96],
      ].forEach(([txt, targetT]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toggle-pill";
        btn.textContent = txt;
        btn.addEventListener("click", () => {
          api?.pause();
          api?.seek(targetT);
        });
        phaseRow.appendChild(btn);
      });
      chapterPanelEl.appendChild(phaseRow);

      const sel = document.createElement("select");
      sel.className = "sandbox-select";
      sel.setAttribute("aria-label", "Inspect a Lok Sabha seat");
      sel.add(new Option(`All ${b.parliament_seats} Lok Sabha seats`, "", false, !state.selectedPcId));
      b.parliament.forEach((pc) => {
        sel.add(new Option(`${pc.name} (${pc.ac_count} ACs · ${pc.category})`, pc.id, false, pc.id === state.selectedPcId));
      });
      sel.addEventListener("change", () => {
        api?.pause();
        state.selectedPcId = sel.value;
        api?.seek(0.96);
        renderChapterControls();
      });
      chapterPanelEl.appendChild(sel);

      const pc = b.parliament.find((p) => p.id === state.selectedPcId);
      const out = document.createElement("div");
      out.className = "outcome";
      out.innerHTML = pc
        ? `<strong>${pc.name} · ${pc.ac_count} whole ACs</strong>${fmtIN(pc.pop)} residents (${pc.dev_pct >= 0 ? "+" : ""}${pc.dev_pct}%) · Reserved: ${pc.category}${pc.women ? " · Women 1/3" : ""}.`
        : `<strong>${b.assembly_seats} whole ACs -> ${b.parliament_seats} Lok Sabha seats</strong>SHA-256 locks borders before SC/ST/Women reservations unlock. Adjacent SC PCs nationwide: 0 / 36.`;
      chapterPanelEl.appendChild(out);

      const det = document.createElement("details");
      det.className = "bound-details";
      det.innerHTML = `<summary>View map SHA-256 fingerprint</summary><p><code style="overflow-wrap:anywhere">${b.frozen_sha256}</code></p>`;
      chapterPanelEl.appendChild(det);
      return;
    }

    // Ch 7: Scale (Carrying Capacity) & 13-Language Firewall
    if (i === 6) {
      const lbl = document.createElement("div");
      lbl.className = "sandbox-label";
      lbl.innerHTML = `<span>Scale &amp; Public Safeguards</span><span>Chapter 7</span>`;
      chapterPanelEl.appendChild(lbl);

      const modeRow = document.createElement("div");
      modeRow.className = "pill-row";
      modeRow.style.marginBottom = "8px";
      [
        ["scale", "Carrying Capacity (1,430)"],
        ["firewall", "13-Language Firewall"],
      ].forEach(([mode, txt]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `toggle-pill${state.ch7Mode === mode ? " active" : ""}`;
        btn.textContent = txt;
        btn.addEventListener("click", () => {
          api?.pause();
          state.ch7Mode = mode;
          renderChapterControls();
          api?.redraw();
        });
        modeRow.appendChild(btn);
      });
      chapterPanelEl.appendChild(modeRow);

      if (state.ch7Mode === "scale") {
        const s = stateBySlug.get(state.slug) || statesList[0];
        const out = document.createElement("div");
        out.className = "outcome";
        out.innerHTML = `<strong>${s.name}: ${s.current_pc} current -> ${s.proposed_pc_2011} (2011) -> ${s.approx_pc_2026} PCs (2026)</strong>Assembly scales from ${s.current_ac} to ${s.proposed_ac_2011} (2011) and ~${s.approx_ac_2026} (2026), keeping 5 whole ACs inside each Lok Sabha seat.`;
        chapterPanelEl.appendChild(out);
      } else {
        const presetsEl = document.createElement("div");
        presetsEl.className = "pill-row";
        presetsEl.style.marginBottom = "8px";
        const inputEl = document.createElement("textarea");
        inputEl.className = "sandbox-textarea";
        inputEl.setAttribute("aria-label", "Civic submission text in 13 Indian languages or English");
        const resultEl = document.createElement("div");
        resultEl.className = "status-banner pass";
        resultEl.style.marginTop = "8px";

        const updateFw = (obj) => {
          state.activeCivic = obj;
          resultEl.className = `status-banner ${obj.verdict === "BLOCK" ? "block" : obj.verdict === "DEDUPE" ? "warn" : "pass"}`;
          resultEl.innerHTML = `<strong>${obj.channel}</strong><br>${obj.reason}`;
          api?.redraw();
        };

        CIVIC_PRESETS.forEach((p) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `toggle-pill${state.activeCivic.id === p.id ? " active" : ""}${p.verdict === "BLOCK" ? " danger" : ""}`;
          btn.textContent = p.label;
          btn.addEventListener("click", () => {
            api?.pause();
            presetsEl.querySelectorAll(".toggle-pill").forEach((el) => el.classList.remove("active"));
            btn.classList.add("active");
            inputEl.value = p.text;
            state.customCivicText = p.text;
            updateFw(p);
            api?.seek(0.92);
          });
          presetsEl.appendChild(btn);
        });
        inputEl.value = state.customCivicText;
        inputEl.addEventListener("focus", () => api?.pause());
        inputEl.addEventListener("input", () => {
          api?.pause();
          state.customCivicText = inputEl.value;
          presetsEl.querySelectorAll(".toggle-pill").forEach((el) => el.classList.remove("active"));
          const res = classifyCivicText(inputEl.value);
          updateFw({ ...res, text: inputEl.value });
          api?.seek(0.92);
        });
        chapterPanelEl.append(presetsEl, inputEl, resultEl);
        updateFw(state.activeCivic);
      }
      return;
    }

    // Ch 8: All 36 States & Neutral ReCom Audit
    chapterPanelEl.innerHTML = `
      <div class="sandbox-label"><span>All-India 36-State Workbench</span><span>Chapter 8</span></div>
      <div class="outcome" role="status">
        <strong>Active: ${b.name} (${b.assembly_seats} ACs -> ${b.parliament_seats} PCs)</strong>
        Click any of India's 36 States &amp; UTs on the map to generate its districts, Assembly seats, and Parliamentary nesting in Chapters 4–6.
      </div>
      <div class="pill-row" style="margin-top:8px">
        <button type="button" class="toggle-pill active" id="bound-jump-ac">Watch ${b.name} ACs Draw →</button>
        <a class="mini-link" href="${PORTAL_URL}/state/${b.slug}" target="_blank" rel="noopener noreferrer">Open ${b.name} portal ↗</a>
      </div>
    `;
    chapterPanelEl.querySelector("#bound-jump-ac")?.addEventListener("click", () => {
      api?.goToAct(4);
    });
  }

  function buildSandbox(container, controls) {
    api = controls;
    ensureOutline();
    ensureUnaData();
    loadStateBundle("himachal").then((full) => {
      if (state.slug === "himachal") {
        state.bundle = full;
        renderChapterControls();
        api?.redraw();
      }
    }).catch(() => {});

    unsub3d = onPortfolio3DReady(() => {
      if (state.view3d) api?.redraw();
    });

    tooltipEl = document.createElement("div");
    tooltipEl.className = "bound-tooltip";
    tooltipEl.hidden = true;
    tooltipEl.setAttribute("role", "status");

    view3dBtn = document.createElement("button");
    view3dBtn.type = "button";
    view3dBtn.className = "view-switch";
    view3dBtn.hidden = true;
    view3dBtn.textContent = "View 3D Relief";
    view3dBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.view3d = !state.view3d;
      state.yaw = -0.22;
      state.pitch = 0.72;
      hideTooltip();
      api?.redraw();
    });

    dragHintEl = document.createElement("span");
    dragHintEl.className = "turn-hint";
    dragHintEl.textContent = "Drag to rotate";
    dragHintEl.hidden = true;

    api.wrap.append(tooltipEl, view3dBtn, dragHintEl);

    const getPos = (e) => {
      const rect = api.wrap.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    const onPointerDown = (e) => {
      if (e.target === view3dBtn) return;
      dragMoved = false;
      if (!state.view3d) return;
      drag = [e.clientX, e.clientY, state.yaw, state.pitch];
    };

    const onPointerMove = (e) => {
      if (drag && state.view3d) {
        if (Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 4) dragMoved = true;
        if (dragMoved) {
          state.yaw = Math.max(-1.05, Math.min(1.05, drag[2] - (e.clientX - drag[0]) * 0.0055));
          state.pitch = Math.max(0.32, Math.min(1.42, drag[3] + (e.clientY - drag[1]) * 0.0055));
          api?.redraw();
        }
        return;
      }
      if (state.view3d || !hitTargets.length) {
        hideTooltip();
        return;
      }
      const [px, py] = getPos(e);
      let hit = null;
      for (let k = hitTargets.length - 1; k >= 0; k -= 1) {
        if (pointInRing(px, py, hitTargets[k].pts)) {
          hit = hitTargets[k];
          break;
        }
      }
      api.wrap.classList.toggle("pick-region", Boolean(hit));
      if (hit) showTooltip(px, py, hit.title, hit.lines);
      else hideTooltip();
    };

    const onPointerUp = () => {
      drag = null;
    };

    const onPointerLeave = () => {
      drag = null;
      api.wrap.classList.remove("pick-region");
      hideTooltip();
    };

    const onClick = (e) => {
      if (e.target === view3dBtn || dragMoved) return;
      const [px, py] = getPos(e);
      if (state.view3d) {
        if (state.actIndex === 3) {
          const hitId = pickCachedGIS(`bound3d:dist:${state.bundle.slug}`, px, py);
          if (hitId) {
            state.selectedEsreId = hitId;
            renderChapterControls();
            api?.redraw();
          }
        } else if (state.actIndex === 4) {
          const hitId = pickCachedGIS(`bound3d:ac:${state.bundle.slug}`, px, py);
          const ac = state.bundle.assembly.find((a) => a.id === hitId);
          if (ac) {
            state.lastSelectedAc = ac;
            renderChapterControls();
            api?.redraw();
          }
        } else if (state.actIndex === 5) {
          const hitId = pickCachedGIS(`bound3d:pc:${state.bundle.slug}`, px, py);
          if (hitId) {
            state.selectedPcId = state.selectedPcId === hitId ? "" : hitId;
            renderChapterControls();
            api?.redraw();
          }
        } else if (state.actIndex === 7) {
          const hitSlug = pickCachedGIS("bound3d:india36", px, py);
          if (hitSlug) selectState(hitSlug, { animateMap: true });
        }
        return;
      }

      for (let k = hitTargets.length - 1; k >= 0; k -= 1) {
        const hit = hitTargets[k];
        if (!pointInRing(px, py, hit.pts)) continue;
        api?.pause();
        if (hit.kind === "district" && hit.id) {
          state.selectedEsreId = hit.id;
          renderChapterControls();
          api?.redraw();
        } else if (hit.kind === "ac" && hit.item) {
          state.lastSelectedAc = hit.item;
          renderChapterControls();
          api?.redraw();
        } else if (hit.kind === "pc" && hit.id) {
          state.selectedPcId = state.selectedPcId === hit.id ? "" : hit.id;
          renderChapterControls();
          api?.redraw();
        } else if (hit.kind === "state" && hit.slug) {
          selectState(hit.slug, { animateMap: false });
        } else if (hit.kind === "una-village") {
          state.unaVillage = hit.index;
          renderChapterControls();
          api?.redraw();
        }
        break;
      }
    };

    api.wrap.onpointerdown = onPointerDown;
    api.wrap.onpointermove = onPointerMove;
    api.wrap.onpointerup = onPointerUp;
    api.wrap.onpointercancel = onPointerUp;
    api.wrap.onpointerleave = onPointerLeave;
    api.wrap.onclick = onClick;

    // 1. Persistent 36-State Live Map Switcher
    const stateGroup = document.createElement("div");
    stateGroup.className = "sandbox-group";
    stateGroup.innerHTML = `
      <div class="sandbox-label"><span>36-State Live Map Switcher</span><span>100% India</span></div>
      <select class="sandbox-select" id="bound-state-select" aria-label="Select any of India's 36 States or Union Territories"></select>
      <div class="pill-row" id="bound-quick-states" style="margin-top:8px"></div>
      <div class="kv-grid" id="bound-state-kv" style="margin-top:8px"></div>
    `;
    stateSelectEl = stateGroup.querySelector("#bound-state-select");
    quickPillsEl = stateGroup.querySelector("#bound-quick-states");
    stateKvEl = stateGroup.querySelector("#bound-state-kv");

    statesList.forEach((s) => {
      stateSelectEl.add(
        new Option(`${s.name} (${s.approx_pc_2026} PC in 2026 · ${s.proposed_pc_2011} PC 2011)`, s.slug, false, s.slug === state.slug),
      );
    });
    stateSelectEl.addEventListener("change", () => {
      selectState(stateSelectEl.value, { animateMap: true });
    });

    QUICK_STATES.forEach(([slug, shortLabel]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.slug = slug;
      btn.className = `toggle-pill${slug === state.slug ? " active" : ""}`;
      btn.textContent = shortLabel;
      btn.addEventListener("click", () => {
        selectState(slug, { animateMap: true });
        if (state.actIndex < 3) api?.goToAct(4);
      });
      quickPillsEl.appendChild(btn);
    });

    container.appendChild(stateGroup);

    // 2. Dynamic chapter controls
    chapterPanelEl = document.createElement("div");
    chapterPanelEl.className = "sandbox-group";
    container.appendChild(chapterPanelEl);

    syncStateSwitcherUI();
    try {
      const handoffSlug = sessionStorage.getItem("delim-active-state");
      if (handoffSlug && handoffSlug !== state.slug && stateBySlug.has(handoffSlug)) {
        selectState(handoffSlug, { animateMap: false });
      }
    } catch (_err) {}
  }

  return {
    id: "boundaries",
    responsive: true,
    preview: 0.92,
    title: "India Open Delimitation — How We Draw Boundaries (All 36 States)",
    subtitle: "From open rules and whole villages to live verified Assembly and Lok Sabha maps across all 36 States & Union Territories.",
    links: [
      { label: "Live 36-State Portal ↗", url: PORTAL_URL },
      { label: "Open Active State in GeoLibre GIS", url: "#geolibre", geolibrePreset: "delim-state" },
      { label: "Boundary solver ↗", url: `${SOURCE_URL}/solver_ac.py` },
      { label: "GitHub (AGPL-3.0) ↗", url: PROJECT_URL },
      { label: "SocArXiv Paper ↗", url: "https://osf.io/preprints/socarxiv/utwg3_v1" },
      { label: "Launch Fair Seats App", url: "./wasm/delimitation_link_cost.html", marimoSlug: "delimitation_link_cost" },
    ],
    acts,
    render,
    buildSandbox,
    onAct(i) {
      state.actIndex = i;
      state.manualMorph = null;
      hideTooltip();
      renderChapterControls();
    },
    onSeek() {
      if (state.actIndex === 2) state.manualMorph = null;
    },
    unmount() {
      if (unsub3d) {
        unsub3d();
        unsub3d = null;
      }
      if (api?.wrap) {
        api.wrap.onpointerdown = null;
        api.wrap.onpointermove = null;
        api.wrap.onpointerup = null;
        api.wrap.onpointercancel = null;
        api.wrap.onpointerleave = null;
        api.wrap.onclick = null;
        api.wrap.classList.remove("pick-region");
      }
      tooltipEl?.remove();
      view3dBtn?.remove();
      dragHintEl?.remove();
      tooltipEl = null;
      view3dBtn = null;
      dragHintEl = null;
      drag = null;
      state.view3d = false;
    },
  };
}
