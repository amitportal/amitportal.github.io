/**
 * Seven lightweight Retina HTML5 Canvas animations for the
 * "Expanded Human Rights & Emancipation by Design" section:
 *   0. preamble      — Living Rights Horizon (Collective Capacity -> Guaranteed Rights)
 *   1. ertm          — Expanded Right to Movement (Cooperative Fleet + Faraday Cable Pods)
 *   2. erti          — Expanded Right to Information (Unshuttable People's Mesh + 4-Layer Commons)
 *   3. ertf          — Expanded Right to Food (Poly-Nodal Farm-Loops -> Kitchens -> Cable Delivery)
 *   4. ertv          — Expanded Right to Vote (Quadratic Voice Credits + Sangam Personhood Graph)
 *   5. mechanism     — Self-Assessed Mechanism Design (NYAY & Differential Land Tax Equilibrium)
 *   6. feminist-dpi  — Structural Feminist Platform (Pinjra Tod + Decision Power Index)
 */

import {
  PALETTE,
  clamp01,
  drawArrow,
  drawGlowCircle,
  drawGrid,
  drawPill,
  drawRoundRect,
  lerp,
  smooth,
} from "./stage-engine.js";

function drawPreamble(ctx, w, h, t) {
  drawGrid(ctx, w, h, 28);
  const cx = w * 0.5;
  const cy = h * 0.53;
  const maxR = Math.min(w * 0.34, h * 0.39);
  const staticR = maxR * 0.37;

  // Smooth breathing expansion of collective human capability
  const wave = 0.5 - 0.5 * Math.cos(t * 0.65);
  const dynamicR = lerp(staticR * 1.25, maxR, 0.25 + 0.75 * wave);

  // Expanding capability ripples (Knowledge, Technology, Social Organization)
  const capSpecs = [
    { label: "Knowledge", color: PALETTE.cyan, phase: 0.0 },
    { label: "Technology", color: PALETTE.violet, phase: 0.33 },
    { label: "Social Organization", color: PALETTE.emerald, phase: 0.66 },
  ];

  capSpecs.forEach((cap) => {
    const p = (t * 0.22 + cap.phase) % 1;
    const r = lerp(staticR * 0.55, dynamicR, p);
    const alpha = (1 - p) * 0.42;
    ctx.save();
    ctx.strokeStyle = cap.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Filled Living Rights disk (dynamic potential realized for all)
  const grad = ctx.createRadialGradient(cx, cy, staticR * 0.4, cx, cy, dynamicR);
  grad.addColorStop(0, "rgba(244, 196, 48, 0.14)");
  grad.addColorStop(0.65, "rgba(92, 214, 141, 0.13)");
  grad.addColorStop(1, "rgba(88, 196, 221, 0.04)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, dynamicR, 0, Math.PI * 2);
  ctx.fill();

  // Outer living guaranteed-rights frontier ring
  ctx.save();
  ctx.strokeStyle = PALETTE.emerald;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, dynamicR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Static 1948 UDHR dashed ring (floor, never ceiling)
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, staticR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Radial arrows showing capability pushing the floor outward
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2 + t * 0.12;
    const x1 = cx + Math.cos(ang) * (staticR + 4);
    const y1 = cy + Math.sin(ang) * (staticR + 4);
    const x2 = cx + Math.cos(ang) * (dynamicR - 6);
    const y2 = cy + Math.sin(ang) * (dynamicR - 6);
    drawArrow(ctx, x1, y1, x2, y2, PALETTE.gold, 0.9, 1.3);
  }

  // Citizen nodes evenly distributed along the expanding universal horizon
  const count = 12;
  for (let i = 0; i < count; i += 1) {
    const ang = (i / count) * Math.PI * 2 - t * 0.18;
    const nx = cx + Math.cos(ang) * dynamicR;
    const ny = cy + Math.sin(ang) * dynamicR;
    const col = i % 3 === 0 ? PALETTE.cyan : i % 3 === 1 ? PALETTE.gold : PALETTE.emerald;
    drawGlowCircle(ctx, nx, ny, 3.6, col, 0.95);
  }

  // Center humanity core
  drawGlowCircle(ctx, cx, cy, 6, PALETTE.gold, 1);

  // Labels inside stage
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("1948 STATIC FLOOR", cx, cy - staticR + 14);

  ctx.fillStyle = PALETTE.emerald;
  ctx.font = '700 10.5px "JetBrains Mono", monospace';
  ctx.fillText("LIVING GUARANTEED RIGHTS FOR ALL", cx, Math.max(40, cy - dynamicR - 10));

  // Corner pills (compact on narrow viewports)
  if (w >= 460) {
    drawPill(ctx, "LIVING RIGHTS HORIZON", 12, 18, PALETTE.gold, "left");
    drawPill(ctx, "Capacity ↑  ⇒  Rights Floor ↑", w - 12, 18, PALETTE.emerald, "right");
  } else {
    drawPill(ctx, "Capacity ↑ ⇒ Rights Floor ↑", cx, 18, PALETTE.emerald, "center");
  }

  // Bottom capability legend
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  const legendY = h - 10;
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText("● Knowledge", w * 0.22, legendY);
  ctx.fillStyle = PALETTE.violet;
  ctx.fillText("● Technology", w * 0.5, legendY);
  ctx.fillStyle = PALETTE.emerald;
  ctx.fillText("● Social Org", w * 0.78, legendY);
}

function drawErtm(ctx, w, h, t) {
  drawGrid(ctx, w, h, 24);
  const midY = h * 0.49;

  // Lane divider
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = PALETTE.gridStrong;
  ctx.beginPath();
  ctx.moveTo(10, midY);
  ctx.lineTo(w - 10, midY);
  ctx.stroke();
  ctx.restore();

  // TOP TRACK: Phase 1 Cooperative Shared Fleet
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("PHASE 1 · CO-OP SHARED FLEET", 10, 16);

  const stops = [
    { x: w * 0.14, y: h * 0.32, label: "Home" },
    { x: w * 0.42, y: h * 0.24, label: "Clinic" },
    { x: w * 0.68, y: h * 0.36, label: "School" },
    { x: w * 0.88, y: h * 0.24, label: "Hub" },
  ];

  ctx.save();
  ctx.strokeStyle = "rgba(88, 196, 221, 0.38)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  stops.forEach((s, idx) => {
    if (idx === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.stroke();
  ctx.restore();

  stops.forEach((s) => {
    drawGlowCircle(ctx, s.x, s.y, 4, PALETTE.cyan, 0.85);
  });

  // Two active cooperative shuttles moving along stops
  for (let k = 0; k < 2; k += 1) {
    const p = ((t * 0.35 + k * 0.5) % 1) * (stops.length - 1);
    const idx = Math.floor(p);
    const frac = p - idx;
    const a = stops[idx];
    const b = stops[Math.min(idx + 1, stops.length - 1)];
    drawGlowCircle(ctx, lerp(a.x, b.x, frac), lerp(a.y, b.y, frac), 5, PALETTE.gold, 1);
  }

  // BOTTOM TRACK: Phase 2 170kg Motorcycle vs 185g Faraday Cable MicroPod
  ctx.fillStyle = PALETTE.emerald;
  ctx.fillText("PHASE 2 · FARADAY CABLE PODS", 10, midY + 15);

  // Left: heavy deadweight motorcycle
  const motoX = 16 + ((t * 14) % Math.max(24, w * 0.22));
  const motoY = h * 0.77;
  drawRoundRect(ctx, motoX, motoY - 9, 26, 14, 4);
  ctx.fillStyle = PALETTE.coralFill;
  ctx.fill();
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  drawGlowCircle(ctx, motoX + 13, motoY - 2, 2.5, PALETTE.gold, 0.9);
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '600 9px "JetBrains Mono", monospace';
  ctx.fillText("170kg -> 1.16%", 10, h - 8);

  // Right: sleek overhead bidirectional cable line
  const cLeft = w * 0.44;
  const cRight = w - 14;
  const cY = h * 0.73;

  ctx.strokeStyle = PALETTE.emerald;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cLeft, cY);
  ctx.quadraticCurveTo((cLeft + cRight) * 0.5, cY + 7, cRight, cY);
  ctx.stroke();

  // Pylons
  ctx.strokeStyle = PALETTE.muted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cLeft, cY - 6);
  ctx.lineTo(cLeft, h - 18);
  ctx.moveTo(cRight, cY - 6);
  ctx.lineTo(cRight, h - 18);
  ctx.stroke();

  // Three fast gliding MicroPods
  for (let i = 0; i < 3; i += 1) {
    const dir = i % 2 === 0 ? 1 : -1;
    const raw = (t * 0.55 + i * 0.34) % 1;
    const u = dir > 0 ? raw : 1 - raw;
    const px = lerp(cLeft + 6, cRight - 6, u);
    const sag = 4 * u * (1 - u) * 3.5;
    const py = cY + sag + (dir > 0 ? -5 : 5);
    drawGlowCircle(ctx, px, py, 3.8, dir > 0 ? PALETTE.emerald : PALETTE.cyan, 1);
  }

  ctx.fillStyle = PALETTE.emerald;
  ctx.textAlign = "right";
  ctx.fillText("185g Pod -> 91.5%", w - 10, h - 8);
}

function drawErti(ctx, w, h, t) {
  drawGrid(ctx, w, h, 24);
  const splitX = w * 0.62;

  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("PEOPLE'S MESH", 10, 16);

  // Mesh nodes encircling a blacked-out central switch
  const cx = splitX * 0.5;
  const cy = h * 0.56;
  const rx = splitX * 0.36;
  const ry = h * 0.3;

  const ring = [];
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2 - Math.PI / 6;
    ring.push({ x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
  }

  // Severed central blackout switch
  ctx.save();
  ctx.strokeStyle = "rgba(255, 107, 107, 0.32)";
  ctx.setLineDash([3, 3]);
  ring.forEach((n) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(n.x, n.y);
    ctx.stroke();
  });
  ctx.restore();

  // Mesh links (self-healing perimeter + chords)
  ctx.strokeStyle = "rgba(88, 196, 221, 0.55)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Blackout red X at center
  const pulse = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.save();
  ctx.strokeStyle = PALETTE.coral;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy - 7);
  ctx.lineTo(cx + 7, cy + 7);
  ctx.moveTo(cx + 7, cy - 7);
  ctx.lineTo(cx - 7, cy + 7);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = PALETTE.coral;
  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("CUT", cx, cy + 17);

  // Packets routing around the blackout on the mesh ring
  ring.forEach((n) => drawGlowCircle(ctx, n.x, n.y, 4, PALETTE.emerald, 0.95));
  for (let p = 0; p < 3; p += 1) {
    const pos = ((t * 0.65 + p * 0.33) % 1) * ring.length;
    const i = Math.floor(pos);
    const f = pos - i;
    const a = ring[i % ring.length];
    const b = ring[(i + 1) % ring.length];
    drawGlowCircle(ctx, lerp(a.x, b.x, f), lerp(a.y, b.y, f), 3.4, PALETTE.gold, 1);
  }

  // Right side: 4-Layer Public Knowledge Stack
  const tiers = [
    { label: "Dividends", col: PALETTE.gold },
    { label: "Data Commons", col: PALETTE.emerald },
    { label: "Open Records", col: PALETTE.cyan },
    { label: "Mesh Layer", col: PALETTE.violet },
  ];
  const bx = splitX + 8;
  const bw = w - bx - 10;
  const bh = 22;
  const activeTier = Math.floor((t * 0.9) % 4);
  tiers.forEach((tier, idx) => {
    const by = 24 + idx * 29;
    const lit = 3 - idx === activeTier;
    drawRoundRect(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = lit ? "rgba(88, 196, 221, 0.22)" : "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = lit ? tier.col : "rgba(148, 163, 184, 0.28)";
    ctx.lineWidth = lit ? 1.6 : 1;
    ctx.stroke();

    ctx.fillStyle = lit ? PALETTE.ink : PALETTE.muted;
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(tier.label, bx + bw / 2, by + 14);
  });
}

function drawErtf(ctx, w, h, t) {
  drawGrid(ctx, w, h, 24);

  const farmX = w * 0.17;
  const kitX = w * 0.5;
  const homeX = w * 0.85;
  const cy = h * 0.54;

  // Poly-nodal Farm-Loop on left
  ctx.strokeStyle = "rgba(92, 214, 141, 0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(farmX, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + t * 0.8;
    drawGlowCircle(ctx, farmX + Math.cos(a) * 24, cy + Math.sin(a) * 24, 3.8, PALETTE.emerald, 0.95);
  }

  // Farm -> Kitchen supply line
  drawArrow(ctx, farmX + 27, cy, kitX - 28, cy, PALETTE.emerald, 1, 1.6);
  const fProg = (t * 0.55) % 1;
  drawGlowCircle(ctx, lerp(farmX + 28, kitX - 30, fProg), cy, 3.5, PALETTE.emerald, 1);

  // Community Kitchen hub with Taste Signature waveform
  drawRoundRect(ctx, kitX - 26, cy - 22, 52, 44, 10);
  ctx.fillStyle = PALETTE.goldFill;
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 20; i += 1) {
    const u = i / 20;
    const wx = kitX - 18 + u * 36;
    const wy = cy + Math.sin(u * Math.PI * 3 + t * 4) * 7;
    if (i === 0) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  }
  ctx.stroke();
  ctx.restore();

  // Bidirectional cable loop Kitchen <-> Homes (hot meals top, clean bowls bottom)
  const topY = cy - 12;
  const botY = cy + 12;
  ctx.strokeStyle = "rgba(244, 196, 48, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(kitX + 28, topY);
  ctx.lineTo(homeX - 18, topY);
  ctx.stroke();

  ctx.strokeStyle = "rgba(88, 196, 221, 0.45)";
  ctx.beginPath();
  ctx.moveTo(homeX - 18, botY);
  ctx.lineTo(kitX + 28, botY);
  ctx.stroke();

  const outU = (t * 0.62) % 1;
  const retU = (t * 0.62 + 0.5) % 1;
  drawGlowCircle(ctx, lerp(kitX + 28, homeX - 18, outU), topY, 4, PALETTE.gold, 1);
  drawGlowCircle(ctx, lerp(homeX - 18, kitX + 28, retU), botY, 3.3, PALETTE.cyan, 0.95);

  // Neighborhood homes
  [cy - 16, cy + 16].forEach((hy) => {
    drawRoundRect(ctx, homeX - 14, hy - 10, 28, 20, 5);
    ctx.fillStyle = PALETTE.cyanFill;
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  });

  // Captions
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.emerald;
  ctx.fillText("FARM-LOOP", farmX, 18);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("KITCHEN", kitX, 18);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText("HOMES", homeX, 18);

  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText("Taste Signature · Zero Waste Loop", w * 0.5, h - 8);
}

