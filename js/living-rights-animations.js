import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "./portfolio-3d.js";
import { lerp } from "./stage-engine.js";
import { blue, box, dim, dot, fmt, gold, ink, line, mint, purple, red, text } from "./theatres/story.js";

const tau = Math.PI * 2;
const orbitPt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

function scene(c, w, h) {
  const gradient = c.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.5, w * 0.72);
  gradient.addColorStop(0, "#18384b");
  gradient.addColorStop(1, "#071427");
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  for (let x = 9; x < w; x += 18) for (let y = 9; y < h; y += 18) dot(c, x, y, 0.8, "#b3e2ff20");
}

// Four true 3D plates carry terrain, a neural network, a civic town, and a circle of people.
function hero(c, w, h, t, cam) {
  const labels = [
    ["Physics", "Conservation & deadweight"],
    ["Mind", "Bounded cognition & proof"],
    ["Power", "Incentives & commons"],
    ["Justice", "Living rights & agency"],
  ];
  const colors = [blue, purple, gold, mint];
  const yaw = (cam ? cam.yaw : -0.45) + 0.14 * Math.sin(t * 0.35);
  const pitch = cam ? cam.pitch : 0.38;
  const stage = beginStage3D(c, w, h, {
    yaw,
    pitch,
    dist: 13.8,
    target: [1.35, 0.15, 0],
    fov: 34,
  });

  const layerYs = [-2.35, -0.75, 0.85, 2.45];
  const plateW = 3.1;

  for (let i = 0; i < 4; i++) {
    const py = layerYs[i];
    const col = colors[i];
    // Base translucent deck slab + glowing rim edge
    stage.box3D(-0.85, py - 0.1, 0, plateW, 0.14, plateW, "#0b2438", { opacity: 0.94 });
    stage.sheet3D(-0.85, py - 0.01, 0, plateW - 0.06, plateW - 0.06, col, { opacity: 0.24 });

    if (i === 0) {
      // Layer 1: 3D terrain relief ridge & river channel on Plate 0
      for (let gx = -2; gx <= 2; gx++) {
        for (let gz = -2; gz <= 2; gz++) {
          const dist2 = gx * gx + gz * gz;
          const elev = 0.08 + 0.62 * Math.exp(-0.34 * dist2) * (1 + 0.18 * Math.sin(gz * 1.4 + t));
          const isRiver = gx === 0;
          stage.box3D(-0.85 + gx * 0.5, py + elev * 0.5, gz * 0.5, 0.44, elev, 0.44, isRiver ? "#22a7d0" : col, {
            opacity: isRiver ? 0.95 : 0.84,
          });
        }
      }
    } else if (i === 1) {
      // Layer 2: 3D neural & computational lattice
      const nodes = Array.from({ length: 8 }, (_, k) => {
        const [nx, nz] = orbitPt(1.05, (tau * k) / 8 + t * 0.14);
        const ny = py + 0.34 + 0.14 * Math.sin(t * 2 + k);
        return [-0.85 + nx, ny, nz];
      });
      nodes.forEach((p, k) => {
        const target = nodes[(k + 3) % nodes.length];
        stage.line3D([p, target], col + "99", 1.3);
        stage.sphere3D(p[0], p[1], p[2], 0.13, k % 2 ? col : ink);
      });
    } else if (i === 2) {
      // Layer 3: 3D extruded town & constituency governance blocks
      for (let bx = -1; bx <= 1; bx++) {
        for (let bz = -1; bz <= 1; bz++) {
          const bh = 0.32 + 0.36 * (0.5 + 0.5 * Math.sin(t * 0.9 + bx * 1.7 + bz));
          stage.box3D(-0.85 + bx * 0.78, py + bh * 0.5, bz * 0.78, 0.52, bh, 0.52, col);
        }
      }
    } else {
      // Layer 4: 3D democratic circle & rising justice ring
      stage.cylinder3D(-0.85, py + 0.08, 0, 1.18, 1.18, 0.06, col, { opacity: 0.45 });
      for (let k = 0; k < 10; k++) {
        const [fx, fz] = orbitPt(0.95, (tau * k) / 10 + t * 0.12);
        stage.cylinder3D(-0.85 + fx, py + 0.28, fz, 0.08, 0.11, 0.36, col);
        stage.sphere3D(-0.85 + fx, py + 0.54, fz, 0.09, ink);
      }
    }

    // Vertical signal conduits connecting layer i -> layer i+1
    if (i < 3) {
      const nextY = layerYs[i + 1];
      const u = (t * 0.35 + i * 0.31) % 1;
      for (const ox of [-1.85, 0.15]) {
        stage.line3D([[ox, py + 0.05, 0.75], [ox, nextY - 0.12, 0.75]], col + "66", 1.2, [3, 4]);
        stage.sphere3D(ox, lerp(py + 0.08, nextY - 0.14, u), 0.75, 0.085, ink);
      }
    }
  }

  const res = stage.flush();
  const labelBands = [];
  for (let i = 0; i < 4; i++) {
    const [, sy] = res.project(1.0, layerYs[i] + 0.12, 0);
    const x = w * 0.61;
    const clampedY = Math.max(26, Math.min(h - 24, sy));
    text(c, labels[i][0], x, clampedY - 7, w < 400 ? 16 : 21, colors[i], w * 0.37, "left", "serif");
    text(c, labels[i][1], x, clampedY + 12, w < 400 ? 10.5 : 12.5, ink, w * 0.36, "left");
    labelBands.push({ idx: i, y: clampedY });
  }
  return labelBands;
}

function preamble(c, w, h, t, capacity, cam) {
  const stage = beginStage3D(c, w, h, {
    yaw: (cam?.yaw ?? -0.3) + t * 0.16,
    pitch: cam?.pitch ?? 0.58,
    dist: 11.4,
    target: [0, 0.25, 0],
    fov: 36,
  });
  stage.floorGrid(7.8, 7.8, -0.05, "#6fbce8", 6);
  // 1948 static inner floor
  stage.cylinder3D(0, 0.22, 0, 1.05, 1.05, 0.44, red, { opacity: 0.85 });
  // Expanding capability terraces
  const rings = [
    [1.75, 0.32, blue],
    [2.5, 0.46, gold],
    [3.25, 0.62, mint],
  ];
  for (let i = 0; i <= capacity; i++) {
    const [r, ht, col] = rings[i];
    stage.cylinder3D(0, ht * 0.5, 0, r, r, ht, col, { opacity: i === capacity ? 0.52 : 0.26 });
    const [ox, oz] = orbitPt(r, t * 0.5 + (i * tau) / 3);
    stage.sphere3D(ox, ht + 0.18, oz, 0.16, col);
  }
  const res = stage.flush();
  const [cx, cy] = res.project(0, 0.58, 0);
  text(c, "1948", cx, cy, 13, ink);
  text(c, "A growing floor of rights", w / 2, 17, 14, mint, w - 20);
  text(
    c,
    ["Knowledge", "Knowledge + technology", "Knowledge + technology + organisation"][capacity],
    w / 2,
    h - 15,
    11.5,
    dim,
    w - 20,
  );
}