function drawErtv(ctx, w, h, t) {
  drawGrid(ctx, w, h, 24);
  const splitX = w * 0.58;

  // Left: Quadratic Voting (Cost = v^2)
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("QUADRATIC VOTE · Cost = v²", 10, 16);

  const cycle = Math.floor((t * 0.28) % 3);
  const presets = [
    [5, 3, 2, 1],
    [2, 5, 3, 1],
    [3, 2, 5, 1],
  ];
  const votes = presets[cycle];
  const labels = ["Water", "School", "Clinic", "Transit"];
  const colors = [PALETTE.cyan, PALETTE.emerald, PALETTE.gold, PALETTE.violet];

  labels.forEach((lbl, idx) => {
    const v = votes[idx];
    const cost = v * v;
    const y = 30 + idx * 27;
    const barX = 58;
    const maxW = Math.max(40, splitX - barX - 38);
    const bw = (cost / 25) * maxW;

    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText(lbl, 10, y + 12);

    drawRoundRect(ctx, barX, y + 2, maxW, 14, 4);
    ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
    ctx.fill();

    drawRoundRect(ctx, barX, y + 2, bw, 14, 4);
    ctx.fillStyle = colors[idx];
    ctx.fill();

    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${v}v(${cost})`, barX + maxW + 5, y + 12);
  });

  // Right: Sangam Decentralized Personhood Graph
  const gx = lerp(splitX, w, 0.54);
  const gy = h * 0.54;
  const r = Math.min((w - splitX) * 0.32, h * 0.28);

  ctx.fillStyle = PALETTE.emerald;
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("SANGAM PoP", gx, 16);

  const peers = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + t * 0.16;
    peers.push({ x: gx + Math.cos(a) * r, y: gy + Math.sin(a) * r });
  }

  ctx.strokeStyle = "rgba(92, 214, 141, 0.45)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < peers.length; i += 1) {
    for (let j = i + 1; j < peers.length; j += 1) {
      if ((i + j) % 2 === 0 || j === (i + 1) % peers.length) {
        ctx.beginPath();
        ctx.moveTo(peers[i].x, peers[i].y);
        ctx.lineTo(peers[j].x, peers[j].y);
        ctx.stroke();
      }
    }
  }
  peers.forEach((p) => drawGlowCircle(ctx, p.x, p.y, 4, PALETTE.emerald, 0.95));
  drawGlowCircle(ctx, gx, gy, 4.5, PALETTE.cyan, 1);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.fillText("Zero Biometric Lock", gx, h - 8);
}

function drawMechanism(ctx, w, h, t) {
  drawGrid(ctx, w, h, 24);
  const padL = 22;
  const padR = 16;
  const padT = 26;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("SELF-ASSESSED TRUTH EQUILIBRIUM", 10, 16);

  // Axes
  ctx.strokeStyle = PALETTE.gridStrong;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  const costTotal = (u) => {
    // u in [0, 1], truthful optimum V* at u = 0.5
    const underRisk = 2.4 * Math.pow(Math.max(0, 0.55 - u), 2);
    const taxRisk = 2.4 * Math.pow(Math.max(0, u - 0.45), 2);
    return clamp01(0.14 + underRisk + taxRisk);
  };

  // Left branch: Under-declaration 200% buyout / public-work risk (coral)
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const u = (i / 24) * 0.5;
    const x = padL + u * plotW;
    const y = padT + (1 - costTotal(u)) * plotH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Right branch: Hoarding tax 0.5% -> 4% (gold)
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const u = 0.5 + (i / 24) * 0.5;
    const x = padL + u * plotW;
    const y = padT + (1 - costTotal(u)) * plotH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Truthful saddle point V* marker
  const optX = padL + 0.5 * plotW;
  const optY = padT + (1 - costTotal(0.5)) * plotH;
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = PALETTE.emerald;
  ctx.beginPath();
  ctx.moveTo(optX, padT + 4);
  ctx.lineTo(optX, padT + plotH);
  ctx.stroke();
  ctx.restore();

  // Rolling bead settling toward V*
  const cycleT = t % 4.5;
  const damp = Math.exp(-cycleT * 0.9) * Math.cos(cycleT * 3.8);
  const beadU = 0.5 + damp * 0.38;
  const bx = padL + beadU * plotW;
  const by = padT + (1 - costTotal(beadU)) * plotH;
  drawGlowCircle(ctx, bx, by, 5.2, PALETTE.emerald, 1);

  // Branch annotations
  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.coral;
  ctx.textAlign = "left";
  ctx.fillText("200% Buyout", padL + 4, padT + 14);
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = "right";
  ctx.fillText("0.5%->4% Tax", padL + plotW - 2, padT + 14);
  ctx.fillStyle = PALETTE.emerald;
  ctx.textAlign = "center";
  ctx.fillText("V* Honest Value", optX, h - 8);
}

function drawFeministDpi(ctx, w, h, t) {
  drawGrid(ctx, w, h, 24);
  const splitX = w * 0.48;

  // Left: Pinjra Tod (Cage bars parting into open freedom & mobility)
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("PINJRA TOD", 10, 16);

  const openPhase = smooth(0.5 - 0.5 * Math.cos(t * 0.9));
  const barCount = 5;
  const leftPad = 14;
  const cageW = splitX - 24;
  for (let i = 0; i < barCount; i += 1) {
    const bx = leftPad + (i / (barCount - 1)) * cageW;
    const gap = openPhase * (h * 0.28);
    ctx.strokeStyle = PALETTE.coral;
    ctx.globalAlpha = lerp(0.85, 0.28, openPhase);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, 28);
    ctx.lineTo(bx, h * 0.56 - gap);
    ctx.moveTo(bx, h * 0.56 + gap);
    ctx.lineTo(bx, h - 22);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Open mobility flight arcs crossing out of the parted cage
  const flyU = (t * 0.55) % 1;
  for (let k = 0; k < 2; k += 1) {
    const u = (flyU + k * 0.5) % 1;
    const fx = lerp(leftPad, splitX - 10, u);
    const fy = h * 0.56 - Math.sin(u * Math.PI) * (16 + k * 10);
    drawGlowCircle(ctx, fx, fy, 4, k === 0 ? PALETTE.cyan : PALETTE.emerald, 1);
  }
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.fillText("Free Mobility", 10, h - 8);

  // Right: Decision Power Index (Token Seats vs DPI = W_pos x R_trans)
  const rx = splitX + 12;
  const rw = w - rx - 10;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("DPI = W_pos × R_trans", rx, 16);

  const baseLine = h - 24;
  const maxBarH = h - 54;
  const colW = Math.min(36, rw * 0.34);

  // Bar 1: Token Headcount (high nominal, near-zero transmission)
  const x1 = rx + rw * 0.12;
  drawRoundRect(ctx, x1, baseLine - maxBarH * 0.72, colW, maxBarH * 0.72, 4);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawRoundRect(ctx, x1, baseLine - maxBarH * 0.16, colW, maxBarH * 0.16, 4);
  ctx.fillStyle = PALETTE.coralFill;
  ctx.fill();

  // Bar 2: True DPI (real budget + women-coded governance transmission)
  const x2 = rx + rw * 0.56;
  const dpiH = maxBarH * lerp(0.55, 0.92, openPhase);
  drawRoundRect(ctx, x2, baseLine - dpiH, colW, dpiH, 4);
  ctx.fillStyle = PALETTE.emeraldFill;
  ctx.fill();
  ctx.strokeStyle = PALETTE.emerald;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Signal pulses transmitting upward through the DPI column
  const sigY = lerp(baseLine - 6, baseLine - dpiH + 6, (t * 0.75) % 1);
  drawGlowCircle(ctx, x2 + colW / 2, sigY, 3.6, PALETTE.gold, 1);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("Token", x1 + colW / 2, h - 8);
  ctx.fillStyle = PALETTE.emerald;
  ctx.fillText("Real DPI", x2 + colW / 2, h - 8);
}

const RENDERERS = {
  preamble: drawPreamble,
  ertm: drawErtm,
  erti: drawErti,
  ertf: drawErtf,
  ertv: drawErtv,
  mechanism: drawMechanism,
  "feminist-dpi": drawFeministDpi,
};

export const LIVING_RIGHTS_ANIM_IDS = Object.keys(RENDERERS);

/**
 * Direct single-frame render entry point (used both by the live loop and automated tests).
 */
export function renderLivingRightsFrame(id, ctx, w, h, t = 2.4) {
  const fn = RENDERERS[id];
  if (!fn) return false;
  fn(ctx, w, h, t);
  return true;
}

/**
 * Mounts viewport-aware 60fps animations on #preamble-canvas and all
 * [data-rights-anim] mini-canvases inside #social-architecture.
 */
export function initLivingRightsAnimations() {
  const canvases = Array.from(document.querySelectorAll("[data-rights-anim]"));
  if (!canvases.length) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = canvases
    .map((canvas) => {
      const id = canvas.dataset.rightsAnim;
      const fn = RENDERERS[id];
      if (!fn) return null;
      const ctx = canvas.getContext("2d");
      return {
        canvas,
        ctx,
        id,
        fn,
        w: 320,
        h: 156,
        visible: false,
        t: 2.4,
      };
    })
    .filter(Boolean);

  const resizeItem = (item) => {
    const parent = item.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : item.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    item.w = Math.max(220, Math.round(rect.width || 320));
    item.h = Math.max(130, Math.round(item.canvas.clientHeight || (item.id === "preamble" ? 250 : 156)));
    item.canvas.width = Math.round(item.w * dpr);
    item.canvas.height = Math.round(item.h * dpr);
    item.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    item.fn(item.ctx, item.w, item.h, item.t);
  };

  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const target = items.find((it) => it.canvas.parentElement === entry.target || it.canvas === entry.target);
      if (target) resizeItem(target);
    }
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const target = items.find((it) => it.canvas === entry.target);
        if (target) target.visible = entry.isIntersecting;
      });
    },
    { threshold: 0.05 }
  );

  items.forEach((item) => {
    resizeItem(item);
    ro.observe(item.canvas.parentElement || item.canvas);
    io.observe(item.canvas);
    // Click to step forward / replay (especially helpful under prefers-reduced-motion)
    item.canvas.addEventListener("click", () => {
      item.t += 1.1;
      item.fn(item.ctx, item.w, item.h, item.t);
    });
  });

  if (reduced) return;

  let lastTs = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    for (const item of items) {
      if (item.visible) {
        item.t += dt * 0.58;
        item.fn(item.ctx, item.w, item.h, item.t);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