function movement(c, w, h, t, index, cam) {
  const load = [1, 2, 5][index];
  const stage = beginStage3D(c, w, h, {
    yaw: cam?.yaw ?? -0.32,
    pitch: cam?.pitch ?? 0.44,
    dist: 11.8,
    target: [0, 0.65, 0],
    fov: 36,
  });
  stage.floorGrid(9.2, 5.2, 0, "#5ea8cf", 8);
  // Street roadway & cooperative shuttle
  stage.box3D(0, 0.04, 1.25, 8.6, 0.08, 1.25, "#193048");
  const bx = lerp(-3.2, 3.2, 0.5 - 0.5 * Math.cos(t * 0.85));
  stage.box3D(bx, 0.42, 1.25, 1.45, 0.62, 0.68, blue);
  stage.box3D(bx, 0.78, 1.25, 1.38, 0.12, 0.64, ink);
  // Overhead pylons + taut solar cable + hanging 3D pods
  for (const px of [-3.8, 0, 3.8]) {
    stage.cylinder3D(px, 1.25, -0.95, 0.08, 0.11, 2.5, dim);
  }
  const cablePts = Array.from({ length: 21 }, (_, i) => {
    const u = i / 20;
    return [lerp(-3.8, 3.8, u), 2.42 - 0.34 * Math.sin(u * Math.PI), -0.95];
  });
  stage.tube3D(cablePts, 0.045, mint);
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.18 + k / 3) % 1;
    const px = lerp(-3.6, 3.6, u);
    const py = 2.42 - 0.34 * Math.sin(u * Math.PI);
    stage.line3D([[px, py, -0.95], [px, py - 0.52, -0.95]], ink, 1.5);
    const sz = 0.28 + index * 0.07;
    stage.box3D(px, py - 0.66, -0.95, sz * 1.25, sz, sz, gold);
  }
  stage.flush();
  text(c, "Shared shuttle + overhead cable pods", w / 2, 15, 11.5, mint, w - 18);
  text(
    c,
    "Payload share  ·  " + ((100 * load) / (load + 0.185)).toFixed(1) + "% by pod",
    w / 2,
    h - 13,
    11.5,
    ink,
    w - 16,
  );
}

function information(c, w, h, t, blocked, cam) {
  const stage = beginStage3D(c, w, h, {
    yaw: (cam?.yaw ?? -0.25) + 0.12 * Math.sin(t * 0.4),
    pitch: cam?.pitch ?? 0.62,
    dist: 11.2,
    target: [0, 0.3, 0],
    fov: 36,
  });
  stage.floorGrid(8.6, 6.2, 0, "#5ea8cf", 7);
  const pts = [
    [-3.1, 0],
    [-1.2, -1.7],
    [1.2, -1.7],
    [3.1, 0],
    [1.2, 1.7],
    [-1.2, 1.7],
  ];
  // Outer mesh ring
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    stage.tube3D([[a[0], 0.82, a[1]], [b[0], 0.82, b[1]]], 0.035, mint, { opacity: 0.78 });
  }
  // Direct link (cut when blocked)
  if (!blocked) {
    stage.tube3D([[pts[0][0], 0.82, pts[0][1]], [pts[3][0], 0.82, pts[3][1]]], 0.045, blue);
  } else {
    stage.line3D([[pts[0][0], 0.82, pts[0][1]], [pts[3][0], 0.82, pts[3][1]]], red + "aa", 2, [5, 5]);
  }
  // 3D Relay towers
  pts.forEach(([x, z], i) => {
    const endNode = i === 0 || i === 3;
    stage.cylinder3D(x, 0.42, z, 0.09, 0.16, 0.84, endNode ? gold : mint);
    stage.sphere3D(x, 0.92, z, endNode ? 0.18 : 0.14, endNode ? gold : mint);
  });
  const route = blocked ? [0, 5, 4, 3] : [0, 3];
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.28 + i / 3) % 1) * (route.length - 1);
    const k = Math.floor(u);
    const a = pts[route[k]];
    const b = pts[route[k + 1]];
    stage.sphere3D(lerp(a[0], b[0], u - k), 0.95, lerp(a[1], b[1], u - k), 0.14, ink);
  }
  const res = stage.flush();
  if (blocked) {
    const [mx, my] = res.project(0, 0.95, 0);
    text(c, "×", mx, my, 22, red);
  }
  text(c, "Community mesh", w / 2, 16, 12.5, ink);
  text(
    c,
    blocked ? "Message reroutes around broken link" : "Direct link available",
    w / 2,
    h - 14,
    11.5,
    blocked ? gold : mint,
    w - 14,
  );
}

function food(c, w, h, t, index, cam) {
  const homes = [10, 25, 50][index];
  const stage = beginStage3D(c, w, h, {
    yaw: cam?.yaw ?? -0.26,
    pitch: cam?.pitch ?? 0.52,
    dist: 11.6,
    target: [0, 0.45, 0],
    fov: 35,
  });
  stage.floorGrid(9.2, 5.4, 0, "#6ee8bc", 8);
  // Farm terraces (left)
  for (let r = -1; r <= 1; r++) {
    stage.box3D(-3.0, 0.14, r * 0.72, 1.55, 0.22, 0.46, mint);
  }
  // Community kitchen pavilion (center)
  stage.box3D(0, 0.48, 0, 1.45, 0.96, 1.35, gold);
  stage.cylinder3D(0, 1.08, 0, 0.55, 0.75, 0.28, "#ff9e42");
  // Neighbourhood home blocks (right, scaling with homes preset)
  const count = index === 0 ? 2 : index === 1 ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const hx = 2.4 + (i % 2) * 0.95;
    const hz = (Math.floor(i / 2) - (count / 2 - 1) * 0.5) * 0.85;
    stage.box3D(hx, 0.34, hz, 0.58, 0.68, 0.58, blue);
    stage.cylinder3D(hx, 0.82, hz, 0.04, 0.44, 0.32, red);
  }
  // Supply links + animated meal pods
  stage.tube3D([[-2.2, 0.55, 0], [-0.75, 0.85, 0]], 0.045, mint);
  stage.tube3D([[0.75, 0.95, 0], [2.3, 0.95, 0]], 0.045, gold);
  const u1 = (t * 0.38) % 1;
  const u2 = (t * 0.38 + 0.5) % 1;
  stage.sphere3D(lerp(-2.2, -0.75, u1), lerp(0.55, 0.85, u1) + 0.12, 0, 0.14, mint);
  stage.sphere3D(lerp(0.75, 2.3, u2), 1.07, 0, 0.14, gold);
  const res = stage.flush();
  const [fx, fy] = res.project(-3.0, 1.15, 0);
  const [kx, ky] = res.project(0, 1.55, 0);
  const [hx, hy] = res.project(2.9, 1.35, 0);
  text(c, "Farm", fx, Math.max(18, fy), 11, mint);
  text(c, "Kitchen", kx, Math.max(18, ky), 11, gold);
  text(c, "Homes", hx, Math.max(18, hy), 11, blue);
  text(c, homes + " homes × 4 meals = " + homes * 4 + " portions", w / 2, h - 14, 12, ink, w - 16);
}

function voting(c, w, h, t, index) {
  const votes = index + 1;
  const size = Math.min(20, w * 0.058);
  const left = w * 0.28;
  const midY = h * 0.52;
  // Exact 2D v × v = v² unit-area square inside the 5 × 5 = 25 credit grid
  for (let i = 0; i < 25; i++) {
    const colIdx = i % 5;
    const rowIdx = Math.floor(i / 5);
    const on = colIdx < votes && rowIdx < votes;
    const x = left + (colIdx - 2) * size;
    const y = midY + (rowIdx - 2) * size;
    box(c, x - size * 0.42, y - size * 0.42, size * 0.84, size * 0.84, on ? gold : "#2b3e55", 3);
    if (on && colIdx === Math.floor(t * 2) % votes) dot(c, x, y, 2, "#091829");
  }
  const sqSpan = votes * size;
  const sqLeft = left - 2.42 * size;
  const sqTop = midY - 2.42 * size;
  line(
    c,
    [
      [sqLeft, sqTop],
      [sqLeft + sqSpan, sqTop],
      [sqLeft + sqSpan, sqTop + sqSpan],
      [sqLeft, sqTop + sqSpan],
      [sqLeft, sqTop],
    ],
    mint,
    1.5,
  );
  text(c, "Voice credits (area = v²)", left, 16, 11.5, dim);
  text(c, votes + " × " + votes, w * 0.74, h * 0.33, 22, gold);
  text(c, votes ** 2 + " credits", w * 0.74, h * 0.56, 15.5, ink);
  text(c, 25 - votes ** 2 + " of 25 remaining", w / 2, h - 14, 11.5, mint);
}

function mechanism(c, w, h, t, index) {
  // True value V = ₹1.5L; compare under-declaration (₹75k), truthful zone (₹1.35L), and over-declared hoarding (₹2L)
  const V = 150000;
  const presets = [
    { val: 75000, tag: "UNDER-DECLARED (50% V)", col: red, status: "115% state buyout ₹86k → -₹64k loss!" },
    { val: 135000, tag: "TRUTH ZONE (90% V)", col: mint, status: "₹0 buyout loss · 0.5% farm = ₹675/yr" },
    { val: 200000, tag: "HOARDED VACANT (133% V)", col: gold, status: "4% vacant = ₹8,000/yr (8× farm rate)" },
  ];
  const p = presets[index] || presets[1];
  const pad = 14;
  const span = w - pad * 2;
  const xAt = (rupees) => pad + ((rupees - 50000) / 170000) * span;

  text(c, `Self-Declared ₹${fmt(p.val)} vs. True Value ₹1.5L`, w / 2, 16, 11.5, p.col, w - 16);

  // Horizontal Truth Window track
  const ty = 42;
  const kinkX = xAt(V / 1.15);
  const trueX = xAt(V);
  const declX = xAt(p.val);
  box(c, pad, ty, kinkX - pad, 16, red + "44", 4);
  box(c, kinkX, ty, trueX - kinkX, 16, mint + "44", 4);
  box(c, trueX, ty, pad + span - trueX, 16, gold + "38", 4);
  line(c, [[trueX, ty - 4], [trueX, ty + 20]], ink, 1.4, [3, 2]);
  // Animated pulse along the declared marker
  const pulseR = 5.5 + 1.4 * Math.sin(t * 3.5);
  dot(c, declX, ty + 8, pulseR, p.col);
  text(c, "Buyout Risk", (pad + kinkX) / 2, ty + 28, 9, red, kinkX - pad);
  text(c, "Truth D*", (kinkX + trueX) / 2, ty + 28, 9, mint, Math.max(46, trueX - kinkX));
  text(c, "High Tax", (trueX + pad + span) / 2, ty + 28, 9, gold, pad + span - trueX);

  // 8x Cultivated vs Vacant Annual Tax Bars
  const maxTax = 8000;
  const bars = [
    ["Cultivated (0.5%)", p.val * 0.005, mint],
    ["Vacant Plot (4.0% · 8×)", p.val * 0.04, gold],
  ];
  bars.forEach(([lbl, tax, col], i) => {
    const by = 88 + i * 26;
    const bw = Math.max(4, (span * tax) / maxTax);
    text(c, lbl, pad, by, 10, dim, span * 0.62, "left");
    text(c, `₹${fmt(tax)}/yr`, w - pad, by, 10.5, col, span * 0.36, "right", "mono");
    box(c, pad, by + 9, span, 7, "#1e3247", 3);
    box(c, pad, by + 9, bw, 7, col, 3);
    dot(c, pad + bw * ((t * 0.35 + i * 0.4) % 1), by + 12.5, 2.2, ink);
  });

  text(c, p.status, w / 2, h - 12, 10.5, p.col, w - 16, "center", "mono");
}

function decisions(c, w, h, t, index) {
  // Structural Feminist Platform & Decision Power Index: DPI = Seat Share (S) × Authority (A) × Transmission (T)
  const modes = [
    {
      name: "Proxy Capture (Sarpanch Pati)",
      seats: 0.5,
      auth: 0.25,
      trans: 0.64,
      dpi: 8,
      blocked: true,
      gateLbl: "Curfew + Proxy Veto",
      col: red,
      foot: "50% nominal seats → 8% real DPI (42-pt tokenism gap)",
    },
    {
      name: "Corporate Elite Slot Only",
      seats: 0.3,
      auth: 0.72,
      trans: 0.96,
      dpi: 21,
      blocked: true,
      gateLbl: "Grassroots Caged",
      col: gold,
      foot: "Elite top slot without base autonomy → 21% DPI",
    },
    {
      name: "Structural Autonomy + Open Panchayat",
      seats: 0.5,
      auth: 0.94,
      trans: 0.94,
      dpi: 88,
      blocked: false,
      gateLbl: "Housing · Transit · SHG",
      col: mint,
      foot: "Pinjra Tod + Transit + SHG + Open Vote → 88% DPI",
    },
  ];
  const m = modes[index] || modes[2];
  const pad = 12;

  text(c, m.name, w / 2, 14, 11.2, m.col, w - 16);

  // Three institutional pipeline stages: Presence (S) -> Gate/Authority (A) -> Executed Budget (T)
  const midY = 58;
  const x1 = w * 0.16;
  const x2 = w * 0.5;
  const x3 = w * 0.84;
  const bw = Math.min(86, w * 0.27);

  // Connecting tracks + live animated proposal packets
  const flows = m.blocked ? 2 : 5;
  for (let i = 0; i < flows; i++) {
    const oy = (i - (flows - 1) / 2) * 7;
    line(c, [[x1 + bw / 2, midY + oy], [x2 - bw / 2, midY + oy]], blue + "88", 1.5);
    const u1 = (t * 0.45 + i * 0.21) % 1;
    dot(c, lerp(x1 + bw / 2, x2 - bw / 2, u1), midY + oy, 2.3, ink);

    if (!m.blocked || i === 0) {
      line(c, [[x2 + bw / 2, midY + oy], [x3 - bw / 2, midY + oy]], m.col + "cc", m.blocked ? 1.3 : 1.9);
      const u2 = (t * 0.45 + i * 0.21 + 0.5) % 1;
      dot(c, lerp(x2 + bw / 2, x3 - bw / 2, u2), midY + oy, 2.4, m.col);
    } else {
      // Blocked proposals bounce back at proxy/curfew barrier
      const bounce = Math.sin(Math.min(1, (t * 0.8 + i * 0.3) % 1) * Math.PI);
      line(c, [[x2 + bw / 2, midY + oy], [x3 - bw / 2, midY + oy]], red + "38", 1, [3, 3]);
      dot(c, x2 + bw / 2 + bounce * 10, midY + oy, 2.2, red);
    }
  }

  // Stage 1: Seats / Presence
  box(c, x1 - bw / 2, midY - 21, bw, 42, "#0d2438", 6);
  text(c, "Presence", x1, midY - 8, 9.2, blue, bw - 6);
  text(c, `${Math.round(m.seats * 100)}% Seats`, x1, midY + 9, 10.5, ink, bw - 6, "center", "mono");

  // Stage 2: Structural Foundation vs Gatekeeper Bottleneck
  box(c, x2 - bw / 2, midY - 21, bw, 42, m.blocked ? "#2b1925" : "#10322b", 6);
  text(c, m.blocked ? "Bottleneck" : "Foundations", x2, midY - 8, 9, m.col, bw - 6);
  text(c, m.gateLbl, x2, midY + 9, 8.6, ink, bw - 4);

  // Stage 3: Executed Decision Power (DPI)
  box(c, x3 - bw / 2, midY - 21, bw, 42, "#0d2438", 6);
  text(c, "Effective DPI", x3, midY - 8, 9.2, m.col, bw - 6);
  text(c, `${m.dpi}%`, x3, midY + 9, 12.5, m.col, bw - 6, "center", "mono");

  // Bottom dual comparison bar: Nominal Seat Share vs Effective Decision Power
  const barY = 98;
  const barW = w - pad * 2;
  text(c, `Nominal Presence: ${Math.round(m.seats * 100)}%`, pad, barY, 9.2, blue, barW * 0.5, "left", "mono");
  text(c, `Real DPI (S×A×T): ${m.dpi}%`, w - pad, barY, 9.5, m.col, barW * 0.5, "right", "mono");
  box(c, pad, barY + 9, barW, 8, "#182c42", 4);
  box(c, pad, barY + 9, barW * m.seats, 8, blue + "55", 4);
  box(c, pad, barY + 9, Math.max(4, barW * (m.dpi / 100)), 8, m.col, 4);

  text(c, m.foot, w / 2, h - 12, 9.8, m.col, w - 16, "center", "mono");
}

const examples = {
  preamble: [preamble, ["Knowledge", "+ Technology", "+ Organisation"], 2],
  ertm: [movement, ["1 kg", "2 kg", "5 kg"], 1],
  erti: [information, ["Connect", "Cut one link"], 1],
  ertf: [food, ["10 homes", "25 homes", "50 homes"], 1],
  ertv: [voting, ["1", "2", "3", "4", "5"], 2],
  mechanism: [mechanism, ["₹75k (Low)", "₹1.35L (Truth)", "₹2L (Hoard)"], 1],
  "feminist-dpi": [decisions, ["Proxy Capture", "Elite Slot", "Structural Co-op"], 2],
};
export const LIVING_RIGHTS_ANIM_IDS = Object.keys(examples);

export function renderLivingRightsFrame(id, ctx, w, h, t = 2.4, choice = examples[id]?.[2], cam = null) {
  if (!Object.hasOwn(examples, id)) return false;
  ctx.save();
  scene(ctx, w, h);
  examples[id][0](ctx, w, h, t, choice, cam);
  ctx.restore();
  return true;
}

function animate(canvas, button, draw, cam = null) {
  const c = canvas.getContext("2d");
  let active = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    visible = false;
  let w,
    h,
    t = 2.4,
    frame,
    last = 0;
  function paint() {
    if (w && h) draw(c, w, h, t);
  }
  function tick(now) {
    t += last ? Math.min(0.06, (now - last) / 1000) : 0;
    last = now;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    button.textContent = active ? "Pause" : "Play";
    button.setAttribute("aria-pressed", String(active));
    cancelAnimationFrame(frame);
    last = 0;
    if (active && visible) frame = requestAnimationFrame(tick);
  }
  button.onclick = () => {
    active = !active;
    sync();
  };
  if (cam) {
    bindOrbitDrag(canvas, cam, paint);
  }
  canvas.addEventListener("click", () => {
    if (cam && cam.moved) return;
    t += 1.1;
    paint();
  });
  onPortfolio3DReady(paint);
  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(canvas);
  } else {
    visible = true;
  }
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth || 320;
      h = canvas.clientHeight || 184;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    }).observe(canvas);
  } else {
    w = 320;
    h = 184;
    paint();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
  sync();
  return paint;
}

export function initHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  const playBtn = document.getElementById("hero-play");
  if (!canvas || !playBtn) return;
  const cam = createOrbitState({ yaw: -0.45, pitch: 0.36, minPitch: 0.14, maxPitch: 1.05 });
  let lastBands = [];
  animate(
    canvas,
    playBtn,
    (c, w, h, t) => {
      scene(c, w, h);
      lastBands = hero(c, w, h, t, cam) || [];
    },
    cam,
  );
  // Clicking any of the 4 3D plates selects that layer in #epistemology
  canvas.addEventListener("click", (e) => {
    if (cam.moved || !lastBands.length) return;
    const rect = canvas.getBoundingClientRect();
    const relY = e.clientY - rect.top;
    let best = lastBands[0];
    let bestDist = Infinity;
    for (const b of lastBands) {
      const d = Math.abs(relY - b.y);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    const stack = document.getElementById("epist-stack");
    const targetBtn = stack && stack.querySelectorAll(".layer-btn")[best.idx];
    if (targetBtn) {
      targetBtn.click();
      const epistSection = document.getElementById("epistemology");
      if (epistSection) epistSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

export function initLivingRightsAnimations() {
  for (const canvas of document.querySelectorAll("[data-rights-anim]")) {
    const id = canvas.dataset.rightsAnim;
    const [, options, initial] = examples[id];
    let choice = initial;
    const cam = createOrbitState({ yaw: -0.34, pitch: 0.52, minPitch: 0.2, maxPitch: 1.25 });
    const controls = document.createElement("div");
    controls.className = "mini-controls";
    const play = document.createElement("button");
    play.className = "motion-btn";
    play.type = "button";
    const paint = animate(canvas, play, (c, w, h, t) => renderLivingRightsFrame(id, c, w, h, t, choice, cam), cam);
    const refresh = () =>
      options.forEach((_, i) => controls.children[i].setAttribute("aria-pressed", String(i === choice)));
    options.forEach((label, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      if (id === "ertv") button.setAttribute("aria-label", label + " votes");
      button.onclick = () => {
        choice = i;
        refresh();
        paint();
      };
      controls.append(button);
    });
    controls.append(play);
    canvas.after(controls);
    refresh();
  }
}
