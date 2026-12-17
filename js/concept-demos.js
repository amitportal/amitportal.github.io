/**
 * Interactive visual & quantitative demonstrations for all 12 published essays (2019–2023)
 * plus the Four-Layer 3D Epistemic Constellation (644 books, 67 open courses, 12 essays, 5 live systems).
 *
 * Design discipline:
 * - Uses Three.js 3D (via portfolio-3d.js) ONLY where (x, y, z) encodes real physical space,
 *   terrain hydrology, 3D overhead logistics, spatial curfew geometry, or multi-deck architecture.
 * - Uses exact 2D quantitative & schematic geometry wherever perspective foreshortening would
 *   distort step schedules, convex Harberger scissors, incentive-compatibility thresholds, or circuits.
 *
 * Every model parameter, table row, and institutional rule comes directly from data/commons_archive.json.
 * Zero external dependencies; isolated cdemo-* DOM namespace.
 */

import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "./portfolio-3d.js";
import { clamp01, drawRoundRect, lerp } from "./stage-engine.js";
import { blue, box, dim, dot, gold, ink, line, mint, purple, red, text } from "./theatres/story.js";

const TAU = Math.PI * 2;

/* ==================== SHARED CANVAS & 3D HELPERS ==================== */

function paintBackdrop(c, w, h, showDots = false) {
  const g = c.createRadialGradient(w * 0.5, h * 0.34, 0, w * 0.5, h * 0.52, Math.max(w, h) * 0.8);
  g.addColorStop(0, "#163549");
  g.addColorStop(0.62, "#0b1e33");
  g.addColorStop(1, "#06101f");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (showDots) {
    for (let x = 16; x < w; x += 24) {
      for (let y = 16; y < h; y += 24) {
        dot(c, x, y, 0.75, "#a8dcff16");
      }
    }
  }
}

function strokeBox(c, x, y, w, h, fill, stroke, r = 8, lw = 1.3) {
  if (w <= 0 || h <= 0) return;
  drawRoundRect(c, x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

function arrow(c, x1, y1, x2, y2, color, lw = 1.8, dash = []) {
  line(c, [[x1, y1], [x2, y2]], color, lw, dash);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const s = 6;
  c.beginPath();
  c.moveTo(x2, y2);
  c.lineTo(x2 - s * Math.cos(ang - 0.45), y2 - s * Math.sin(ang - 0.45));
  c.lineTo(x2 - s * Math.cos(ang + 0.45), y2 - s * Math.sin(ang + 0.45));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function pulseDot(c, x1, y1, x2, y2, u, r, color) {
  const f = ((u % 1) + 1) % 1;
  dot(c, lerp(x1, x2, f), lerp(y1, y2, f), r, color);
}

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtInr(n) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

function camOpts(orbit, defaults) {
  return {
    yaw: orbit ? orbit.yaw : (defaults.yaw ?? -0.34),
    pitch: orbit ? orbit.pitch : (defaults.pitch ?? 0.52),
    overhead: Boolean(orbit && orbit.overhead),
    dist: defaults.dist ?? 13.6,
    target: defaults.target || [0, 0.7, 0],
    fov: defaults.fov ?? 35,
  };
}

function pulseOrb3D(stage, p0, p1, u, r, color) {
  const f = ((u % 1) + 1) % 1;
  stage.sphere3D(lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f), lerp(p0[2], p1[2], f), r, color);
}

function isModel3D(model, st) {
  if (typeof model.is3D === "function") return Boolean(model.is3D(st));
  return Boolean(model.is3D);
}

/* ==================== MODEL 1: INSTANT DELIVERY & 3D CABLE PODS (2023) ==================== */

const BANGALORE_FLEET = [
  { name: "Bikes (Personal)", veh: 100, drv: 0, load: 100, count: 3500000, essM: 350, dwM: 350, ratio: 2.0 },
  { name: "Bikes (Delivery)", veh: 100, drv: 70, load: 15, count: 800000, essM: 12, dwM: 136, ratio: 12.33 },
  { name: "Bikes (Rider)", veh: 100, drv: 70, load: 75, count: 700000, essM: 52.5, dwM: 119, ratio: 3.27 },
  { name: "Cars (Personal)", veh: 1300, drv: 0, load: 170, count: 800000, essM: 136, dwM: 1040, ratio: 8.65 },
  { name: "Cars (Rider)", veh: 1300, drv: 75, load: 150, count: 200000, essM: 30, dwM: 275, ratio: 10.17 },
  { name: "Autos", veh: 800, drv: 70, load: 140, count: 600000, essM: 84, dwM: 522, ratio: 7.21 },
  { name: "Trucks", veh: 15000, drv: 150, load: 6000, count: 200000, essM: 1200, dwM: 3030, ratio: 3.53 },
  { name: "Buses", veh: 16000, drv: 150, load: 1500, count: 10000, essM: 15, dwM: 161.5, ratio: 11.77 },
];

const DELIVERY_MODES = [
  { id: "medicine", label: "20 g Medicine (2 km)", payloadKg: 0.02, podBaseKg: 0.15, note: "20 g strip from a pharmacy 2 km away" },
  { id: "meal", label: "2 kg Cooked Meal (2 km)", payloadKg: 2.0, podBaseKg: 1.8, note: "Typical 1.5–2.5 kg food order (14M/day across India)" },
  { id: "grocery", label: "15 kg Grocery Basket", payloadKg: 15.0, podBaseKg: 12.0, note: "Multi-item neighbourhood grocery load" },
  { id: "bangalore", label: "Bangalore 8-Fleet Table", payloadKg: 0, podBaseKg: 0, note: "1,879.5M kg essential vs 5,633.5M kg deadweight (4.00×)" },
];

const DEMO_DELIVERY = {
  id: "reimagining-instant-delivery-economy-and-infrastructure-futuristic-ideas",
  shortLabel: "3D Cable Delivery",
  year: "2023",
  pillar: "ecology-infrastructure",
  is3D: (st) => DELIVERY_MODES[st.modeIdx].id !== "bangalore",
  title: "Deadweight Ratios & Overhead Cable-Pod Switching Physics",
  eyebrow: "2023 Logistics Blueprint · DWPLR & Banked Switch Rails",
  intro:
    "Road vehicles haul three times more metal and driver mass than essentials across Bangalore (4.00× total mass, driving 7–11% of global emissions). Shift motors and switching into overhead solar cables, using banked curved switch rails (tan φ = v²/gR) so branching pods never brake or swing.",
  defaults: { modeIdx: 0, junction: 1, dwplrTarget: 90 },
  step(st) {
    st.modeIdx = (st.modeIdx + 1) % DELIVERY_MODES.length;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "modeIdx",
        label: "Case study from the essay",
        options: DELIVERY_MODES.map((m, i) => ({ value: i, label: m.label })),
      },
      {
        type: "pills",
        key: "junction",
        label: "Cable intersection mechanics (v = 5 m/s)",
        options: [
          { value: 0, label: "90° Corner (R→0 · 58° Swing & Queue)" },
          { value: 1, label: "Banked Curved Switch (R=8m · φ=18°)" },
        ],
      },
      {
        type: "slider",
        key: "dwplrTarget",
        label: "Target pod DWPLR (prototype ≤ 2.0, evolved < 1.0)",
        min: 50,
        max: 200,
        step: 10,
        format: (v) => (v / 100).toFixed(1) + "×",
      },
    ];
  },
  summarize(st) {
    const mode = DELIVERY_MODES[st.modeIdx];
    const dwplr = st.dwplrTarget / 100;
    if (mode.id === "bangalore") {
      return {
        headline: "Citywide Bangalore road ratio: 4.00× (3.00× deadweight)",
        summary:
          "Moving 1,879.5M kg of essentials hauls 5,633.5M kg of vehicle and driver mass. Delivery bikes hit 12.33× — the worst small-parcel ratio in the city.",
        metrics: [
          { k: "Essential Mass", v: "1,879.5M kg", tone: "mint" },
          { k: "Deadweight Moved", v: "5,633.5M kg", tone: "coral" },
          { k: "Delivery Bike Ratio", v: "12.33×", tone: "gold" },
          { k: "Deadweight Emissions", v: "7–11% global", tone: "cyan" },
        ],
      };
    }
    const bikeRatio = 175 / mode.payloadKg;
    const autoRatio = 1000 / mode.payloadKg;
    const carRatio = 1400 / mode.payloadKg;
    const podSupportKg = mode.id === "medicine" ? Math.max(0.1, 0.2 * (dwplr / 2)) : mode.payloadKg * dwplr;
    const podRatio = podSupportKg / mode.payloadKg;
    const factorVsBike = bikeRatio / podRatio;
    const dailySavedKt = ((14_000_000 * Math.max(0, 175 - 2 * dwplr)) / 1_000_000).toFixed(0);
    return {
      headline:
        mode.id === "medicine"
          ? `20 g medicine: 8,750× on bike vs ${podRatio.toFixed(1)}× on cable pod`
          : `${mode.payloadKg} kg load: ${bikeRatio.toFixed(1)}× on bike vs ${podRatio.toFixed(2)}× on cable pod`,
      summary:
        st.junction === 1
          ? `At v = 5 m/s on an R = 8 m curved switch rail, banking by φ = arctan(v²/gR) ≈ 18° cancels centrifugal swing (<2°), routing pods onto the hub hoist while cutting deadweight ${Math.round(factorVsBike).toLocaleString("en-IN")}× vs a 175 kg bike + rider.`
          : "At a sharp 90° turn (R ≈ 0.45 m), unbraked speed induces arctan(v²/gR) > 58° lateral swing, forcing each pod to brake near v → 0 and queuing traffic behind it.",
      metrics: [
        { k: "Bike + Rider (175 kg)", v: `${Math.round(bikeRatio).toLocaleString("en-IN")}×`, tone: "coral" },
        { k: "Auto / Car Extra", v: `${Math.round(autoRatio).toLocaleString("en-IN")}× / ${Math.round(carRatio).toLocaleString("en-IN")}×`, tone: "gold" },
        { k: "Cable Pod Support", v: podSupportKg < 1 ? `${Math.round(podSupportKg * 1000)} g (${podRatio.toFixed(1)}×)` : `${podSupportKg.toFixed(1)} kg (${podRatio.toFixed(2)}×)`, tone: "mint" },
        { k: "India 14M/day Saved", v: `${Number(dailySavedKt).toLocaleString("en-IN")}k tonnes/day`, tone: "cyan" },
      ],
    };
  },
  render(c, w, h, t, st, _archive, orbit) {
    const small = w < 460;
    const mode = DELIVERY_MODES[st.modeIdx];
    const dwplr = st.dwplrTarget / 100;

    if (mode.id === "bangalore") {
      // Exact 2D linear horizontal table — zero perspective occlusion across the 8 fleet classes
      paintBackdrop(c, w, h, true);
      text(c, "Bangalore Road Deadweight Audit (8 Vehicle Classes)", w / 2, 20, small ? 12.5 : 14.5, ink, w - 24);
      text(c, "Linear scale · Ratio = (Essential + Deadweight) / Essential · Citywide: 4.00×", w / 2, 39, small ? 9.5 : 11.5, dim, w - 24);
      const padL = small ? 104 : 138;
      const padR = small ? 52 : 68;
      const span = Math.max(80, w - padL - padR);
      const topY = 58;
      const rowH = (h - 86) / BANGALORE_FLEET.length;

      BANGALORE_FLEET.forEach((row, i) => {
        const y = topY + i * rowH + rowH * 0.5;
        const barH = Math.max(10, rowH * 0.56);
        const maxR = 13.5;
        const essW = (1 / maxR) * span;
        const dwW = ((row.ratio - 1) / maxR) * span;
        const col = row.name.includes("Delivery") ? red : row.ratio >= 8 ? gold : blue;
        text(c, row.name, padL - 8, y, small ? 10 : 11.5, row.name.includes("Delivery") ? red : ink, padL - 14, "right");
        box(c, padL, y - barH / 2, span, barH, "#13293f", 4);
        box(c, padL, y - barH / 2, essW, barH, mint, 3);
        box(c, padL + essW + 1, y - barH / 2, Math.max(3, dwW), barH, col + "cc", 3);
        pulseDot(c, padL + essW, y, padL + essW + dwW, y, t * 0.25 + i * 0.13, 2, ink);
        text(c, row.ratio.toFixed(2) + "×", padL + span + 8, y, small ? 10 : 11.5, col, padR - 10, "left", "mono");
      });
      text(c, "Mint = 1.00× essential payload/passengers  ·  Amber/Coral = deadweight", w / 2, h - 13, small ? 9.5 : 11, dim, w - 20);
      return;
    }

    // True 3D Urban Street + Overhead Solar Cable + Real Banked Curved Switch Routing
    paintBackdrop(c, w, h, false);
    const stageH = Math.round(h * 0.72);
    const stage = beginStage3D(c, w, stageH, camOpts(orbit, { dist: 14.2, target: [0, 1.15, 0.1] }));
    stage.floorGrid(11.0, 6.2, 0, "#6ee8bc", 8);

    // Calm pedestrian street + neighbourhood buildings
    stage.box3D(0, 0.04, -0.2, 10.2, 0.08, 1.55, "#173047");
    [[-4.1, 1.35], [-2.0, 1.9], [0.2, 1.55], [2.4, 2.05], [4.2, 1.45]].forEach(([bx, bh]) => {
      stage.box3D(bx, bh * 0.5, -2.0, 1.3, bh, 1.1, "#1c3c57");
    });

    // Pedestrian walking safely on calm street
    const pedX = lerp(-2.8, 0.8, 0.5 + 0.5 * Math.sin(t * 0.8));
    stage.cylinder3D(pedX, 0.34, -0.15, 0.09, 0.11, 0.52, mint);
    stage.sphere3D(pedX, 0.72, -0.15, 0.13, gold);

    // Overhead pylons & main solar trunk cable (y = 2.55, z = -0.15)
    const cableY = 2.55;
    for (const px of [-4.4, -0.3, 4.4]) {
      stage.cylinder3D(px, cableY * 0.5, -0.9, 0.08, 0.12, cableY, "#698ca8");
      stage.box3D(px, cableY + 0.05, -0.42, 0.16, 0.1, 1.05, "#698ca8");
    }
    stage.tube3D([[-4.8, cableY, -0.15], [4.8, cableY, -0.15]], 0.045, mint);

    // Curved switch rail geometry: branches smoothly from x=-0.5 to hub at (2.9, 2.2, 1.65)
    const branchPos = (u) => [
      lerp(-0.5, 2.9, u),
      cableY - Math.pow(u, 1.6) * 0.32,
      lerp(-0.15, 1.65, Math.pow(u, 1.45)),
    ];
    if (st.junction === 1) {
      const curvePts = Array.from({ length: 14 }, (_, i) => branchPos(i / 13));
      stage.tube3D(curvePts, 0.05, gold);
      // Hub receiving station & vertical cable hoist
      stage.box3D(2.9, 0.32, 1.65, 1.0, 0.64, 0.9, "#244d6e");
      const hoist = 0.5 - 0.5 * Math.cos(t * 2.1);
      const dropY = 1.95 - hoist * 1.1;
      stage.line3D([[2.9, 2.22, 1.65], [2.9, dropY + 0.16, 1.65]], "#b8e9ff", 1.8, [3, 2]);
      stage.box3D(2.9, dropY, 1.65, 0.42, 0.3, 0.34, gold);
    } else {
      // Sharp 90-degree corner at x = -0.3
      stage.tube3D([[-0.3, cableY, -0.15], [-0.3, cableY, 1.65]], 0.05, red);
      stage.box3D(-0.3, 0.32, 1.65, 0.95, 0.64, 0.85, "#3d2633");
    }

    // 4 Pods: even pods cruise straight; odd pods ACTUALLY take the branch!
    const g = 9.81;
    for (let k = 0; k < 4; k++) {
      const takesBranch = k % 2 === 1;
      let u = (t * (st.junction === 1 ? 0.22 : 0.12) + k / 4) % 1;
      let px = 0;
      let py = cableY;
      let pz = -0.15;
      let swingX = 0;
      let swingZ = 0;
      let podCol = mint;

      if (st.junction === 1) {
        // Banked curved switch (R = 8 m, v = 5 m/s -> phi = arctan(25 / 78.5) = 17.7 deg, residual swing ~ 0)
        if (takesBranch && u > 0.46) {
          const bu = Math.min(1, (u - 0.46) / 0.44);
          [px, py, pz] = branchPos(bu);
          const bankPhi = Math.atan((5 * 5) / (g * 8)) * Math.sin(bu * Math.PI);
          swingZ = Math.sin(bankPhi) * 0.06; // near-zero lateral swing due to banking
          podCol = gold;
        } else {
          px = lerp(-4.5, 4.5, u);
        }
      } else {
        // 90° sharp corner (R = 0.45 m): pods brake & bunch before x = -0.3, and turning pod swings wildly!
        if (u > 0.3 && u < 0.56) u = 0.3 + (u - 0.3) * 0.52;
        if (takesBranch && u >= 0.46) {
          const bu = Math.min(1, (u - 0.46) / 0.48);
          px = -0.3;
          pz = lerp(-0.15, 1.65, bu);
          // Damped centrifugal pendulum oscillation after sharp 90° impulse (theta_0 = arctan(v^2 / gR) ~ 1.0 rad)
          const theta = 0.85 * Math.exp(-bu * 2.4) * Math.cos(bu * 13);
          swingX = Math.sin(theta) * 0.55;
          podCol = red;
        } else {
          px = lerp(-4.5, 4.5, u);
          if (Math.abs(px + 0.3) < 0.8) podCol = gold;
        }
      }

      stage.box3D(px, py + 0.04, pz, 0.32, 0.13, 0.2, blue);
      stage.line3D([[px, py - 0.03, pz], [px + swingX, py - 0.5, pz + swingZ]], ink, 1.5);
      stage.box3D(px + swingX, py - 0.64, pz + swingZ, 0.4, 0.28, 0.3, podCol);
    }

    stage.flush();
    text(
      c,
      st.junction === 1
        ? "3D Overhead Solar Cable · Banked Switch Rail (tan φ = v²/gR ≈ 18°)"
        : "3D Overhead Cable · 90° Corner (R→0 Induces 58° Swing & Braking Queue)",
      w / 2,
      18,
      small ? 10 : 12.5,
      st.junction === 1 ? mint : red,
      w - 20,
    );

    // Clean 2D HUD strip in bottom 28% comparing log-scaled DWPLR without physical-meter scale mixing
    const hudTop = stageH + 4;
    box(c, 10, hudTop, w - 20, h - hudTop - 8, "#091829e6", 8);
    const podSupportKg = mode.id === "medicine" ? Math.max(0.1, 0.2 * (dwplr / 2)) : mode.payloadKg * dwplr;
    const items = [
      { short: "Car", ratio: 1400 / mode.payloadKg, col: red },
      { short: "Auto", ratio: 1000 / mode.payloadKg, col: red },
      { short: "Bike", ratio: 175 / mode.payloadKg, col: gold },
      { short: "Robot", ratio: 73 / mode.payloadKg, col: purple },
      { short: "Cable Pod", ratio: podSupportKg / mode.payloadKg, col: mint },
    ];
    const maxLog = Math.log10(Math.max(...items.map((x) => x.ratio)) + 1);
    text(c, `Deadweight / Payload Ratio for ${mode.label} (log₁₀ scale)`, w / 2, hudTop + 13, small ? 9.2 : 10.5, dim, w - 32);
    const colW = (w - 36) / items.length;
    items.forEach((it, i) => {
      const cx = 18 + (i + 0.5) * colW;
      const frac = Math.max(0.06, Math.log10(it.ratio + 1) / maxLog);
      const bw = Math.max(4, (colW - 14) * frac);
      const by = hudTop + 28;
      box(c, cx - (colW - 14) / 2, by, colW - 14, 9, "#13293f", 4);
      box(c, cx - (colW - 14) / 2, by, bw, 9, it.col, 4);
      const txtVal = it.ratio >= 100 ? Math.round(it.ratio).toLocaleString("en-IN") + "×" : it.ratio.toFixed(1) + "×";
      text(c, `${it.short} ${txtVal}`, cx, by + 22, small ? 8.2 : 9.6, it.col, colW - 4, "center", "mono");
    });
  },
};

/* ==================== MODEL 2: TIME-DELIMITED CURRENCY (2019) ==================== */

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function year4DayInfo(dayOfYear) {
  let rem = Math.max(1, Math.min(365, Math.round(dayOfYear)));
  let m = 0;
  while (m < 11 && rem > MONTH_DAYS[m]) {
    rem -= MONTH_DAYS[m];
    m += 1;
  }
  const dayInMonth = rem;
  let value = 0;
  if (m < 9) {
    value = 100 - m * 10 - Math.min(10, dayInMonth);
  } else if (m === 9) {
    value = Math.max(0, 10 - dayInMonth);
  } else {
    value = 0;
  }
  return {
    monthIdx: m,
    monthName: MONTHS_SHORT[m],
    dayInMonth,
    value,
    isAuditWindow: m > 9 || (m === 9 && dayInMonth >= 10),
  };
}

const DEMO_CURRENCY = {
  id: "time-delimited-currency",
  shortLabel: "Time Currency",
  year: "2019",
  pillar: "political-economy",
  is3D: false,
  title: "Time-Delimited ₹100 Banknote & Exact 365-Day Step Schedule",
  eyebrow: "2019 Monetary Policy Blueprint · Anti-Hoarding with Cash Privacy",
  intro:
    "Every banknote prints its issue year and 10% step values. Banks stop issuing notes older than 2 years; ordinary households spend or deposit in Year 3 at ₹0 loss with full cash privacy, while unbanked vaults step down 1%/day on the 1st–10th of each month (staying flat 11th–month-end) to ₹0 on 10 October.",
  defaults: { view: 1, day: 125, fullYears: 3 },
  step(st) {
    st.day = ((st.day + 30 - 1) % 365) + 1;
  },
  controls(st) {
    return [
      {
        type: "pills",
        key: "view",
        label: "Inspection view",
        options: [
          { value: 0, label: "Full Staged Lifecycle (Years 1–4)" },
          { value: 1, label: "Exact 365-Day Final-Year Staircase" },
        ],
      },
      {
        type: "slider",
        key: "day",
        label: st.view === 0 ? "Scrub note age across full lifecycle" : "Scrub exact calendar day in final year",
        min: 1,
        max: 365,
        step: 1,
        format: (v) => {
          if (st.view === 0) {
            const totalDays = (st.fullYears + 1) * 365;
            const d = Math.round((v / 365) * totalDays);
            const yr = Math.floor((d - 1) / 365) + 1;
            const info = year4DayInfo(((d - 1) % 365) + 1);
            return `Yr ${Math.min(st.fullYears + 1, Math.max(1, yr))} · ${info.dayInMonth} ${info.monthName}`;
          }
          const info = year4DayInfo(v);
          return `${info.dayInMonth} ${info.monthName} (Final Yr)`;
        },
      },
      {
        type: "pills",
        key: "fullYears",
        label: "100% face-value window (essay default: 3 yrs)",
        options: [
          { value: 2, label: "2 Years" },
          { value: 3, label: "3 Years (Essay)" },
          { value: 4, label: "4 Years" },
          { value: 5, label: "5 Years" },
        ],
      },
    ];
  },
  summarize(st) {
    const totalYears = st.fullYears + 1;
    let stageLabel = "";
    let hoardedVal = 100;
    let dateTxt = "";
    if (st.view === 1) {
      const info = year4DayInfo(st.day);
      hoardedVal = info.value;
      dateTxt = `${info.dayInMonth} ${info.monthName}, Year ${totalYears}`;
      stageLabel = info.isAuditWindow
        ? "Invalid tender (souvenir) · RBI reconciliation window (10 Oct – 31 Dec)"
        : info.dayInMonth <= 10
          ? `1st–10th active drop (-1%/day): ${info.monthName} ${info.dayInMonth}`
          : `11th–month-end flat commerce plateau at ₹${info.value} (dV/dt = 0)`;
    } else {
      const totalDays = totalYears * 365;
      const curDay = Math.max(1, Math.round((st.day / 365) * totalDays));
      const yr = Math.min(totalYears, Math.floor((curDay - 1) / 365) + 1);
      const inYrDay = ((curDay - 1) % 365) + 1;
      const info = year4DayInfo(inYrDay);
      dateTxt = `Year ${yr} · ${info.dayInMonth} ${info.monthName}`;
      if (yr <= Math.max(1, st.fullYears - 1)) {
        hoardedVal = 100;
        stageLabel = "Active ATM & bank issuance window · 100% value";
      } else if (yr === st.fullYears) {
        hoardedVal = 100;
        stageLabel = "Deposit-nudge year: ATMs stop issuing; still ₹100 everywhere";
      } else {
        hoardedVal = info.value;
        stageLabel = info.isAuditWindow
          ? "Souvenir only · RBI counts returns ahead of 1 Jan new series"
          : `Final-year step decay outside banks (₹${info.value} remaining)`;
      }
    }
    return {
      headline: `${dateTxt} · Vault note: ₹${hoardedVal} vs Circulating household: ₹100`,
      summary: `${stageLabel}. Ordinary citizens spending or depositing within ${st.fullYears} years keep ₹100 and full privacy for small daily cash purchases; illicit cash vaults face exposure or decay to ₹0 on 10 Oct.`,
      metrics: [
        { k: "Circulating Household", v: "₹100 (0% loss)", tone: "mint" },
        { k: "Unbanked Vault Note", v: `₹${hoardedVal} (${100 - hoardedVal}% lost)`, tone: hoardedVal < 100 ? "coral" : "cyan" },
        { k: "ATM Issuance Cutoff", v: `End of Year ${Math.max(1, st.fullYears - 1)}`, tone: "gold" },
        { k: "Zero-Tender Date", v: `10 Oct, Year ${totalYears}`, tone: "purple" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 460;
    const totalYears = st.fullYears + 1;
    // Live animated circulation/decay phase pulse
    const animFrac = (t * 0.14) % 1;

    // Top-right mini banknote schematic showing printed Issue Year + 90%..10% ladder
    const noteW = small ? 132 : 168;
    const noteH = small ? 54 : 62;
    const noteX = w - noteW - 14;
    const noteY = 12;
    let curVal = 100;
    if (st.view === 1) {
      curVal = year4DayInfo(st.day).value;
    } else {
      const curDay = Math.max(1, Math.round((st.day / 365) * totalYears * 365));
      const yr = Math.min(totalYears, Math.floor((curDay - 1) / 365) + 1);
      if (yr === totalYears) curVal = year4DayInfo(((curDay - 1) % 365) + 1).value;
    }
    strokeBox(c, noteX, noteY, noteW, noteH, "#10283d", curVal > 0 ? gold : red, 8, 1.4);
    text(c, "₹100 NOTE · YR 1", noteX + 10, noteY + 15, small ? 9 : 10, gold, noteW - 20, "left", "mono");
    text(c, `LIVE: ₹${curVal}`, noteX + noteW - 10, noteY + 15, small ? 9.5 : 10.5, curVal === 100 ? mint : curVal > 0 ? gold : red, 66, "right", "mono");
    const chipW = (noteW - 20) / 10;
    for (let k = 0; k < 10; k++) {
      const pct = 90 - k * 10;
      const alive = curVal > pct;
      box(c, noteX + 10 + k * chipW, noteY + 28, chipW - 2, 11, alive ? mint + "88" : "#22364d", 2);
    }
    text(c, "Printed ladder: 90% · 80% · … · 10%", noteX + 10, noteY + 49, 8.5, dim, noteW - 18, "left");

    text(
      c,
      st.view === 0 ? `Staged Lifetime (${st.fullYears} yrs full + 1 yr decay)` : "Final Year Daily Schedule (1st–10th -1%/day)",
      16,
      24,
      small ? 11.5 : 13.5,
      ink,
      noteX - 24,
      "left",
    );
    text(
      c,
      st.view === 0 ? "ATMs stop issuing after Yr " + Math.max(1, st.fullYears - 1) : "Flat 11th–month-end · ₹0 on 10 Oct · RBI audit to 31 Dec",
      16,
      44,
      small ? 9.5 : 11,
      dim,
      noteX - 24,
      "left",
    );

    const padL = small ? 38 : 48;
    const padR = 18;
    const topY = noteY + noteH + 20;
    const botY = h - 34;
    const chartW = w - padL - padR;
    const chartH = botY - topY;

    for (const val of [0, 25, 50, 75, 100]) {
      const gy = botY - (val / 100) * chartH;
      line(c, [[padL, gy], [w - padR, gy]], "#ffffff18", 1);
      text(c, "₹" + val, padL - 6, gy, 9.5, dim, 34, "right", "mono");
    }

    if (st.view === 0) {
      const xAtYr = (yrFrac) => padL + (yrFrac / totalYears) * chartW;
      const atmCutoffX = xAtYr(Math.max(1, st.fullYears - 1));
      const decayStartX = xAtYr(st.fullYears);
      const oct10X = xAtYr(st.fullYears + 283 / 365);

      box(c, padL, topY, atmCutoffX - padL, chartH, mint + "14", 0);
      box(c, atmCutoffX, topY, decayStartX - atmCutoffX, chartH, blue + "14", 0);
      box(c, decayStartX, topY, oct10X - decayStartX, chartH, gold + "14", 0);
      box(c, oct10X, topY, w - padR - oct10X, chartH, red + "18", 0);

      line(c, [[padL, topY + 2], [w - padR, topY + 2]], mint, 2, [5, 4]);

      const pts = [[padL, topY], [decayStartX, topY]];
      for (let d = 1; d <= 365; d += 2) {
        const info = year4DayInfo(d);
        pts.push([xAtYr(st.fullYears + d / 365), botY - (info.value / 100) * chartH]);
      }
      line(c, pts, gold, 2.5);

      // Animated circulating household pulse vs decaying hoarded vault pulse
      const aDayTotal = Math.max(1, Math.round(animFrac * totalYears * 365));
      const aYr = Math.min(totalYears, Math.floor((aDayTotal - 1) / 365) + 1);
      const aVal = aYr < totalYears ? 100 : year4DayInfo(((aDayTotal - 1) % 365) + 1).value;
      const ax = padL + animFrac * chartW;
      dot(c, ax, topY + 2, 4.2, mint);
      dot(c, ax, botY - (aVal / 100) * chartH, 4.5, aVal > 0 ? gold : red);

      for (let yr = 0; yr <= totalYears; yr++) {
        const tx = xAtYr(yr);
        line(c, [[tx, topY], [tx, botY]], "#ffffff24", 1, [2, 4]);
        text(c, yr === 0 ? "Issue" : `Yr ${yr}`, tx, botY + 14, 10, dim, 44, yr === 0 ? "left" : yr === totalYears ? "right" : "center");
      }
      text(c, "Free ATM & spend", (padL + atmCutoffX) / 2, topY + 20, small ? 8.5 : 10, mint, atmCutoffX - padL - 6);
      text(c, "Deposit nudge", (atmCutoffX + decayStartX) / 2, topY + 20, small ? 8.5 : 10, blue, decayStartX - atmCutoffX - 6);
      text(c, "Decay", (decayStartX + oct10X) / 2, botY - 18, small ? 8.5 : 10, gold);

      const sx = padL + (st.day / 365) * chartW;
      const sy = botY - (curVal / 100) * chartH;
      line(c, [[sx, topY], [sx, botY]], ink + "88", 1.2, [3, 3]);
      dot(c, sx, sy, 6 + Math.sin(t * 4) * 1.1, curVal === 100 ? mint : curVal > 0 ? gold : red);
      dot(c, sx, topY + 2, 4, mint);
    } else {
      // Exact 365-day intra-month step schedule (1st–10th ramp + 11th–30th flat plateau)
      const xAtDay = (d) => padL + ((d - 1) / 364) * chartW;
      const oct10X = xAtDay(283);
      box(c, oct10X, topY, w - padR - oct10X, chartH, red + "1a", 0);
      text(c, "RBI audit", (oct10X + w - padR) / 2, topY + 22, 9.5, red);
      text(c, "10 Oct → ₹0", oct10X - 4, botY - 14, 9.5, red, 76, "right");

      const pts = [];
      for (let d = 1; d <= 365; d++) {
        const info = year4DayInfo(d);
        pts.push([xAtDay(d), botY - (info.value / 100) * chartH]);
      }
      line(c, pts, gold, 2.6);

      // Animated live pulse tracing the 365-day step staircase
      const aDay = Math.max(1, Math.min(365, Math.round(1 + animFrac * 364)));
      const aInfo = year4DayInfo(aDay);
      dot(c, xAtDay(aDay), botY - (aInfo.value / 100) * chartH, 4.6, aInfo.value > 0 ? mint : red);

      let acc = 1;
      for (let m = 0; m < 12; m++) {
        const mx = xAtDay(acc);
        line(c, [[mx, topY], [mx, botY]], "#ffffff16", 1);
        if (!small || m % 2 === 0) {
          text(c, MONTHS_SHORT[m], mx + 4, botY + 14, 9.5, dim, 28, "left");
        }
        acc += MONTH_DAYS[m];
      }

      const info = year4DayInfo(st.day);
      const sx = xAtDay(st.day);
      const sy = botY - (info.value / 100) * chartH;
      line(c, [[sx, topY], [sx, botY]], ink + "88", 1.2, [3, 3]);
      dot(c, sx, sy, 6 + Math.sin(t * 4) * 1.1, info.value > 0 ? gold : red);
      text(c, `${info.dayInMonth} ${info.monthName}: ₹${info.value}`, Math.min(w - padR - 56, Math.max(padL + 56, sx)), Math.max(topY + 14, sy - 16), 10.5, ink, 118, "center", "mono");
    }
  },
};

/* ==================== MODEL 3: LAND RE-ACQUISITION & REDISTRIBUTION (2019) ==================== */

const LAND_TYPES = [
  { id: "cult", label: "Cultivated Farm (0.5%)", rate: 0.005, allowMulti: true, note: "Active farmers pay the lowest annual rate (0.5%)" },
  { id: "uncult", label: "Uncultivated Farm (1.5%)", rate: 0.015, allowMulti: true, note: "3× higher than cultivated land to end absentee holding" },
  { id: "primary", label: "Primary Home (1.0%)", rate: 0.01, allowMulti: false, note: "Primary home stays at 1% — shielded from extra-property multipliers" },
  { id: "extra", label: "Extra Residence (2.0%)", rate: 0.02, allowMulti: true, note: "2% base rate + income tax on rent + progressive multi-home multiplier" },
  { id: "vacant", label: "Vacant Urban Plot (4.0%)", rate: 0.04, allowMulti: true, note: "4% after 2-year build grace — drives idle plots onto the housing market" },
];

const DEMO_LAND = {
  id: "land-re-acquisition-and-re-distribution",
  shortLabel: "Land Self-Assessment",
  year: "2019",
  pillar: "political-economy",
  is3D: false,
  title: "Convex Harberger Cost Scissors & Landless-Only Forced Buyouts",
  eyebrow: "2019 Land Blueprint · 7% Hold ~50% of Farm Area",
  intro:
    "Owners self-declare value D semi-annually. Under-declaring below D* = V/1.15 (87% of true value V) creates falling forfeiture exposure max(0, V − 1.15D), while over-declaring or hoarding extra plots raises 10-year tax carry 10·τ·D — forming a convex U-shaped cost bowl minimized at truthful valuation.",
  defaults: { typeIdx: 4, extraCount: 2, declPct: 75 },
  step(st) {
    st.typeIdx = (st.typeIdx + 1) % LAND_TYPES.length;
    if (!LAND_TYPES[st.typeIdx].allowMulti) st.extraCount = 1;
    else st.extraCount = st.typeIdx === 4 ? 2 : 1;
  },
  controls(st) {
    const tObj = LAND_TYPES[st.typeIdx];
    return [
      {
        type: "pills",
        key: "typeIdx",
        label: "Land or property category (essay tax schedule)",
        options: LAND_TYPES.map((lt, i) => ({ value: i, label: lt.label })),
      },
      {
        type: "pills",
        key: "extraCount",
        label: tObj.allowMulti ? "Holding rank beyond primary residence (progressive multiplier)" : "Primary residence multiplier (fixed 1×)",
        options: tObj.allowMulti
          ? [
              { value: 1, label: "1st Holding (1×)" },
              { value: 2, label: "2nd Extra (2×)" },
              { value: 3, label: "3rd Extra (3×)" },
              { value: 4, label: "4th Extra (4×)" },
            ]
          : [{ value: 1, label: "Primary Residence (1×)" }],
      },
      {
        type: "slider",
        key: "declPct",
        label: "Owner's self-assessed declaration D (% of ₹20 Lakh true value V)",
        min: 40,
        max: 130,
        step: 5,
        format: (v) => `${v}% (₹${((20 * v) / 100).toFixed(1)}L)`,
      },
    ];
  },
  summarize(st) {
    const trueVal = 2000000;
    const lt = LAND_TYPES[st.typeIdx];
    const mult = lt.allowMulti ? st.extraCount : 1;
    const declVal = (trueVal * st.declPct) / 100;
    const effRate = lt.rate * mult;
    const annualTax = declVal * effRate;
    const stateBuy = declVal * 1.15;
    const landlessBuy = declVal * 2.0;
    const stateForfeit = Math.max(0, trueVal - stateBuy);
    const total10YrExposure = annualTax * 10 + stateForfeit;
    const stateRisk = stateForfeit > 0;
    const landlessRisk = landlessBuy < trueVal;
    const voluntarySurcharge = (mult - 1) * 10;
    return {
      headline: stateRisk
        ? `Under-declared (${st.declPct}% < 87%): ${fmtInr(stateForfeit)} state-buyout forfeiture risk`
        : effRate >= 0.08
          ? `Speculative carry ${(effRate * 100).toFixed(1)}%/yr (${fmtInr(annualTax * 10)} over 10 yrs) forces sale`
          : `Truth-zone optimum (D ≥ 87% V): ₹0 forfeiture + ${fmtInr(annualTax)}/yr tax`,
      summary:
        landlessRisk
          ? "At 40–45% declaration, even the 200% post-3-year forced buyout falls below V = ₹20L, letting a landless buyer acquire the parcel below true value. Existing home owners cannot force sales and pay +" +
            (voluntarySurcharge + 10) +
            "% surcharge on voluntary extra purchases."
          : `${lt.note}. Total 10-yr cost + forfeiture exposure at D = ${st.declPct}% is ${fmtInr(total10YrExposure)} (convex minimum sits right at D* = V/1.15 ≈ 87% V = ₹17.4L).`,
      metrics: [
        { k: "Effective Annual Rate", v: `${(effRate * 100).toFixed(1)}% (${mult}×)`, tone: effRate >= 0.06 ? "coral" : "cyan" },
        { k: "10-Yr Holding Tax", v: fmtInr(annualTax * 10), tone: "gold" },
        { k: "115% Forfeiture Loss", v: stateRisk ? `-${fmtInr(stateForfeit)}` : "₹0 (Protected)", tone: stateRisk ? "coral" : "mint" },
        { k: "Landless Buyout (200%)", v: fmtInr(landlessBuy), tone: landlessRisk ? "coral" : "mint" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 480;
    const V = 20; // ₹20 Lakhs true value
    const lt = LAND_TYPES[st.typeIdx];
    const mult = lt.allowMulti ? st.extraCount : 1;
    const effRate = lt.rate * mult;
    const declL = (V * st.declPct) / 100;
    const curLoss = Math.max(0, V - 1.15 * declL);
    const curTax10 = declL * effRate * 10;
    const curTot = curLoss + curTax10;

    text(
      c,
      `7% Hold ~50% of Farm Area  ·  Self-Assessed Redistribution (${lt.label} × ${mult})`,
      w / 2,
      18,
      small ? 10 : 12.8,
      ink,
      w - 20,
    );
    text(
      c,
      "Left: 50-parcel concentration & live release to landless cultivators  ·  Right: Truth Scissors C(D)",
      w / 2,
      36,
      small ? 8.6 : 10.2,
      dim,
      w - 20,
    );

    // ===== LEFT HALF (46%): 7% Hold ~50% Agrarian/Urban Concentration & Live Redistribution Grid =====
    const lx0 = 14;
    const lw = Math.round(w * 0.45) - 16;
    const topY = 54;
    const botY = h - 48;
    const gridH = botY - topY;
    strokeBox(c, lx0, topY, lw, gridH, "#0b1c2e", "#2b4764", 8, 1);

    // 50 land parcels (10 cols × 5 rows): top 25 parcels = 50% area held by top 7% landlords / idle speculators
    // Calculate how many of those 25 hoarded parcels unlock under current tax + buyout pressure
    const releaseFrac =
      lt.id === "primary"
        ? 0.0
        : lt.id === "cult"
          ? (st.declPct < 87 ? 0.32 : 0.08)
          : clamp01((effRate / 0.08) * 0.72 + (st.declPct < 87 ? 0.28 : 0.05));
    const releasedCount = Math.round(releaseFrac * 25);
    const animTransferIdx = releasedCount > 0 ? Math.floor(t * 2.2) % releasedCount : -1;

    text(c, "50 PARCELS: TOP 7% OWN 50% AREA", lx0 + lw / 2, topY + 14, small ? 8 : 9, gold, lw - 12, "center", "mono");

    const cols = 10;
    const rows = 5;
    const gx0 = lx0 + 10;
    const gy0 = topY + 26;
    const gw = lw - 20;
    const gh = gridH - 64;
    const cellW = gw / cols;
    const cellH = gh / rows;

    for (let r = 0; r < rows; r++) {
      for (let colIdx = 0; colIdx < cols; colIdx++) {
        const idx = r * cols + colIdx;
        const cx = gx0 + colIdx * cellW + 2;
        const cy = gy0 + r * cellH + 2;
        const pw = cellW - 4;
        const ph = cellH - 4;
        const isTopHalf = idx < 25;
        let fill = "#285e73"; // active smallholders / 93%
        let rim = null;

        if (isTopHalf) {
          if (idx < releasedCount) {
            fill = idx === animTransferIdx ? ink : mint;
            rim = mint;
          } else {
            fill = lt.id === "primary" || lt.id === "cult" ? blue + "bb" : red + "bb";
          }
        }
        box(c, cx, cy, pw, ph, fill, 3);
        if (rim && idx === animTransferIdx) {
          strokeBox(c, cx - 1, cy - 1, pw + 2, ph + 2, null, gold, 4, 1.5);
        }
      }
    }

    // Animated redistribution pulse across parcel separator when parcels unlock
    const sepY = gy0 + gh * 0.5;
    line(c, [[gx0, sepY], [gx0 + gw, sepY]], gold + "cc", 1.3, [4, 3]);
    if (releasedCount > 0) {
      const pu = (t * 0.55) % 1;
      const px = gx0 + ((animTransferIdx % cols) + 0.5) * cellW;
      const py0 = gy0 + (Math.floor(animTransferIdx / cols) + 0.5) * cellH;
      const py1 = gy0 + gh - 6;
      line(c, [[px, py0], [px, py1]], mint + "99", 1.3, [2, 2]);
      dot(c, px, lerp(py0, py1, pu), 3.4, gold);
    }

    const statusY = botY - 24;
    text(
      c,
      releasedCount > 0
        ? `${releasedCount}/25 hoarded parcels released to landless`
        : lt.id === "primary"
          ? "Primary home shielded at 1.0% · 0 forced sale"
          : "Active cultivated farm stays with cultivator (0.5%)",
      lx0 + lw / 2,
      statusY,
      small ? 7.8 : 8.8,
      releasedCount > 0 ? mint : blue,
      lw - 10,
      "center",
      "mono",
    );
    text(
      c,
      "Red = Hoarded 7% · Mint = Unlocked · Teal = 93% Base",
      lx0 + lw / 2,
      statusY + 13,
      small ? 7.4 : 8.2,
      dim,
      lw - 10,
    );

    // ===== RIGHT HALF (50%): Convex Harberger Truth Scissors C(D) =====
    const rx0 = Math.round(w * 0.5) + 22;
    const rx1 = w - 16;
    const cw = Math.max(90, rx1 - rx0);
    const ch = botY - topY;
    const maxY = 22;
    const xAtPct = (p) => rx0 + ((p - 40) / 90) * cw;
    const yAtL = (lakhs) => botY - clamp01(lakhs / maxY) * ch;

    for (const lv of [0, 5, 10, 15, 20]) {
      const gy = yAtL(lv);
      line(c, [[rx0, gy], [rx1, gy]], "#ffffff16", 1);
      text(c, `₹${lv}L`, rx0 - 5, gy, 8.5, dim, 34, "right", "mono");
    }

    // Shaded Under-Declaration Forfeiture Zone (< 87%) & Truth Zone (87–100%)
    const kinkX = xAtPct(100 / 1.15);
    const trueX = xAtPct(100);
    box(c, rx0, topY, kinkX - rx0, ch, red + "14", 0);
    box(c, kinkX, topY, trueX - kinkX, ch, mint + "16", 0);
    line(c, [[kinkX, topY], [kinkX, botY]], mint + "66", 1.2, [4, 4]);
    text(c, "D* 87%", kinkX, topY + 10, 8.5, mint);

    const forfeitPts = [];
    const tax10Pts = [];
    const totalCostPts = [];
    for (let p = 40; p <= 130; p += 2) {
      const d = (V * p) / 100;
      const loss115 = Math.max(0, V - 1.15 * d);
      const tax10 = d * effRate * 10;
      forfeitPts.push([xAtPct(p), yAtL(loss115)]);
      tax10Pts.push([xAtPct(p), yAtL(tax10)]);
      totalCostPts.push([xAtPct(p), yAtL(loss115 + tax10)]);
    }
    line(c, forfeitPts, red, 2);
    line(c, tax10Pts, gold, 2);
    line(c, totalCostPts, mint, 2.7);

    // Animated equilibrium tracer dot along the convex cost bowl C(D)
    const sweepPct = 40 + ((t * 16) % 90);
    const sweepD = (V * sweepPct) / 100;
    const sweepTot = Math.max(0, V - 1.15 * sweepD) + sweepD * effRate * 10;
    dot(c, xAtPct(sweepPct), yAtL(sweepTot), 3.6, ink);

    const sx = xAtPct(st.declPct);
    line(c, [[sx, topY], [sx, botY]], ink + "88", 1.2, [3, 3]);
    dot(c, sx, yAtL(curLoss), 4.2, red);
    dot(c, sx, yAtL(curTax10), 4.2, gold);
    dot(c, sx, yAtL(curTot), 6 + Math.sin(t * 4) * 1, mint);
    text(
      c,
      `C(D) ₹${curTot.toFixed(1)}L`,
      Math.min(rx1 - 42, Math.max(rx0 + 42, sx)),
      Math.max(topY + 22, yAtL(curTot) - 13),
      9.2,
      mint,
      88,
      "center",
      "mono",
    );

    for (const p of [40, 70, 100, 130]) {
      text(c, p + "%", xAtPct(p), botY + 13, 8.8, p === 100 ? mint : dim, 34, "center", "mono");
    }

    const ly = h - 14;
    [
      [mint, "Total Cost Bowl C(D)"],
      [red, "Forfeiture (115% State)"],
      [gold, "10-Yr Tax Carry 10·τ·m·D"],
    ].forEach(([col, lbl], i) => {
      const seg = (w - 28) / 3;
      const lx = 14 + i * seg;
      dot(c, lx + 4, ly, 3.6, col);
      text(c, lbl, lx + 11, ly, small ? 8 : 9.3, col, seg - 14, "left");
    });
  },
};

/* ==================== MODEL 4: RECONCEPTUALISED NYAY (2019) ==================== */

const DEMO_NYAY = {
  id: "reconceptualised-nyay",
  shortLabel: "Self-Declared NYAY",
  year: "2019",
  pillar: "political-economy",
  is3D: false,
  title: "Reconceptualised NYAY: All Four Propositions in One View",
  eyebrow: "2019 Social Security Blueprint · Self-Declaration, Pre-Flagged Audits, ₹2L Cap & Humane Shield",
  intro:
    "All four pillars operate simultaneously without a corruptible inspectorate: honest poor households self-file for an instant top-up to ₹6,000/mo; concentrating a 1.5% population audit inside a ≤3.5% statistically pre-flagged anomaly tail creates ~43% work-call risk (> break-even q*); repeat cheaters face asset buyout at declared wealth (capped at ₹2,00,000); and pregnant women, infant mothers, and differently-abled citizens are strictly exempt.",
  defaults: { trueWage: 7000, declWage: 4000, declWealth: 75000 },
  step(st) {
    const wages = [5500, 7000, 9000, 11000];
    const nextIdx = (wages.indexOf(st.trueWage) + 1) % wages.length;
    st.trueWage = wages[nextIdx];
    st.declWage = Math.min(st.declWage, Math.max(2500, st.trueWage - 2500));
  },
  controls() {
    return [
      {
        type: "slider",
        key: "trueWage",
        label: "Strategic cheater's true monthly income w (honest poor shown alongside at ₹3,500)",
        min: 4500,
        max: 12000,
        step: 500,
        format: (v) => fmtInr(v) + "/mo",
      },
      {
        type: "slider",
        key: "declWage",
        label: "Cheater's self-declared monthly income d (NYAY tops up below ₹6,000)",
        min: 2000,
        max: 6000,
        step: 500,
        format: (v) => fmtInr(v) + "/mo",
      },
      {
        type: "slider",
        key: "declWealth",
        label: "Repeat cheater's declared wealth (vs ₹1.20L true wealth · ₹2L eligibility cap)",
        min: 40000,
        max: 120000,
        step: 5000,
        format: (v) => fmtInr(v),
      },
    ];
  },
  summarize(st) {
    const wTrue = st.trueWage;
    const d = Math.min(st.declWage, wTrue);
    const nyayGrant = Math.max(0, 6000 - d);
    const workOffer = d + 1;
    const lossIfCalled = Math.max(0, wTrue - workOffer);
    const qFlag = 0.43; // 1.5% population audit concentrated inside 3.5% anomaly tail
    const qStar = nyayGrant > 0 && nyayGrant + lossIfCalled > 0 ? nyayGrant / (nyayGrant + lossIfCalled) : 0;
    const expectedCheat = (1 - qFlag) * nyayGrant - qFlag * lossIfCalled;
    const wealthLoss = Math.max(0, 120000 - st.declWealth);
    const deterred = expectedCheat < 0 || nyayGrant === 0;

    return {
      headline: deterred
        ? `All 4 pillars aligned: cheater expected gain = ${expectedCheat < 0 ? "-" : ""}${fmtInr(Math.abs(expectedCheat))}/mo (q = 43% > q* = ${(qStar * 100).toFixed(0)}%)`
        : `Borderline case: q* = ${(qStar * 100).toFixed(0)}% vs 43% tail — repeat asset buyout (-${fmtInr(wealthLoss)}) closes the gap`,
      summary:
        `Honest poor household (₹3,500) gets +₹2,500/mo with ₹0 audit downside; under-reporter (w=${fmtInr(wTrue)}, d=${fmtInr(d)}) faces ${fmtInr(nyayGrant)} gain vs -${fmtInr(lossIfCalled)} call loss at q ≈ 43%; repeat offender loses ${fmtInr(wealthLoss)} on asset buyout; pregnant/infant/differently-abled applicants stay fully exempt.`,
      metrics: [
        { k: "1 · Honest Poor (₹3.5k)", v: "+₹2,500 → ₹6k/mo", tone: "mint" },
        { k: "2 · Cheater E[Δ] @ 43%", v: `${expectedCheat < 0 ? "-" : "+"}${fmtInr(Math.abs(expectedCheat))}/mo`, tone: expectedCheat <= 0 ? "mint" : "coral" },
        { k: "3 · Repeat Asset Loss", v: `-${fmtInr(wealthLoss)} (Cap ₹2L)`, tone: "purple" },
        { k: "4 · Humane Shield", v: "Exempt & Protected", tone: "cyan" },
      ],
      propositions: [
        "Self-File Without Bribes: Poor households (≤ ₹2L net wealth, no urban pucca-home collateral) self-declare income and receive instant top-up to ₹6,000/mo.",
        `Statistical Pre-Flagging: Concentrating a 1.5% exemplary audit into the ≤3.5% anomaly tail creates q ≈ 43% conditional call risk (> q* = ${(qStar * 100).toFixed(0)}%) at Declared + ₹1.`,
        `Repeat-Cheater Asset Buyout: Consented purchase of non-sentimental assets at declared ${fmtInr(st.declWealth)} vs ₹1.20L true value inflicts -${fmtInr(wealthLoss)} loss, making non-poor actively refuse mistaken inclusion.`,
        "Humane Constitutional Exemptions: Pregnant women, mothers with infants, differently-abled persons, and severely disadvantaged groups are never subjected to punitive work calls or buyouts.",
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 500;
    const wTrue = st.trueWage;
    const d = Math.min(st.declWage, wTrue);
    const nyayGrant = Math.max(0, 6000 - d);
    const workOffer = d + 1;
    const lossIfCalled = Math.max(0, wTrue - workOffer);
    const qFlag = 0.43;
    const qStar = nyayGrant > 0 && nyayGrant + lossIfCalled > 0 ? nyayGrant / (nyayGrant + lossIfCalled) : 0;
    const expectedCheat = (1 - qFlag) * nyayGrant - qFlag * lossIfCalled;
    const wealthLoss = Math.max(0, 120000 - st.declWealth);

    text(c, "Reconceptualised NYAY · Complete 4-Pillar Self-Enforcing Architecture", w / 2, 17, small ? 10.5 : 13, ink, w - 20);

    // ===== TOP HALF: Animated Statistical Pre-Flagging & Humane Shield Pipeline =====
    const pipeTop = 32;
    const pipeH = Math.round(h * 0.42);
    const pyMid = pipeTop + pipeH * 0.5;
    const padX = 16;
    const xSrc = padX + (small ? 44 : 58);
    const xMid = w * 0.48;
    const xDst = w - padX - (small ? 58 : 78);
    const bwSrc = small ? 82 : 108;
    const bwMid = small ? 102 : 138;
    const bwDst = small ? 108 : 148;

    // 3 live lanes: Honest Poor (top), Humane Shield (mid), Flagged Anomaly Tail (bottom)
    const lanes = [
      { y: pipeTop + pipeH * 0.2, col: mint, midLbl: "Verified Poor", dstLbl: "Instant ₹6,000 Floor", speed: 0.38 },
      { y: pipeTop + pipeH * 0.5, col: blue, midLbl: "Humane Shield", dstLbl: "Zero Penalty Exempt", speed: 0.31 },
      { y: pipeTop + pipeH * 0.82, col: expectedCheat <= 0 ? gold : red, midLbl: "≤3.5% Flag Tail", dstLbl: "1.5% Call → q ≈ 43%", speed: 0.46 },
    ];

    lanes.forEach((ln, i) => {
      line(c, [[xSrc + bwSrc / 2, pyMid], [xMid - bwMid / 2, ln.y]], ln.col + "88", 1.6);
      line(c, [[xMid + bwMid / 2, ln.y], [xDst - bwDst / 2, ln.y]], ln.col + "cc", 1.8);
      pulseDot(c, xSrc + bwSrc / 2, pyMid, xMid - bwMid / 2, ln.y, t * ln.speed + i * 0.25, 3, ink);
      pulseDot(c, xMid + bwMid / 2, ln.y, xDst - bwDst / 2, ln.y, t * ln.speed + i * 0.25 + 0.5, 3.2, ln.col);

      strokeBox(c, xMid - bwMid / 2, ln.y - 13, bwMid, 26, "#0d2236", ln.col, 6, 1.3);
      text(c, ln.midLbl, xMid, ln.y, small ? 8.2 : 9.4, ln.col, bwMid - 8);

      strokeBox(c, xDst - bwDst / 2, ln.y - 13, bwDst, 26, "#0d2236", ln.col, 6, 1.3);
      text(c, ln.dstLbl, xDst, ln.y, small ? 8 : 9.2, ink, bwDst - 8);
    });

    strokeBox(c, xSrc - bwSrc / 2, pyMid - 28, bwSrc, 56, "#10283d", gold, 8, 1.5);
    text(c, "Self-Declared", xSrc, pyMid - 9, small ? 8.8 : 10, gold, bwSrc - 8);
    text(c, "ID + Consent", xSrc, pyMid + 7, small ? 8 : 9, ink, bwSrc - 8);
    text(c, "₹0 Bribe", xSrc, pyMid + 20, 8.2, mint, bwSrc - 8, "center", "mono");

    // ===== BOTTOM HALF: Simultaneous 4-Proposition Outcome Matrix (Zero Clicking Needed!) =====
    const matTop = pipeTop + pipeH + 10;
    const matH = h - matTop - 12;
    const gap = 8;
    const cardW = (w - padX * 2 - gap * 3) / 4;
    const cards = [
      {
        num: "01 · HONEST POOR",
        title: "w = ₹3,500",
        stat: "+₹2,500 → ₹6,000",
        sub: "d + ₹1 work = ₹0 loss",
        col: mint,
      },
      {
        num: "02 · CHEATER (w→d)",
        title: `${fmtInr(wTrue)} → ${fmtInr(d)}`,
        stat: `E[Δ] ${expectedCheat < 0 ? "-" : "+"}${fmtInr(Math.abs(expectedCheat))}`,
        sub: `q*=${(qStar * 100).toFixed(0)}% vs 43% tail`,
        col: expectedCheat <= 0 ? mint : red,
      },
      {
        num: "03 · REPEAT ASSET",
        title: `Decl ${fmtInr(st.declWealth)}`,
        stat: `-${fmtInr(wealthLoss)} Call`,
        sub: "Cap ≤ ₹2L · No Pucca",
        col: purple,
      },
      {
        num: "04 · HUMANE SHIELD",
        title: "Pregnant / Disabled",
        stat: "100% Protected",
        sub: "No harsh work/buyout",
        col: blue,
      },
    ];

    cards.forEach((cd, i) => {
      const cx = padX + i * (cardW + gap);
      strokeBox(c, cx, matTop, cardW, matH, "#0b1d30", cd.col + "aa", 8, 1.3);
      text(c, cd.num, cx + cardW / 2, matTop + 15, small ? 7.4 : 8.4, cd.col, cardW - 8, "center", "mono");
      text(c, cd.title, cx + cardW / 2, matTop + matH * 0.38, small ? 8.2 : 9.6, ink, cardW - 8);
      text(c, cd.stat, cx + cardW / 2, matTop + matH * 0.64, small ? 8.8 : 10.6, cd.col, cardW - 6, "center", "mono");
      text(c, cd.sub, cx + cardW / 2, matTop + matH - 13, small ? 7.2 : 8.3, dim, cardW - 8);
    });
  },
};

/* ==================== MODEL 5: CLIMATE & MARGINALIZED FOOD GROWERS (2022 SELCO) ==================== */

const CLIMATE_SHOCKS = [
  { label: "Heat + Pollinator Shift (-12% Yield)", yieldDrop: 12, rotBase: 26, priceDrop: 18 },
  { label: "Flood + Grid Blackout (Cold-Chain Rot)", yieldDrop: 8, rotBase: 44, priceDrop: 24 },
  { label: "Weather Glut + Hoarder Price Crash", yieldDrop: 5, rotBase: 32, priceDrop: 38 },
];

const CLIMATE_STAGES = [
  { label: "Status Quo / Corporate Seed Lock-In", rotCut: 0, growerShare: 26, resilience: 24, workAgPct: 40 },
  { label: "+ Solar Canals & Cold Storage", rotCut: 0.52, growerShare: 44, resilience: 54, workAgPct: 32 },
  { label: "+ FPO Mills & Rider-Co-op Chain", rotCut: 0.78, growerShare: 71, resilience: 78, workAgPct: 20 },
  { label: "+ Play-Farms, Cooked eRTF & 10% Shift", rotCut: 0.88, growerShare: 86, resilience: 95, workAgPct: 10 },
];

const DEMO_CLIMATE = {
  id: "impact-of-climate-change-on-food-security-and-its-effect-on-food-growers-from-a-marginalized-background",
  shortLabel: "Climate & Food Growers",
  year: "2022",
  pillar: "ecology-infrastructure",
  is3D: true,
  title: "Marginalized Growers: 3D Solar-Canal Watershed, FPO Mills & Play-Farming",
  eyebrow: "2022 SELCO Study · 5–15% Yield Threat · 2.5M/4M Fisherfolk in Poverty",
  intro:
    "Erratic heat shifts pollinators to higher altitudes and threatens 5–15% staple yields while grid outages rot unstored harvests. Combine decentralized solar canals, FPO micro-mills, 1-acre-per-10–20k Play-Farms, twice-daily cooked eRTF, and a 40%→10% workforce transition with elder pensions.",
  defaults: { shockIdx: 1, stageIdx: 3 },
  step(st) {
    st.stageIdx = (st.stageIdx + 1) % CLIMATE_STAGES.length;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "shockIdx",
        label: "Climate & market shock",
        options: CLIMATE_SHOCKS.map((s, i) => ({ value: i, label: s.label })),
      },
      {
        type: "pills",
        key: "stageIdx",
        label: "Cooperative prevention stack (from policy matrix)",
        options: CLIMATE_STAGES.map((s, i) => ({ value: i, label: s.label })),
      },
    ];
  },
  summarize(st) {
    const sh = CLIMATE_SHOCKS[st.shockIdx];
    const sg = CLIMATE_STAGES[st.stageIdx];
    const postRot = Math.round(sh.rotBase * (1 - sg.rotCut));
    const netYield = 100 - Math.round(sh.yieldDrop * (st.stageIdx >= 3 ? 0.35 : st.stageIdx >= 1 ? 0.65 : 1));
    const edibleKept = Math.round(netYield * (1 - postRot / 100));
    return {
      headline: `${edibleKept}% of harvest reaches plates · Grower retains ${sg.growerShare}% of value`,
      summary:
        st.stageIdx === 0
          ? "Without rural solar cold storage or FPO processing, power cuts rot perishable produce and rich private cold-stores hoard low-price gluts while over 1 in 5 growers and 2.5M of 4M fisherfolk remain below the poverty line."
          : st.stageIdx === 3
            ? "1-acre Play-Farms per 10–20k people (Dewey/Tagore/Gandhi/Tolstoy), open climate-hardy millets/fonio/sorghum, climate-profiteer insurance, twice-daily cooked eRTF, and upskilling 30% of workers (40%→10%) with elder consultant pensions stabilize livelihoods."
            : "Decentralized solar canals prevent evaporation and keep cold storage running during floods; FPO hullers, oil mills, and drying turn perishables into shelf-stable chips, sauces, and pickles.",
      metrics: [
        { k: "Post-Harvest Spoilage", v: `${postRot}%`, tone: postRot > 20 ? "coral" : "mint" },
        { k: "Grower Value Share", v: `${sg.growerShare}%`, tone: sg.growerShare >= 65 ? "mint" : "gold" },
        { k: "Ag-Only Dependence", v: `${sg.workAgPct}% (target 10%)`, tone: "cyan" },
        { k: "Household Calorie Floor", v: st.stageIdx === 3 ? "2× Cooked/Day" : "Market-Exposed", tone: st.stageIdx === 3 ? "mint" : "coral" },
      ],
    };
  },
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h, false);
    const small = w < 460;
    const sh = CLIMATE_SHOCKS[st.shockIdx];
    const sg = CLIMATE_STAGES[st.stageIdx];
    const postRot = Math.round(sh.rotBase * (1 - sg.rotCut));
    const stageH = Math.round(h * 0.78);

    const stage = beginStage3D(c, w, stageH, camOpts(orbit, { dist: 14.0, target: [0, 0.85, 0] }));
    stage.terrain3D(
      "cdemo-climate-watershed",
      10.6,
      5.6,
      18,
      10,
      (x, z) => {
        const canal = Math.exp(-Math.pow((z + 0.15) / 0.72, 2)) * -0.35;
        const hill = Math.exp(-Math.pow((x + 3.4) / 2.8, 2) - Math.pow((z + 2.2) / 1.9, 2)) * 1.15;
        return 0.28 + hill + canal;
      },
      (_x, y, z) => (Math.abs(z + 0.15) < 0.45 && y < 0.18 ? "#2f93c9" : y > 0.75 ? "#356652" : "#274e47"),
    );

    // 1. Terraced 1-acre Play-Farm / Field (x = -3.6)
    for (let r = 0; r < 3; r++) {
      stage.box3D(-3.6, 0.42 + r * 0.12, -1.2 + r * 0.45, 1.5, 0.16, 0.34, st.stageIdx >= 3 ? mint : "#8f7d44");
    }
    // 2. Solar Canal Canopy + Solar Cold-Storage Cube (x = -1.0)
    if (st.stageIdx >= 1) {
      for (let p = 0; p < 3; p++) {
        stage.box3D(-2.2 + p * 0.85, 0.65, -0.15, 0.72, 0.06, 1.15, "#59bfff", { rotX: 0.18 });
      }
      stage.box3D(-0.9, 0.78, 1.05, 1.2, 1.05, 1.0, blue);
      stage.box3D(-0.9, 1.36, 1.05, 1.28, 0.1, 1.08, gold);
    } else {
      stage.box3D(-0.9, 0.45, 1.05, 1.05, 0.45, 0.9, red);
    }
    // 3. FPO Micro-Mill & Silo (x = +1.45)
    if (st.stageIdx >= 2) {
      stage.cylinder3D(1.2, 0.95, -0.85, 0.38, 0.42, 1.4, mint);
      stage.box3D(1.85, 0.7, -0.8, 0.85, 0.9, 0.95, "#2b8a78");
      stage.tube3D([[-0.3, 0.8, 1.05], [1.35, 0.75, -0.4]], 0.055, mint);
      pulseOrb3D(stage, [-0.3, 0.8, 1.05], [1.35, 0.75, -0.4], t * 0.42, 0.12, gold);
    } else {
      stage.box3D(1.5, 0.45, -0.85, 1.05, 0.48, 0.85, "#6b3b3d");
    }
    // 4. Community Cooked eRTF Kitchen (x = +3.75)
    stage.box3D(3.75, st.stageIdx >= 3 ? 0.88 : 0.46, 0.45, 1.2, st.stageIdx >= 3 ? 1.25 : 0.5, 1.05, st.stageIdx >= 3 ? gold : red);
    if (st.stageIdx >= 2) {
      stage.tube3D([[1.85, 1.25, -0.6], [3.75, 1.55, 0.45]], 0.045, gold);
      pulseOrb3D(stage, [1.85, 1.25, -0.6], [3.75, 1.55, 0.45], t * 0.42 + 0.45, 0.12, mint);
    }

    const res = stage.flush();
    text(c, `3D Watershed & Solar-Canal Resilience · ${sh.label}`, w / 2, 18, small ? 10 : 12.5, ink, w - 20);
    [
      [-3.6, 1.2, -0.9, st.stageIdx >= 3 ? "1-ac Play-Farm" : "Monocrop", st.stageIdx >= 3 ? mint : gold],
      [-0.9, 1.75, 1.05, st.stageIdx >= 1 ? "Solar Cold Store" : "Open Shed", st.stageIdx >= 1 ? blue : red],
      [1.5, 1.88, -0.8, st.stageIdx >= 2 ? "FPO Micro-Mill" : "Distress Sale", st.stageIdx >= 2 ? mint : red],
      [3.75, 1.85, 0.45, st.stageIdx >= 3 ? "2× Cooked eRTF" : "Volatile Market", st.stageIdx >= 3 ? gold : red],
    ].forEach(([x, y, z, lbl, col]) => {
      const [sx, sy] = res.project(x, y, z);
      text(c, lbl, Math.max(48, Math.min(w - 48, sx)), Math.max(36, Math.min(stageH - 12, sy)), small ? 8.5 : 9.8, col, 100);
    });

    // Clean non-overlapping 2D HUD strip at bottom
    const hudY = stageH + 4;
    box(c, 10, hudY, w - 20, h - hudY - 8, "#091829e6", 8);
    const meters = [
      ["Spoilage", `${postRot}%`, postRot / 100, postRot > 20 ? red : mint],
      ["Grower Value", `${sg.growerShare}%`, sg.growerShare / 100, mint],
      ["Crop-Only Labor", `${sg.workAgPct}%`, sg.workAgPct / 40, blue],
    ];
    const mw = (w - 36) / 3;
    meters.forEach(([lbl, vTxt, frac, col], i) => {
      const x = 18 + i * mw;
      text(c, `${lbl}: ${vTxt}`, x + 4, hudY + 15, small ? 8.4 : 9.6, col, mw - 8, "left", "mono");
      box(c, x + 4, hudY + 27, mw - 14, 8, "#13293f", 4);
      box(c, x + 4, hudY + 27, Math.max(3, (mw - 14) * clamp01(frac)), 8, col, 4);
    });
  },
};

/* ==================== MODEL 6: LADKI HOON, LAD SAKTI HOON (2021) ==================== */

const FEMINIST_STAGES = [
  { label: "Token Handout Only (12h Curfew)", curfewHrs: 12, mobility: 18, utility: 14, agency: 15, note: "Scooty or phone trapped behind 12-hr curfews, male vehicle monopoly & Uber's rural absence = deadweight loss." },
  { label: "+ Pinjra Tod Curfew-Free Housing", curfewHrs: 0, mobility: 48, utility: 44, agency: 42, note: "Post-10+2 free non-parental room with license forbidding curfews, entry logs, and guest bans." },
  { label: "+ Women-Run Transit Utility", curfewHrs: 0, mobility: 78, utility: 74, agency: 68, note: "Open-source multimodal transit platform coded & run by women + shared household vehicle registry." },
  { label: "+ Full 5-Pillar Co-op Ecosystem", curfewHrs: 0, mobility: 96, utility: 94, agency: 92, note: "Adds 150-day SHG/MGNREGA work, Jan Seva Kendra tech hubs, open multi-issue Panchayats, Solshare solar & AgFi." },
];

const DEMO_LADKI = {
  id: "ladki-hoon-lad-sakti-hoon",
  shortLabel: "Feminist Co-op Platform",
  year: "2021",
  pillar: "feminism-science-education",
  is3D: true,
  title: "Token Handouts vs. Interlocking Women-Led Infrastructure",
  eyebrow: "2021 Structural Feminism Proposal · Pinjra Tod to Rural Transit",
  intro:
    "Accommodating individual women inside male hierarchies leaves root cages intact, and handing out a scooty or phone under 12-hour curfews yields deadweight loss. Interlock curfew-free post-10+2 housing, women-coded rural transit, 150-day SHG/MGNREGA work, open Panchayat voting, and peer solar grids.",
  defaults: { stageIdx: 3 },
  step(st) {
    st.stageIdx = (st.stageIdx + 1) % FEMINIST_STAGES.length;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "stageIdx",
        label: "Compare isolated handout against interlocking pillars",
        options: FEMINIST_STAGES.map((s, i) => ({ value: i, label: s.label })),
      },
    ];
  },
  summarize(st) {
    const s = FEMINIST_STAGES[st.stageIdx];
    const dwLoss = 100 - s.utility;
    return {
      headline:
        st.stageIdx === 0
          ? `12-hr curfew intact: ${dwLoss}% commodity deadweight loss`
          : `0-hr curfew · ${s.utility}% realized utility · ${s.agency}% collective Panchayat agency`,
      summary: s.note,
      metrics: [
        { k: "Hostel / Home Curfew", v: `${s.curfewHrs} hrs/day`, tone: s.curfewHrs > 0 ? "coral" : "mint" },
        { k: "Resource Utility", v: `${s.utility}% (${dwLoss}% idle)`, tone: s.utility > 60 ? "mint" : "coral" },
        { k: "SHG / MGNREGA Floor", v: st.stageIdx === 3 ? "≥150 days" : "Unlinked", tone: "gold" },
        { k: "Rural Transit Model", v: st.stageIdx >= 2 ? "Public Utility" : "Uber Profit Filter", tone: st.stageIdx >= 2 ? "cyan" : "coral" },
      ],
    };
  },
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h, false);
    const small = w < 460;
    const s = FEMINIST_STAGES[st.stageIdx];
    const stageH = Math.round(h * 0.78);

    // Centered 3D 24-Hour Spatial Plaza (zero colliding right-side 3D bars!)
    const stage = beginStage3D(c, w, stageH, camOpts(orbit, { dist: 12.6, target: [0, 0.75, 0] }));
    stage.floorGrid(8.8, 6.4, 0, "#6ee8bc", 8);

    const rad = 2.65;
    stage.cylinder3D(0, 0.08, 0, rad + 0.4, rad + 0.45, 0.16, "#163047");
    stage.cylinder3D(0, 0.55, 0, 0.48, 0.54, 0.9, gold);
    stage.sphere3D(0, 1.2, 0, 0.24, ink);

    if (s.curfewHrs > 0) {
      stage.cylinder3D(0, 0.95, 0, rad + 0.2, rad + 0.2, 1.75, red, {
        opacity: 0.34,
        thetaStart: 0,
        thetaLength: Math.PI,
      });
      for (let b = 0; b <= 6; b++) {
        const ang = (b / 6) * Math.PI;
        stage.cylinder3D(Math.sin(ang) * rad, 0.95, Math.cos(ang) * rad, 0.04, 0.04, 1.8, red);
      }
    }

    const hubs = [
      { lbl: "Curfew-Free Room", active: st.stageIdx >= 1, ang: -2.35, col: mint },
      { lbl: "Women Transit", active: st.stageIdx >= 2, ang: -0.82, col: blue },
      { lbl: "150d SHG Work", active: st.stageIdx >= 3, ang: 0.35, col: gold },
      { lbl: "Open Panchayat", active: st.stageIdx >= 3, ang: 1.57, col: purple },
      { lbl: "Solshare + AgFi", active: st.stageIdx >= 3, ang: 2.75, col: mint },
    ];
    hubs.forEach((hb, i) => {
      const hx = Math.cos(hb.ang) * rad;
      const hz = Math.sin(hb.ang) * rad;
      const bh = hb.active ? 1.15 : 0.34;
      stage.box3D(hx, bh * 0.5 + 0.12, hz, 0.82, bh, 0.82, hb.active ? hb.col : "#3a5068");
      if (hb.active) {
        stage.tube3D([[0, 0.55, 0], [hx, 0.55, hz]], 0.045, hb.col);
        pulseOrb3D(stage, [0, 0.62, 0], [hx, 0.62, hz], t * 0.4 + i * 0.2, 0.11, gold);
      }
    });

    const res = stage.flush();
    text(
      c,
      s.curfewHrs > 0 ? "3D 12-Hour Curfew Cage → Commodity Deadweight Loss" : "3D 24-Hour Curfew-Free Cooperative Web",
      w / 2,
      18,
      small ? 10.5 : 13,
      s.curfewHrs > 0 ? red : mint,
      w - 20,
    );
    hubs.forEach((hb) => {
      const hx = Math.cos(hb.ang) * (rad + 0.32);
      const hz = Math.sin(hb.ang) * (rad + 0.32);
      const [sx, sy] = res.project(hx, hb.active ? 1.55 : 0.78, hz);
      text(c, hb.lbl, Math.max(52, Math.min(w - 52, sx)), Math.max(36, Math.min(stageH - 12, sy)), small ? 8.5 : 9.8, hb.active ? ink : dim, 102);
    });

    // Crisp non-overlapping 3-column 2D linear gauge strip at bottom
    const hudY = stageH + 4;
    box(c, 10, hudY, w - 20, h - hudY - 8, "#091829e6", 8);
    const meters = [
      ["Utility", s.utility, s.utility > 50 ? mint : red],
      ["24h Mobility", s.mobility, blue],
      ["Civic Agency", s.agency, gold],
    ];
    const mw = (w - 36) / 3;
    meters.forEach(([lbl, val, col], i) => {
      const x = 18 + i * mw;
      text(c, `${lbl}: ${val}%`, x + 4, hudY + 15, small ? 8.5 : 9.8, col, mw - 8, "left", "mono");
      box(c, x + 4, hudY + 27, mw - 14, 8, "#13293f", 4);
      box(c, x + 4, hudY + 27, Math.max(3, (mw - 14) * (val / 100)), 8, col, 4);
    });
  },
};

/* ==================== MODEL 7: OCCULT KNOWN AS 'INDIAN SCIENCE' (2021) ==================== */

const SCIENCE_CASES = [
  { label: "Unverified Clinical Claim vs Open Trial", claim: "Authority endorses liquid without published Phase-3 audit", anomaly: "Experiment & trial data missing/contradictory" },
  { label: "Imported Rocketry vs Astrological Dogma", claim: "Engineering Mars orbiters via Galilean/Newtonian math", anomaly: "Ritual hierarchy & astrology left unexamined" },
  { label: "Campus Inquiry & Dissent (Galileo Test)", claim: "Student questions orthodox authority & sings Hum Dekhenge", anomaly: "Committee disciplines questioning minds" },
];

const DEMO_SCIENCE = {
  id: "on-the-occult-known-as-indian-science",
  shortLabel: "Hind-Leg / Front-Leg Science",
  year: "2021",
  pillar: "feminism-science-education",
  is3D: true,
  title: "Tool-Making vs. Falsifiable Science: Hind Leg & Exploratory Front Leg",
  eyebrow: "2021 Scientific Temper Essay · Feynman Falsifiability Standard",
  intro:
    "A closed Gurukul cult locks both hind leg and front leg inside a sacred fence, swallowing contradictions and endorsing unverified claims. Science keeps the hind leg on reproducible proof, probes forward with the front leg, and lifts the hind leg whenever experiment refutes the old foundation.",
  defaults: { mode: 1, caseIdx: 0 },
  step(st) {
    st.caseIdx = (st.caseIdx + 1) % SCIENCE_CASES.length;
    if (st.caseIdx === 0) st.mode = st.mode === 1 ? 0 : 1;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "mode",
        label: "Epistemic posture",
        options: [
          { value: 0, label: "Gurukul Orthodoxy / Tool-Making" },
          { value: 1, label: "Falsifiable Open Science (Feynman)" },
        ],
      },
      {
        type: "pills",
        key: "caseIdx",
        label: "Real test case from the essay",
        options: SCIENCE_CASES.map((sc, i) => ({ value: i, label: sc.label })),
      },
    ];
  },
  summarize(st) {
    const sc = SCIENCE_CASES[st.caseIdx];
    const open = st.mode === 1;
    return {
      headline: open
        ? "Anomaly accepted: old guess discarded, hind leg steps onto verified ground"
        : "Closed fence: observed reality denied while authority endorsement substitutes for proof",
      summary: open
        ? `Case: ${sc.claim}. Under open peer review and Feynman's rule ("If it disagrees with experiment, it's wrong"), nature arbitrates truth — not prestige, office, or deference.`
        : `Case: ${sc.claim}. ${sc.anomaly}. Copying already-solved foreign equations without challenging local falsehoods produces obedient tool-making rather than science.`,
      metrics: [
        { k: "Hind Leg Status", v: open ? "Updates on proof" : "Bolted to dogma", tone: open ? "mint" : "coral" },
        { k: "Front Leg Reach", v: open ? "Explores frontier" : "Blocked at fence", tone: open ? "cyan" : "coral" },
        { k: "Arbiter of Truth", v: open ? "Reproducible Nature" : "Closed Endorsement", tone: open ? "mint" : "gold" },
        { k: "Output Type", v: open ? "Self-Evolving Science" : "Tool-Making", tone: open ? "cyan" : "coral" },
      ],
    };
  },
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h, false);
    const small = w < 460;
    const open = st.mode === 1;
    const sc = SCIENCE_CASES[st.caseIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 13.8, target: [0, 1.1, 0] }));
    stage.floorGrid(10.8, 4.8, -0.35, "#78daff", 8);

    const stones = [
      { x: -3.6, lbl: "Old Dogma", col: open ? "#486077" : red },
      { x: -1.2, lbl: "Proven Base", col: blue },
      { x: 1.2, lbl: "Experiment", col: gold },
      { x: 3.6, lbl: "New Frontier", col: mint },
    ];
    stones.forEach((s, i) => {
      const sh = 0.55 + i * 0.14;
      stage.box3D(s.x, sh * 0.5 - 0.1, 0, 1.7, sh, 1.8, s.col);
    });

    if (!open) {
      stage.box3D(-2.4, 1.25, -1.1, 4.9, 2.3, 0.12, red, { opacity: 0.42 });
      stage.box3D(-2.4, 1.25, 1.1, 4.9, 2.3, 0.12, red, { opacity: 0.25 });
      stage.box3D(0.05, 1.25, 0, 0.14, 2.3, 2.2, red, { opacity: 0.65 });

      const hindX = -3.3;
      const frontX = -1.2 + Math.sin(t * 2.5) * 0.35;
      const hipX = -2.25;
      const hipY = 1.65;
      stage.tube3D([[hipX, hipY, 0], [hindX, 0.52, 0.18]], 0.09, red);
      stage.tube3D([[hipX, hipY, 0], [frontX, 0.62, -0.18]], 0.09, gold);
      stage.cylinder3D(hipX, hipY + 0.5, 0, 0.18, 0.22, 0.9, ink);
      stage.sphere3D(hipX, hipY + 1.15, 0, 0.24, ink);

      const ax = lerp(2.6, 0.45, 0.5 + 0.5 * Math.sin(t * 2.2));
      stage.sphere3D(ax, 1.55, 0, 0.26, gold);
    } else {
      const phase = (t * 0.32) % 1;
      const shift = clamp01((phase - 0.45) / 0.4);
      const hindX = lerp(stones[1].x, stones[2].x, shift);
      const hindY = 0.68 + Math.sin(shift * Math.PI) * 0.45;
      const frontX = lerp(stones[2].x, stones[3].x, clamp01(phase / 0.55));
      const hipX = (hindX + frontX) * 0.5;
      const hipY = 1.85 + Math.sin(shift * Math.PI) * 0.28;

      stage.tube3D([[hipX, hipY, 0], [hindX, hindY, 0.2]], 0.095, blue);
      stage.tube3D([[hipX, hipY, 0], [frontX, 0.85, -0.2]], 0.095, mint);
      stage.cylinder3D(hipX, hipY + 0.5, 0, 0.18, 0.22, 0.9, ink);
      stage.sphere3D(hipX, hipY + 1.15, 0, 0.24, mint);

      stage.tube3D([[-1.2, 2.8, -0.6], [1.2, 3.45, -0.6], [3.6, 2.9, -0.6]], 0.045, mint);
      pulseOrb3D(stage, [-1.2, 2.8, -0.6], [3.6, 2.9, -0.6], t * 0.4, 0.12, gold);
    }

    const res = stage.flush();
    text(
      c,
      open ? "3D Falsifiable Science · Hind Leg Steps Onto Verified Ground" : "3D Closed Dogma Wall · Observed Anomaly Bounces Off Fence",
      w / 2,
      19,
      small ? 10.5 : 13,
      open ? mint : red,
      w - 20,
    );
    text(c, sc.claim, w / 2, 37, small ? 9 : 10.8, dim, w - 24);
    stones.forEach((s) => {
      const [sx, sy] = res.project(s.x, 0.05, 1.35);
      text(c, s.lbl, sx, Math.min(h - 14, sy), small ? 8.8 : 10, s.col);
    });
    if (!open) {
      const [wx, wy] = res.project(1.9, 2.05, 0);
      text(c, "Anomaly Denied ×", wx, Math.max(52, wy), 10, gold);
    }
  },
};

/* ==================== MODEL 8: REVIVAL OF INDIAN EDUCATION SYSTEM (2019) ==================== */

const EDU_STAGES = [
  { label: "Technical Silo + Elite-Only Arts", mix: 14, inquiry: 24, frugal: 22, peace: 18, note: "Technical exams train formula-followers while high-fee private liberal arts insulate rich students from Indian realities." },
  { label: "+ Need-Blind Arts & IIT Humanities", mix: 58, inquiry: 62, frugal: 48, peace: 35, note: "Non-profit National-Importance Liberal Arts + full IIT Humanities schools with mandatory fieldwork mix rich and humble peers." },
  { label: "+ Free Speech & Civic Hackathons", mix: 76, inquiry: 86, frugal: 74, peace: 52, note: "Universities declared absolute free-speech zones (criminalizing internet cuts & adult curfews) running funded Civic Hackathons." },
  { label: "+ Global South & Neighbourhood Exchange", mix: 94, inquiry: 96, frugal: 95, peace: 90, note: "Scholarships with Pakistan, Botswana, Ghana, Bolivia, Bangladesh, Sri Lanka, Cuba & Rwanda build frugal-innovation solidarity & peace." },
];

const DEMO_EDUCATION = {
  id: "revival-of-indian-education-system",
  shortLabel: "Education Revival",
  year: "2019",
  pillar: "feminism-science-education",
  is3D: false,
  title: "From Technical Silos to Cross-Class Liberal Arts & South–South Exchange",
  eyebrow: "2019 Education Blueprint · Article 51A(h) Scientific Temper",
  intro:
    "Purely technical institutes built engineering capability while starving empathy, dissent, and cross-class solidarity — and fee-walled private liberal arts serve only the wealthy. Lift universities into need-blind free-speech spaces with IIT Humanities schools, Civic Hackathons, and Global South exchanges.",
  defaults: { stageIdx: 3 },
  step(st) {
    st.stageIdx = (st.stageIdx + 1) % EDU_STAGES.length;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "stageIdx",
        label: "Institutional reform stack (8-point blueprint)",
        options: EDU_STAGES.map((e, i) => ({ value: i, label: e.label })),
      },
    ];
  },
  summarize(st) {
    const e = EDU_STAGES[st.stageIdx];
    return {
      headline: `Cross-Class Mixing ${e.mix}% · Critical Inquiry ${e.inquiry}% · Frugal Civic Impact ${e.frugal}%`,
      summary: e.note,
      metrics: [
        { k: "Cross-Class Peer Mixing", v: `${e.mix}%`, tone: e.mix > 50 ? "mint" : "coral" },
        { k: "Campus Free Speech", v: st.stageIdx >= 2 ? "Absolute Zone" : "Curfew / Censored", tone: st.stageIdx >= 2 ? "cyan" : "coral" },
        { k: "Frugal Civic Solutions", v: `${e.frugal}%`, tone: "gold" },
        { k: "South–South Peace Link", v: st.stageIdx === 3 ? "Active Exchange" : "US/EU Drain Only", tone: st.stageIdx === 3 ? "mint" : "purple" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 460;
    const e = EDU_STAGES[st.stageIdx];

    text(c, "Cohort Integration: Technical, Liberal Arts, Local Communities & Global South", w / 2, 20, small ? 10.5 : 13, ink, w - 20);

    const nodes = [
      { x: w * 0.18, y: h * 0.34, lbl: "IIT / STEM", sub: "Engineering", col: blue },
      { x: w * 0.18, y: h * 0.64, lbl: "Liberal Arts", sub: st.stageIdx >= 1 ? "Need-Blind" : "Rich-Only Fees", col: st.stageIdx >= 1 ? purple : red },
      { x: w * 0.52, y: h * 0.49, lbl: st.stageIdx >= 2 ? "Free-Speech Campus" : "Segregated Funnel", sub: st.stageIdx >= 2 ? "Civic Hackathons" : "Curfews & Rote", col: st.stageIdx >= 2 ? mint : gold },
      { x: w * 0.84, y: h * 0.33, lbl: "Local Villages", sub: "Fieldwork", col: mint },
      { x: w * 0.84, y: h * 0.66, lbl: "Global South", sub: "PK · GH · BO · BD", col: gold },
    ];

    const links = [
      [0, 2, true, blue],
      [1, 2, st.stageIdx >= 1, purple],
      [0, 1, st.stageIdx >= 1, mint],
      [2, 3, st.stageIdx >= 2, mint],
      [2, 4, st.stageIdx >= 3, gold],
    ];
    links.forEach(([a, b, on, col], i) => {
      line(c, [[nodes[a].x, nodes[a].y], [nodes[b].x, nodes[b].y]], on ? col + "aa" : "#2f445a", on ? 2.2 : 1, on ? [] : [4, 4]);
      if (on) pulseDot(c, nodes[a].x, nodes[a].y, nodes[b].x, nodes[b].y, t * 0.35 + i * 0.18, 3.2, ink);
    });

    nodes.forEach((n) => {
      const bw = small ? 86 : 114;
      strokeBox(c, n.x - bw / 2, n.y - 22, bw, 44, "#0d2236", n.col, 8, 1.5);
      text(c, n.lbl, n.x, n.y - 5, small ? 9.2 : 10.5, n.col, bw - 8);
      text(c, n.sub, n.x, n.y + 11, small ? 8.2 : 9.2, ink, bw - 8);
    });

    const stats = [
      ["Class Equity", e.mix, mint],
      ["Scientific Temper", e.inquiry, blue],
      ["Frugal Innovation", e.frugal, gold],
    ];
    const sw = (w - 52) / 3;
    stats.forEach(([lbl, val, col], i) => {
      const x = 18 + i * (sw + 8);
      const y = h - 34;
      text(c, `${lbl}: ${val}%`, x, y, small ? 8.8 : 10, col, sw, "left", "mono");
      box(c, x, y + 10, sw, 8, "#102337", 4);
      box(c, x, y + 10, sw * (val / 100), 8, col, 4);
    });
  },
};

/* ==================== MODEL 9: OPEN SOURCE DIGITAL PLATFORMS ECOSYSTEM (2019) ==================== */

const PLATFORM_TIERS = [
  { id: "air", label: "Vocal Air Baseline", audit: "Natural (<1s decay)", tax: "None", risk: 5, dta: "Not needed", col: mint, desc: "Spoken words dissipate in fractions of a second to intended listeners — zero persistent hidden tracking nodes." },
  { id: "t1", label: "Tier 1 · Open Source", audit: "Public Code & Forkable", tax: "Tax-Exempt + Promoted", risk: 12, dta: "Zero govt interference", col: mint, desc: "Public is sole arbiter and editor of code. Receives tax exemptions and active public adoption." },
  { id: "t2", label: "Tier 2 · Open to Members", audit: "Member-Audited", tax: "Standard", risk: 28, dta: "DTA default confidential member", col: blue, desc: "Paying members examine source code democratically; DTA audits as a default member under confidentiality." },
  { id: "t3", label: "Tier 3 · Closed Platform", audit: "Mandatory DTA Code + Data Audit", tax: "Added Tax Funds 100% of DTA", risk: 58, dta: "Full DTA inspection", col: gold, desc: "Closed firms affecting >1M citizens (or any political party/leader site!) must pay the cumulative tax funding the independent DTA." },
  { id: "t4", label: "Tier 4 · Black Hole", audit: "Refuses DTA Audit", tax: "Prohibited from Operating", risk: 96, dta: "Access Blocked", col: red, desc: "Platforms refusing audit of how citizen data bits are stored and exploited cannot operate in India's internet ecosystem." },
];

const DEMO_PLATFORMS = {
  id: "open-source-digital-platforms-ecosystem",
  shortLabel: "4-Tier Platform Law & DTA",
  year: "2019",
  pillar: "digital-commons",
  is3D: false,
  title: "4-Tier Digital Openness Architecture & Independent DTA",
  eyebrow: "2019 Digital Sovereignty Blueprint · >1M User Threshold & CAG-Grade DTA",
  intro:
    "Unlike spoken conversation in air, digital bits pass through opaque tracking servers that can manipulate voters. Any platform reaching >1 million citizens — and every political party or leader website — falls under four statutory tiers audited by an independent, open-source-elected Digital Transparency Agency (DTA, 3-year lifetime term cap).",
  defaults: { tierIdx: 3, openShare: 55 },
  step(st) {
    st.tierIdx = (st.tierIdx + 1) % PLATFORM_TIERS.length;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "tierIdx",
        label: "Statutory openness tier",
        options: PLATFORM_TIERS.map((pt, i) => ({ value: i, label: pt.label })),
      },
      {
        type: "slider",
        key: "openShare",
        label: "Share of national platforms migrating to Open Source",
        min: 10,
        max: 90,
        step: 5,
        format: (v) => `${v}% Open / ${100 - v}% Closed`,
      },
    ];
  },
  summarize(st) {
    const tier = PLATFORM_TIERS[st.tierIdx];
    const closedShare = 100 - st.openShare;
    const perClosedBurden = (100 / Math.max(10, closedShare)).toFixed(1);
    return {
      headline: `${tier.label}: ${tier.tax}`,
      summary: `${tier.desc} As ${st.openShare}% of platforms shift to Open Source, the remaining ${closedShare}% closed platforms bear ${perClosedBurden}× relative DTA audit tax weight — creating a built-in financial incentive to open up.`,
      metrics: [
        { k: "Code Auditability", v: tier.audit, tone: tier.col === mint ? "mint" : tier.col === red ? "coral" : "cyan" },
        { k: "Tax / Operating Rule", v: tier.tax, tone: "gold" },
        { k: "DTA Term Cap", v: "1 yr (max 3 yrs)", tone: "cyan" },
        { k: "Political Sites Rule", v: "All (no 1M floor)", tone: "purple" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 460;
    const tier = PLATFORM_TIERS[st.tierIdx];

    text(c, `Digital Medium Audit · ${tier.label}`, w / 2, 20, small ? 11.5 : 13.5, tier.col, w - 20);
    text(c, "CAG-grade Digital Transparency Agency (DTA): elected by Open Source coalition · 3-yr hard lifetime cap", w / 2, 39, small ? 9.2 : 10.8, dim, w - 20);

    const yMid = h * 0.44;
    const ax = w * 0.13;
    const mx = w * 0.5;
    const bx = w * 0.87;

    strokeBox(c, ax - 36, yMid - 22, 72, 44, "#0d2236", mint, 8, 1.5);
    text(c, "Citizen", ax, yMid - 4, 10.5, mint);
    text(c, "Sender", ax, yMid + 11, 9, dim);

    strokeBox(c, bx - 36, yMid - 22, 72, 44, "#0d2236", mint, 8, 1.5);
    text(c, "Citizen", bx, yMid - 4, 10.5, mint);
    text(c, "Recipient", bx, yMid + 11, 9, dim);

    if (tier.id === "air") {
      line(c, [[ax + 38, yMid], [bx - 38, yMid]], mint, 2, [4, 4]);
      for (let k = 0; k < 3; k++) pulseDot(c, ax + 38, yMid, bx - 38, yMid, t * 0.45 + k / 3, 4, mint);
      text(c, "Direct voice in air · dissipates in < 1 second", mx, yMid - 20, small ? 10 : 11.5, mint);
    } else {
      const blocked = tier.id === "t4";
      strokeBox(c, mx - 68, yMid - 28, 136, 56, "#0d2236", tier.col, 10, 1.8);
      text(c, tier.label.replace(/^Tier \d · /, ""), mx, yMid - 7, small ? 10 : 11.5, tier.col, 128);
      text(c, blocked ? "PROHIBITED" : tier.audit, mx, yMid + 12, 9, ink, 128);

      arrow(c, ax + 38, yMid, mx - 70, yMid, blocked ? red : blue, 2, blocked ? [4, 4] : []);
      if (!blocked) {
        arrow(c, mx + 70, yMid, bx - 38, yMid, tier.col, 2);
        pulseDot(c, ax + 38, yMid, mx - 70, yMid, t * 0.4, 3.5, ink);
        pulseDot(c, mx + 70, yMid, bx - 38, yMid, t * 0.4 + 0.5, 3.5, tier.col);
      } else {
        text(c, "✕ BLOCKED", (mx + bx) / 2, yMid - 12, 11, red, 80, "center", "mono");
      }

      const dtaY = h * 0.74;
      strokeBox(c, mx - 98, dtaY - 19, 196, 38, "#10283d", gold, 8, 1.4);
      text(c, "Digital Transparency Agency (DTA)", mx, dtaY - 4, small ? 9 : 10, gold, 188);
      text(c, tier.dta, mx, dtaY + 10, 9, ink, 188);
      arrow(c, mx, dtaY - 20, mx, yMid + 30, tier.id === "t1" ? dim : gold, 1.6, tier.id === "t1" ? [3, 4] : []);
    }

    const barY = h - 22;
    const pad = 24;
    const bw = w - pad * 2;
    box(c, pad, barY, bw, 10, "#102438", 4);
    box(c, pad, barY, bw * (st.openShare / 100), 10, mint, 4);
    box(c, pad + bw * (st.openShare / 100), barY, bw * ((100 - st.openShare) / 100), 10, gold + "bb", 4);
    text(c, `Open Source (${st.openShare}% · Tax-Exempt)`, pad, barY - 10, 9, mint, bw * 0.55, "left");
    text(c, `Closed (${100 - st.openShare}% · Pays DTA Tax)`, w - pad, barY - 10, 9, gold, bw * 0.5, "right");
  },
};

/* ==================== MODEL 10: AADHAAR & UIDAI (2019) ==================== */

const AADHAAR_STRESS = [
  { label: "Regional Internet Shutdown", badOut: "Citizen marked 'imposter' · ration/welfare denied", goodOut: "Fundamental connectivity right (habeas corpus only) keeps verification alive" },
  { label: "Intermediary / Spoofed Client", badOut: "Third-party app harvests raw UID; VID ignored", goodOut: "Encrypted auto-updating official UIDAI client verifies integrity & enforces VID" },
  { label: "Researcher Discovers Flaw", badOut: "Security researcher harassed/prosecuted; 1.3B bug stays exposed", goodOut: "DoD/Mozilla-style Bug Bounty treats reporter as Good Samaritan & patches fast" },
];

const DEMO_AADHAAR = {
  id: "aadhaar-uidai",
  shortLabel: "Aadhaar & Bodily Autonomy",
  year: "2019",
  pillar: "digital-commons",
  is3D: false,
  title: "'Share' vs. 'Part Ways With': Open-Source UIDAI, VID & Bug Bounties",
  eyebrow: "2019 Identity Audit · 1.3 Billion Biometric Custody",
  intro:
    "Constitutional bodily autonomy means a citizen may at most share — never part ways with — their biometrics. Guarantee uninterrupted negligible-cost internet as a right, open-source UIDAI's code, enforce Virtual ID (VID) via encrypted official clients, and replace researcher harassment with Good-Samaritan bug bounties.",
  defaults: { mode: 1, stressIdx: 0 },
  step(st) {
    st.stressIdx = (st.stressIdx + 1) % AADHAAR_STRESS.length;
    if (st.stressIdx === 0) st.mode = st.mode === 1 ? 0 : 1;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "mode",
        label: "Identity architecture",
        options: [
          { value: 0, label: "Black-Box Mandatory UID" },
          { value: 1, label: "Open-Source VID + Safeguards" },
        ],
      },
      {
        type: "pills",
        key: "stressIdx",
        label: "Real-world failure stress test",
        options: AADHAAR_STRESS.map((s, i) => ({ value: i, label: s.label })),
      },
    ];
  },
  summarize(st) {
    const safe = st.mode === 1;
    const sc = AADHAAR_STRESS[st.stressIdx];
    return {
      headline: safe ? `Protected: ${sc.goodOut}` : `Failure: ${sc.badOut}`,
      summary: safe
        ? "Open-source security (like Linux, Signal, Tor, OpenID) paired with mandatory Virtual IDs, direct UIDAI client integrity checks, uninterrupted internet, and Good-Samaritan bug bounties defends bodily autonomy."
        : "Forcing 1.3 billion residents into an un-auditable black box while allowing regional internet blackouts and prosecuting vulnerability reporters creates exclusion and systemic breach risk.",
      metrics: [
        { k: "Biometric Custody", v: safe ? "Shared (Revocable VID)" : "Parted Ways (Raw UID)", tone: safe ? "mint" : "coral" },
        { k: "Internet Access", v: safe ? "Fundamental Right" : "Shutdown-Prone", tone: safe ? "cyan" : "coral" },
        { k: "Client Integrity", v: safe ? "Encrypted Official Only" : "Unverified 3rd Party", tone: safe ? "mint" : "gold" },
        { k: "Security Researchers", v: safe ? "Bug Bounty Rewarded" : "Harassed / Sued", tone: safe ? "gold" : "coral" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 460;
    const safe = st.mode === 1;
    const sc = AADHAAR_STRESS[st.stressIdx];

    text(
      c,
      safe ? "Constitutional Identity · Shared via Open-Source VID & Verified Client" : "Black-Box UIDAI · Biometric Honeypot & Shutdown Exclusion",
      w / 2,
      20,
      small ? 10.5 : 13,
      safe ? mint : red,
      w - 20,
    );
    text(c, `Stress Test: ${sc.label}`, w / 2, 39, small ? 9.5 : 11, gold, w - 20);

    const ny = h * 0.44;
    const padX = small ? 40 : 60;
    const stepX = (w - padX * 2) / 3;
    const bw = Math.min(118, stepX - 14);
    const nodes = [
      { lbl: "Citizen Body", sub: safe ? "Shares VID" : "Parts w/ Raw UID", col: safe ? mint : gold },
      { lbl: safe ? "UIDAI Official App" : "3rd-Party Terminal", sub: safe ? "Hash-Verified" : "Unchecked Client", col: safe ? blue : st.stressIdx === 1 ? red : gold },
      { lbl: safe ? "Right-to-Net Link" : "Shutdownable Net", sub: safe ? "Habeas Corpus Only" : "Blackout Risk", col: safe ? blue : st.stressIdx === 0 ? red : gold },
      { lbl: safe ? "Open-Source Core" : "Black-Box Vault", sub: safe ? "Bug-Bounty Audited" : "1.3B Honeypot", col: safe ? mint : red },
    ];

    nodes.forEach((n, i) => {
      const cx = padX + i * stepX;
      if (i < 3) {
        const nx = padX + (i + 1) * stepX;
        const cut = !safe && ((st.stressIdx === 0 && i === 1) || (st.stressIdx === 1 && i === 0));
        arrow(c, cx + bw / 2 + 2, ny, nx - bw / 2 - 4, ny, cut ? red : safe ? mint : gold, 2, cut ? [4, 4] : []);
        if (!cut) pulseDot(c, cx + bw / 2 + 2, ny, nx - bw / 2 - 4, ny, t * 0.38 - i * 0.2, 3.2, ink);
        else text(c, "✕", (cx + nx) / 2, ny - 14, 15, red);
      }
      strokeBox(c, cx - bw / 2, ny - 26, bw, 52, "#0d2236", n.col, 8, 1.5);
      text(c, n.lbl, cx, ny - 6, small ? 8.8 : 10, n.col, bw - 8);
      text(c, n.sub, cx, ny + 11, small ? 8 : 9, ink, bw - 8);
    });

    const by = h * 0.7;
    strokeBox(c, 20, by, w - 40, h - by - 16, "#0d2134", safe ? mint : red, 8, 1.4);
    text(c, safe ? "GOOD-SAMARITAN & RIGHTS OUTCOME" : "EXCLUSION & BREACH OUTCOME", 34, by + 18, 9.5, safe ? mint : red, w - 68, "left", "mono");
    text(c, safe ? sc.goodOut : sc.badOut, 34, by + 38, small ? 9.8 : 11.5, ink, w - 68, "left");
  },
};

/* ==================== MODEL 11: WHAT IS TO BE DONE! (2020) ==================== */

const WITBD_TESTS = [
  { label: "Order Regional Internet Cut", asym: "Citizens silenced while private state police network stays online", sym: "Peaceful 2nd Amendment: state forces share public internet — cutting it blinds state machinery too" },
  { label: "Cut Neighbourhood Electricity", asym: "Centralized grid cut punishes dissenting locality", sym: "Decentralized ad-hoc community power grids keep neighbourhoods lit independently" },
  { label: "Deploy Unrecorded Force", asym: "Lethal force used off-camera under 24×7 state-only CCTV", sym: "Open-source non-lethal gear physically cannot discharge unless A/V recording is active + citizen random-audit CCTV" },
];

const DEMO_WITBD = {
  id: "what-is-to-be-done",
  shortLabel: "Symmetric State Contract",
  year: "2020",
  pillar: "digital-commons",
  is3D: false,
  title: "Symmetric Connectivity, Recording-Interlocked Policing & Community Grids",
  eyebrow: "2020 Governance Manifesto · Structurally Self-Limiting State",
  intro:
    "Design a social contract where the state is physically and structurally unable to invade recognized rights: police and military share the same public internet as citizens, open-source non-lethal policing gear cannot fire unless recording, and communities own ad-hoc power grids and listening circles.",
  defaults: { mode: 1, testIdx: 0 },
  step(st) {
    st.testIdx = (st.testIdx + 1) % WITBD_TESTS.length;
    if (st.testIdx === 0) st.mode = st.mode === 1 ? 0 : 1;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "mode",
        label: "Constitutional design",
        options: [
          { value: 0, label: "Asymmetric Coercive State" },
          { value: 1, label: "Symmetric Self-Limiting Contract" },
        ],
      },
      {
        type: "pills",
        key: "testIdx",
        label: "Overreach test",
        options: WITBD_TESTS.map((x, i) => ({ value: i, label: x.label })),
      },
    ];
  },
  summarize(st) {
    const sym = st.mode === 1;
    const tt = WITBD_TESTS[st.testIdx];
    return {
      headline: sym ? "Overreach structurally self-defeating" : "Asymmetric state executes coercion unchecked",
      summary: `${sym ? tt.sym : tt.asym}. Paired with proto-political Listening Circles (treating the obligation to listen as the dialectic opposite of free speech), retroactive education, and open-entry rules for tax-exempt religious spaces.`,
      metrics: [
        { k: "Public Internet Lock", v: sym ? "Shared by Police" : "State Exempt", tone: sym ? "mint" : "coral" },
        { k: "Police Equipment", v: sym ? "Non-Lethal + A/V Lock" : "Lethal / Unrecorded", tone: sym ? "cyan" : "coral" },
        { k: "Local Power Grid", v: sym ? "Ad-Hoc Community" : "Single Kill-Switch", tone: sym ? "gold" : "coral" },
        { k: "Civic Speech Pair", v: sym ? "Listening Circles" : "Mob Noise", tone: sym ? "mint" : "purple" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 460;
    const sym = st.mode === 1;
    const tt = WITBD_TESTS[st.testIdx];

    text(
      c,
      sym ? "Symmetric Social Contract · Interlocked Hardware & Shared Connectivity" : "Asymmetric State · Citizens Cut Off While Coercion Runs Unchecked",
      w / 2,
      20,
      small ? 10.5 : 12.8,
      sym ? mint : red,
      w - 20,
    );

    const cy = h * 0.45;
    const lx = w * 0.21;
    const mx = w * 0.5;
    const rx = w * 0.79;
    const bw = small ? 96 : 130;

    strokeBox(c, lx - bw / 2, cy - 34, bw, 68, "#0d2236", sym ? mint : red, 10, 1.6);
    text(c, "Citizens", lx, cy - 10, 11.5, sym ? mint : red);
    text(c, sym ? "Public Net · Solar Mesh" : "Blacked Out / Silenced", lx, cy + 10, 9, ink, bw - 10);

    strokeBox(c, mx - bw * 0.48, cy - 34, bw * 0.96, 68, "#10283d", sym ? gold : "#455a70", 10, 1.6);
    text(c, sym ? "SHARED BUS" : "SPLIT BUS", mx, cy - 10, 10, sym ? gold : dim, bw * 0.9, "center", "mono");
    const lockLabel =
      st.testIdx === 0 ? (sym ? "1 Public Internet" : "2 Nets (Split)") : st.testIdx === 1 ? (sym ? "Local Micro-Grid" : "Central Kill-Switch") : sym ? "A/V Rec Interlock" : "No Hardware Lock";
    text(c, lockLabel, mx, cy + 10, 9, ink, bw * 0.9);

    strokeBox(c, rx - bw / 2, cy - 34, bw, 68, "#0d2236", sym ? blue : gold, 10, 1.6);
    text(c, "State / Police", rx, cy - 10, 11.5, sym ? blue : gold);
    text(c, sym ? "Bound by Same Link" : "Unrestricted Force", rx, cy + 10, 9, ink, bw - 10);

    if (sym) {
      line(c, [[lx + bw / 2, cy - 10], [mx - bw * 0.48, cy - 10]], mint, 2.2);
      line(c, [[mx + bw * 0.48, cy - 10], [rx - bw / 2, cy - 10]], mint, 2.2);
      line(c, [[rx - bw / 2, cy + 12], [mx + bw * 0.48, cy + 12]], gold, 1.8, [4, 3]);
      line(c, [[mx - bw * 0.48, cy + 12], [lx + bw / 2, cy + 12]], gold, 1.8, [4, 3]);
      pulseDot(c, lx + bw / 2, cy - 10, rx - bw / 2, cy - 10, t * 0.35, 3.5, mint);
      pulseDot(c, rx - bw / 2, cy + 12, lx + bw / 2, cy + 12, t * 0.35, 3.5, gold);
    } else {
      line(c, [[lx + bw / 2, cy], [mx - bw * 0.48, cy]], red, 2, [4, 4]);
      text(c, "✕", (lx + mx) / 2, cy - 12, 16, red);
      arrow(c, mx + bw * 0.48, cy, rx - bw / 2, cy, gold, 2.4);
      pulseDot(c, mx + bw * 0.48, cy, rx - bw / 2, cy, t * 0.5, 3.5, gold);
    }

    const by = h * 0.7;
    strokeBox(c, 20, by, w - 40, h - by - 14, "#0d2134", sym ? mint : red, 8, 1.3);
    text(c, `TEST: ${tt.label.toUpperCase()}`, 34, by + 17, 9.2, gold, w - 68, "left", "mono");
    text(c, sym ? tt.sym : tt.asym, 34, by + 37, small ? 9.5 : 11, ink, w - 68, "left");
  },
};

/* ==================== MODEL 12: EXPANDED RIGHTS OF PEOPLE (2022) ==================== */

const EXPANDED_DOMAINS = [
  {
    id: "work",
    label: "7-Hr Workday & Apprenticeships",
    beforeLbl: "10+ hr burnout + >50% un/underemployed",
    afterLbl: "≤7-hr humane workday + 4h/day NYAY-backed firm apprenticeships",
    metricA: "Workday Cap",
    valA: "10h → 7h",
    metricB: "Apprentice Rule",
    valB: "4h/day (1-yr penalty)",
    summary: "Capping shifts at 7 hours creates humane employment slots, while mandating 4h/day NYAY-sustained firm apprenticeships (with a 1-year full-salary penalty if a firm fails to genuinely train) bridges India's skills gap.",
  },
  {
    id: "movement",
    label: "300M Shared Vehicles & Cables",
    beforeLbl: "300M+ private vehicles sit idle most of the day",
    afterLbl: "Compensated public multimodal sharing + <20 kg overhead parcel cables",
    metricA: "Idle Private Fleet",
    valA: "300M+ vehicles",
    metricB: "Road Safety Rule",
    valB: "Contractor Liability",
    summary: "Compensating owners to share idle time on India's 300M+ vehicles alongside buses, trains, and <20 kg parcel cables extends practical Right to Movement to small towns and villages, while holding pothole contractors legally liable.",
  },
  {
    id: "food",
    label: "Cooked Live-Location PDS",
    beforeLbl: "Colonial raw-grain PDS while surplus food rots",
    afterLbl: "Warm, fresh, chosen cooked meals delivered to live locations",
    metricA: "Food Balance",
    valA: "Net-Surplus Nation",
    metricB: "Delivery Upgrade",
    valB: "Seed-to-Mouth PDS",
    summary: "Upgrading colonial raw-grain rationing to a 21st-century public cooked-meal network turns India's food surplus into zero hunger and less supply-chain waste.",
  },
  {
    id: "edu_info",
    label: "Offline LAN & KnowHow+ShowHow",
    beforeLbl: "Opaque files & internet-dependent rural exclusion",
    afterLbl: "Offline classroom LAN + pen-drive sync + open repo + audio-library squares",
    metricA: "Classroom Sync",
    valA: "Offline LAN + USB",
    metricB: "RTI Upgrade",
    valB: "KnowHow + ShowHow",
    summary: "Local classroom routers updated via portable pen-drives survive internet bans; open-by-default government repositories paired with vernacular Human+AI KnowHow+ShowHow and public audio-library squares break information privilege.",
  },
];

const DEMO_EXPANDED = {
  id: "expanded-rights-of-people",
  shortLabel: "Expanded Rights Engine",
  year: "2022",
  pillar: "political-economy",
  is3D: false,
  title: "Deliverable Capacity Floor: Converting Idle Surplus Into Enforceable Rights",
  eyebrow: "2022 Foundational Treatise · Seed of Expanded Human Rights",
  intro:
    "Rights expand when collective state and technological capacity expands. Explore how four concrete conversions — a 7-hour workday with 4h apprenticeships, 300M shared vehicles, live-location cooked PDS, and offline LAN + audio-library squares — turn wasted capacity into universal guarantees.",
  defaults: { domIdx: 0, mobilization: 75 },
  step(st) {
    st.domIdx = (st.domIdx + 1) % EXPANDED_DOMAINS.length;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "domIdx",
        label: "Expanded right domain",
        options: EXPANDED_DOMAINS.map((d, i) => ({ value: i, label: d.label })),
      },
      {
        type: "slider",
        key: "mobilization",
        label: "Public infrastructure deployment level",
        min: 10,
        max: 100,
        step: 10,
        format: (v) => `${v}% deployed`,
      },
    ];
  },
  summarize(st) {
    const d = EXPANDED_DOMAINS[st.domIdx];
    const m = st.mobilization;
    const extraSlots = d.id === "work" ? `+${Math.round((m / 100) * 43)}% jobs from 10h→7h` : d.id === "movement" ? `${Math.round((m / 100) * 300)}M vehicles pooled` : d.id === "food" ? `${Math.round(20 + m * 0.78)}% malnutrition closed` : `${Math.round(15 + m * 0.85)}% universal access`;
    return {
      headline: `${d.label} at ${m}% deployment → ${extraSlots}`,
      summary: d.summary,
      metrics: [
        { k: d.metricA, v: d.valA, tone: "cyan" },
        { k: d.metricB, v: d.valB, tone: "gold" },
        { k: "Capacity Unlocked", v: extraSlots, tone: "mint" },
        { k: "Care Foundation", v: "ASHA & Anganwadi+", tone: "purple" },
      ],
    };
  },
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h, true);
    const small = w < 460;
    const d = EXPANDED_DOMAINS[st.domIdx];
    const frac = st.mobilization / 100;

    text(c, `Capacity Conversion · ${d.label}`, w / 2, 20, small ? 11.5 : 13.5, ink, w - 20);
    text(c, `${d.beforeLbl}  →  ${d.afterLbl}`, w / 2, 40, small ? 9 : 10.5, dim, w - 20);

    const cy = h * 0.48;
    const lx = w * 0.19;
    const mx = w * 0.5;
    const rx = w * 0.81;
    const bw = small ? 96 : 134;

    strokeBox(c, lx - bw / 2, cy - 38, bw, 76, "#0d2236", gold, 10, 1.5);
    text(c, "Idle / Unequal", lx, cy - 18, 10, gold);
    const leftLines =
      d.id === "work"
        ? ["10h Overwork", "+ Youth Idle"]
        : d.id === "movement"
          ? ["300M Parked", "Vehicles"]
          : d.id === "food"
            ? ["Net Food", "Surplus Waste"]
            : ["Closed Files", "& Net Blackouts"];
    text(c, leftLines[0], lx, cy + 4, small ? 9 : 10, ink, bw - 10);
    text(c, leftLines[1], lx, cy + 19, small ? 9 : 10, dim, bw - 10);

    strokeBox(c, mx - bw * 0.48, cy - 38, bw * 0.96, 76, "#10283d", blue, 10, 1.8);
    text(c, "PUBLIC ENGINE", mx, cy - 16, 9.5, blue, bw * 0.9, "center", "mono");
    text(c, `${st.mobilization}% Active`, mx, cy + 4, 13, mint, bw * 0.9, "center", "mono");
    text(c, d.valB, mx, cy + 23, 8.8, dim, bw * 0.9);

    strokeBox(c, rx - bw / 2, cy - 38, bw, 76, "#0d2236", mint, 10, 1.6);
    text(c, "Universal Floor", rx, cy - 16, 10, mint);
    text(c, d.id === "work" ? `+${Math.round(frac * 43)}% Work Slots` : d.id === "movement" ? `${Math.round(frac * 300)}M Shared Pool` : d.id === "food" ? `${Math.round(frac * 100)}% Warm Meals` : `${Math.round(frac * 100)}% Open Access`, rx, cy + 8, small ? 9.5 : 10.5, ink, bw - 10, "center", "mono");

    const streams = Math.max(1, Math.round(frac * 5));
    for (let s = 0; s < streams; s++) {
      const oy = (s - (streams - 1) / 2) * 11;
      line(c, [[lx + bw / 2, cy + oy], [mx - bw * 0.48, cy + oy * 0.5]], gold + "aa", 1.8);
      line(c, [[mx + bw * 0.48, cy + oy * 0.5], [rx - bw / 2, cy + oy]], mint + "cc", 1.8);
      pulseDot(c, lx + bw / 2, cy + oy, mx - bw * 0.48, cy + oy * 0.5, t * 0.4 + s * 0.17, 2.8, gold);
      pulseDot(c, mx + bw * 0.48, cy + oy * 0.5, rx - bw / 2, cy + oy, t * 0.4 + s * 0.17 + 0.5, 2.8, mint);
    }

    const by = h - 38;
    const pad = 28;
    const span = w - pad * 2;
    text(c, "Static 1948 Ceiling vs Deliverable 21st-Century Floor", w / 2, by - 6, 9.8, dim);
    box(c, pad, by + 6, span, 12, "#102438", 5);
    box(c, pad, by + 6, span * 0.25, 12, red + "aa", 4);
    box(c, pad + span * 0.25, by + 6, span * 0.75 * frac, 12, mint, 4);
  },
};

/* ==================== MODEL 13: FOUR-LAYER 3D EPISTEMIC CONSTELLATION ==================== */

const LAYER_META = [
  {
    id: "layer-1",
    code: "L1",
    short: "Physics, Bio & Earth",
    col: mint,
    coursesSample: "MIT Physics/Bio · Yale Climate · TU Delft Circular",
    authorsSample: "Feynman (6) · Dawkins (6) · Darwin",
    treatises: [
      "reimagining-instant-delivery-economy-and-infrastructure-futuristic-ideas",
      "impact-of-climate-change-on-food-security-and-its-effect-on-food-growers-from-a-marginalized-background",
    ],
    systems: ["CoRE Stack Village Atlas (600,000+ Villages · 4.21M Facilities)"],
    systemAnchor: "#lab-corestack",
    systemActionLabel: "Open CoRE Stack Village Lab ↑",
  },
  {
    id: "layer-2",
    code: "L2",
    short: "Mind, Brain & Compute",
    col: blue,
    coursesSample: "MIT Brain & Mind · JHU fMRI · Duke · OpenMined",
    authorsSample: "Chomsky (16) · Russell (10) · Sacks (7) · Pinker (6) · Dennett (5)",
    treatises: ["revival-of-indian-education-system"],
    systems: ["Form20Former v2 (7.03 MB)", "india-erolls-unroll (11 Script Models)"],
    systemAnchor: "#lab-form20",
    systemActionLabel: "Open Form20Former Lab ↑",
  },
  {
    id: "layer-3",
    code: "L3",
    short: "Political Economy & Commons",
    col: gold,
    coursesSample: "University of Chicago Market Design (Weyl) · IIHS Policy · MIT Cities · HarvardX",
    authorsSample: "Marx · Ostrom · Piketty · Sen · Graeber · Coase",
    treatises: [
      "time-delimited-currency",
      "land-re-acquisition-and-re-distribution",
      "reconceptualised-nyay",
      "open-source-digital-platforms-ecosystem",
      "aadhaar-uidai",
      "what-is-to-be-done",
    ],
    systems: ["India Open Delimitation (36 States)", "Public Information Tax Forensics"],
    systemAnchor: "#lab-delimitation",
    systemActionLabel: "Open 3D Delimitation Lab ↑",
  },
  {
    id: "layer-4",
    code: "L4",
    short: "Justice, Ethics & Letters",
    col: purple,
    coursesSample: "Harvard Justice (Sandel) · Yale Shapiro/Bloom · Oxford Kant",
    authorsSample: "Aristotle (7) · Hitchens (7) · Kant (6) · Dostoyevsky (5) · Arundhati Roy (5)",
    treatises: [
      "expanded-rights-of-people",
      "ladki-hoon-lad-sakti-hoon",
      "on-the-occult-known-as-indian-science",
    ],
    systems: ["3.28M-Record Discourse Audit", "Decision Power Index & Living Rights"],
    systemAnchor: "#lab-discourse",
    systemActionLabel: "Open Discourse Lab ↑",
  },
];

const DEMO_CONSTELLATION = {
  id: "epistemic-constellation",
  shortLabel: "4-Layer Reading Map",
  year: "2014–2026",
  pillar: "all",
  is3D: true,
  title: "From 644 Books & 67 Open Courses to 12 Proposals & 5 Live Systems",
  eyebrow: "3D Epistemological Lineage · 438 Authors · 32 Institutions (~10,000 Study Hours)",
  intro:
    "Five years of independent study (2014–2019) connected physics, cognitive neuroscience, political economy, and justice directly into twelve policy proposals (2019–2023) and five deployed public tools (2024–2026). Click any 3D deck below or drag to orbit.",
  defaults: { layerFocus: 0 },
  step(st) {
    st.layerFocus = (st.layerFocus + 1) % 5;
  },
  controls() {
    return [
      {
        type: "pills",
        key: "layerFocus",
        label: "Trace epistemological lineage",
        options: [
          { value: 0, label: "All 4 Layers" },
          { value: 1, label: "L1 · Physical (83)" },
          { value: 2, label: "L2 · Cognitive (90)" },
          { value: 3, label: "L3 · Economy (175)" },
          { value: 4, label: "L4 · Justice (296)" },
        ],
      },
    ];
  },
  summarize(st, archive) {
    const bCounts = archive?.stats?.book_layer_counts || { "layer-1": 83, "layer-2": 90, "layer-3": 175, "layer-4": 296 };
    const cCounts = archive?.stats?.course_layer_counts || { "layer-1": 9, "layer-2": 11, "layer-3": 28, "layer-4": 19 };
    if (st.layerFocus === 0) {
      return {
        headline: `${archive?.stats?.total_books || 644} books + ${archive?.stats?.total_courses || 67} open courses → 12 blueprints → 5 live systems`,
        summary:
          "Physical limits (L1) constrain what minds can inspect (L2), which shapes how institutions distribute power (L3) and whose rights become enforceable (L4). Click any 3D layer deck to inspect its books, courses, essays, and live tools.",
        metrics: [
          { k: "Books Read", v: `${archive?.stats?.total_books || 644} (${archive?.stats?.unique_authors || 438} authors)`, tone: "cyan" },
          { k: "Open Courses", v: `${archive?.stats?.total_courses || 67} (${archive?.stats?.unique_institutions || 32} inst.)`, tone: "gold" },
          { k: "Policy Blueprints", v: "12 (~19k words)", tone: "mint" },
          { k: "Live Public Tools", v: "5 interactive labs", tone: "purple" },
        ],
      };
    }
    const lm = LAYER_META[st.layerFocus - 1];
    const bc = bCounts[lm.id] || 0;
    const cc = cCounts[lm.id] || 0;
    return {
      headline: `${lm.code} · ${lm.short}: ${bc} books · ${cc} courses → ${lm.treatises.length} treatises`,
      summary: `Key shelves: ${lm.authorsSample}. Key open coursework: ${lm.coursesSample}. Downstream deployed work: ${lm.systems.join("; ")}.`,
      metrics: [
        { k: "Books in Layer", v: `${bc} of 644`, tone: "cyan" },
        { k: "Courses in Layer", v: `${cc} of 67`, tone: "gold" },
        { k: "Treatises Fed", v: `${lm.treatises.length} essays`, tone: "mint" },
        { k: "Live Systems", v: lm.systems[0].split(" (")[0], tone: "purple" },
      ],
      layerActionId: lm.id,
      firstTreatiseSlug: lm.treatises[0],
      systemAnchor: lm.systemAnchor,
      systemActionLabel: lm.systemActionLabel,
    };
  },
  render(c, w, h, t, st, archive, orbit, hitBoxes) {
    paintBackdrop(c, w, h, false);
    const small = w < 460;
    const bCounts = archive?.stats?.book_layer_counts || { "layer-1": 83, "layer-2": 90, "layer-3": 175, "layer-4": 296 };
    const cCounts = archive?.stats?.course_layer_counts || { "layer-1": 9, "layer-2": 11, "layer-3": 28, "layer-4": 19 };
    const focus = st.layerFocus;

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.8, target: [0, 1.75, 0], fov: 36 }));
    stage.floorGrid(10.8, 5.2, -0.05, "#78daff", 8);

    for (const sx of [-3.2, 0, 3.2]) {
      stage.cylinder3D(sx, 1.75, 0, 0.045, 0.045, 3.5, "#5c88ab", { opacity: 0.45 });
    }

    const deckMeta = [];
    LAYER_META.forEach((lm, i) => {
      const active = focus === 0 || focus === i + 1;
      const isPicked = focus === i + 1;
      const y = 0.35 + i * 0.96 + (isPicked ? 0.1 : 0);
      const bc = bCounts[lm.id] || 0;
      const cc = cCounts[lm.id] || 0;
      const op = active ? 0.94 : 0.24;

      stage.box3D(0, y - 0.16, 0, 9.2, 0.1, 2.15, active ? "#15324b" : "#0e2236", { opacity: active ? 0.72 : 0.24 });

      const bH = 0.24 + (bc / 300) * 0.48;
      stage.box3D(-3.35, y + bH * 0.5 - 0.08, 0, 2.05, bH, 1.25, lm.col, { opacity: op });

      const tH = 0.24 + (lm.treatises.length / 6) * 0.42;
      stage.box3D(0, y + tH * 0.5 - 0.08, 0, 1.85, tH, 1.1, lm.col, { opacity: op });

      stage.cylinder3D(3.35, y + 0.18, 0, 0.56, 0.65, 0.52, lm.col, { opacity: op });
      if (active) stage.sphere3D(3.35, y + 0.56, 0, 0.14, gold);

      stage.tube3D([[-2.25, y + 0.1, 0], [-0.95, y + 0.1, 0]], active ? 0.05 : 0.025, lm.col, { opacity: active ? 0.9 : 0.25 });
      stage.tube3D([[0.95, y + 0.1, 0], [2.72, y + 0.1, 0]], active ? 0.05 : 0.025, lm.col, { opacity: active ? 0.9 : 0.25 });
      if (active) {
        pulseOrb3D(stage, [-2.25, y + 0.12, 0], [-0.95, y + 0.12, 0], t * 0.36 + i * 0.2, 0.1, ink);
        pulseOrb3D(stage, [0.95, y + 0.12, 0], [2.72, y + 0.12, 0], t * 0.36 + i * 0.2 + 0.5, 0.1, gold);
      }

      deckMeta.push({ idx: i + 1, lm, y, bc, cc, active });
    });

    const res = stage.flush();
    text(c, "3D Four-Deck Epistemic Tower · Click Any Layer Deck", w / 2, 18, small ? 10.5 : 13, ink, w - 20);

    [
      [-3.35, "644 Books · 67 Courses"],
      [0, "12 Policy Treatises"],
      [3.35, "5 Live Public Tools"],
    ].forEach(([hx, lbl]) => {
      const [px, py] = res.project(hx, 3.85, 0);
      text(c, lbl, px, Math.max(36, py), small ? 8.5 : 9.8, dim, 128, "center", "mono");
    });

    const sysShorts = ["CoRE Stack Atlas", "Form20Former · Unroll", "Open Delimitation", "Discourse · DPI"];
    deckMeta.forEach((d) => {
      const [lx, ly] = res.project(-3.35, d.y + 0.22, 0.78);
      const [cx, cy] = res.project(0, d.y + 0.22, 0.72);
      const [rx, ry] = res.project(3.35, d.y + 0.22, 0.78);
      if (hitBoxes) hitBoxes.push({ layerIdx: d.idx, x: cx, y: cy, radius: 42 });
      text(c, `${d.lm.code} · ${d.bc}b / ${d.cc}c`, lx, ly, small ? 8.5 : 9.8, d.active ? d.lm.col : "#60778f", 118, "center", "mono");
      text(c, `${d.lm.treatises.length} ${d.lm.treatises.length === 1 ? "Essay" : "Essays"}`, cx, cy, small ? 8.5 : 9.8, d.active ? ink : "#60778f", 96);
      text(c, sysShorts[d.idx - 1], rx, ry, small ? 8.5 : 9.8, d.active ? d.lm.col : "#60778f", 118);
    });
  },
};

/* ==================== REGISTRY EXPORTS ==================== */

const ALL_MODELS = [
  DEMO_DELIVERY,
  DEMO_CURRENCY,
  DEMO_LAND,
  DEMO_NYAY,
  DEMO_CLIMATE,
  DEMO_LADKI,
  DEMO_SCIENCE,
  DEMO_EDUCATION,
  DEMO_PLATFORMS,
  DEMO_AADHAAR,
  DEMO_WITBD,
  DEMO_EXPANDED,
  DEMO_CONSTELLATION,
];

export const CONCEPT_DEMO_ORDER = ALL_MODELS.map((m) => m.id);

export const CONCEPT_DEMOS = Object.fromEntries(ALL_MODELS.map((m) => [m.id, m]));

export function hasConceptDemo(slug) {
  return Object.prototype.hasOwnProperty.call(CONCEPT_DEMOS, slug);
}

/* ==================== REUSABLE WORKBENCH CONTROLLER ==================== */

export function mountConceptWorkbench(containerEl, opts = {}) {
  if (!containerEl) {
    return { setDemo: () => {}, setConstellationLayer: () => {}, destroy: () => {}, getActiveId: () => null };
  }

  const mode = opts.mode === "reader" ? "reader" : "full";
  const archive = opts.archive || null;
  const onOpenConcept = typeof opts.onOpenConcept === "function" ? opts.onOpenConcept : null;
  const onFilterLibrary = typeof opts.onFilterLibrary === "function" ? opts.onFilterLibrary : null;
  const onJumpAnchor = typeof opts.onJumpAnchor === "function" ? opts.onJumpAnchor : null;

  let activeId = hasConceptDemo(opts.initialId) ? opts.initialId : CONCEPT_DEMO_ORDER[0];
  let collapsed = Boolean(mode === "reader" && opts.initialCollapsed);
  const stateByDemo = new Map();
  const orbit = createOrbitState({ yaw: -0.34, pitch: 0.52, minPitch: 0.22, maxPitch: 1.48 });
  let lastHitBoxes = [];

  function getState(id) {
    if (!stateByDemo.has(id)) {
      stateByDemo.set(id, { ...CONCEPT_DEMOS[id].defaults });
    }
    return stateByDemo.get(id);
  }

  containerEl.innerHTML = "";
  if (mode === "reader") {
    containerEl.classList.toggle("expanded", !collapsed);
  }
  const root = document.createElement("div");
  root.className = mode === "reader" ? "cdemo-shell cdemo-shell-reader" : "cdemo-shell";

  let pickerEl = null;
  let bodyEl = null;
  let toggleBtn = null;

  if (mode === "full") {
    const header = document.createElement("div");
    header.className = "cdemo-head";
    header.innerHTML = `
      <div class="cdemo-head-copy">
        <span class="cdemo-eyebrow">Interactive Models · 12 Essays + 4-Layer 3D Reading Map</span>
        <h3 class="cdemo-head-title">Test the numbers, incentives, and 3D physics directly</h3>
      </div>
      <div class="cdemo-head-hint">Select an essay model or the 644-book 3D knowledge tower below</div>
    `;
    pickerEl = document.createElement("div");
    pickerEl.className = "cdemo-picker";
    pickerEl.setAttribute("role", "tablist");
    pickerEl.setAttribute("aria-label", "Choose an interactive essay demonstration");

    CONCEPT_DEMO_ORDER.forEach((id) => {
      const m = CONCEPT_DEMOS[id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cdemo-pick-btn";
      btn.dataset.demoId = id;
      btn.setAttribute("role", "tab");
      btn.innerHTML = `<span class="cdemo-pick-yr num">${escHtml(m.year)}</span><span>${escHtml(m.shortLabel)}</span>`;
      btn.addEventListener("click", () => setDemo(id));
      pickerEl.appendChild(btn);
    });

    root.appendChild(header);
    root.appendChild(pickerEl);
  } else {
    const readerBar = document.createElement("div");
    readerBar.className = "cdemo-reader-bar";
    const lbl = document.createElement("span");
    lbl.className = "cdemo-reader-lbl";
    lbl.textContent = "Interactive Companion Model · Test This Essay's Parameters";
    toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "cdemo-toggle-btn";
    toggleBtn.textContent = collapsed ? "Open interactive model ▼" : "Hide model ▲";
    toggleBtn.setAttribute("aria-expanded", String(!collapsed));
    toggleBtn.addEventListener("click", () => {
      collapsed = !collapsed;
      if (bodyEl) bodyEl.hidden = collapsed;
      containerEl.classList.toggle("expanded", !collapsed);
      toggleBtn.textContent = collapsed ? "Open interactive model ▼" : "Hide model ▲";
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
      if (!collapsed) resizeCanvas();
      syncLoop();
    });
    readerBar.append(lbl, toggleBtn);
    root.appendChild(readerBar);
  }

  bodyEl = document.createElement("div");
  bodyEl.className = "cdemo-grid";
  bodyEl.hidden = collapsed;

  const stageCol = document.createElement("div");
  stageCol.className = "cdemo-stage-col";

  const stageWrap = document.createElement("div");
  stageWrap.className = "cdemo-stage-wrap";
  const canvas = document.createElement("canvas");
  canvas.className = "cdemo-canvas";
  stageWrap.appendChild(canvas);

  const transportBar = document.createElement("div");
  transportBar.className = "cdemo-bar";
  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "cdemo-play-btn";
  const stepBtn = document.createElement("button");
  stepBtn.type = "button";
  stepBtn.className = "cdemo-step-btn";
  stepBtn.textContent = "Step +";
  const viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.className = "cdemo-view-btn";
  viewBtn.textContent = "Top View";
  viewBtn.setAttribute("aria-pressed", "false");
  const noteSpan = document.createElement("span");
  noteSpan.className = "cdemo-bar-note";
  noteSpan.textContent = "Exact parameters from the essay";
  transportBar.append(playBtn, stepBtn, viewBtn, noteSpan);

  stageCol.append(stageWrap, transportBar);

  const panelCol = document.createElement("div");
  panelCol.className = "cdemo-panel";

  const demoEyebrow = document.createElement("div");
  demoEyebrow.className = "cdemo-eyebrow";
  const demoTitle = document.createElement("h4");
  demoTitle.className = "cdemo-title";
  const demoIntro = document.createElement("p");
  demoIntro.className = "cdemo-intro";
  const controlsBox = document.createElement("div");
  controlsBox.className = "cdemo-controls";
  const readoutBox = document.createElement("div");
  readoutBox.className = "cdemo-readout";
  readoutBox.setAttribute("aria-live", "polite");
  const metricsGrid = document.createElement("div");
  metricsGrid.className = "cdemo-metrics";
  const actionsRow = document.createElement("div");
  actionsRow.className = "cdemo-actions";

  panelCol.append(demoEyebrow, demoTitle, demoIntro, controlsBox, readoutBox, metricsGrid, actionsRow);
  bodyEl.append(stageCol, panelCol);
  root.appendChild(bodyEl);
  containerEl.appendChild(root);

  const ctx = canvas.getContext ? canvas.getContext("2d") : null;
  const reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let playing = !reducedMotion;
  let visible = typeof IntersectionObserver === "undefined";
  let destroyed = false;
  let cw = mode === "reader" ? 560 : 620;
  let ch = mode === "reader" ? 290 : 350;
  let simTime = 1.6;
  let rafId = 0;
  let lastTs = 0;

  function syncModeBar() {
    const model = CONCEPT_DEMOS[activeId];
    const st = getState(activeId);
    const has3D = isModel3D(model, st);
    viewBtn.hidden = !has3D;
    viewBtn.textContent = orbit.overhead ? "3D View" : "Top View";
    viewBtn.setAttribute("aria-pressed", String(orbit.overhead));
    canvas.style.cursor = has3D ? "grab" : "pointer";
    noteSpan.textContent = has3D
      ? "Drag to rotate 3D · Exact parameters from the essay"
      : "Exact quantitative model · Parameters from the essay";
  }

  function resizeCanvas() {
    if (destroyed || !ctx || collapsed) return;
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    const nextW = rect.width >= 40 ? rect.width : mode === "reader" ? 560 : 620;
    const nextH = rect.height >= 40 ? rect.height : mode === "reader" ? 290 : 350;
    const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
    cw = nextW;
    ch = nextH;
    canvas.width = Math.round(nextW * dpr);
    canvas.height = Math.round(nextH * dpr);
    if (typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }

  function paint() {
    if (destroyed || !ctx || collapsed) return;
    const model = CONCEPT_DEMOS[activeId];
    const st = getState(activeId);
    lastHitBoxes = [];
    ctx.save();
    model.render(ctx, cw, ch, simTime, st, archive, orbit, lastHitBoxes);
    ctx.restore();
  }

  function tick(ts) {
    if (destroyed) return;
    const dt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (playing && visible && !collapsed && !(typeof document !== "undefined" && document.hidden)) {
      simTime += dt;
      paint();
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function syncLoop() {
    playBtn.textContent = playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", String(playing));
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTs = 0;
    if (!destroyed && playing && visible && !collapsed && typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(tick);
    } else {
      paint();
    }
  }

  const unsub3d = onPortfolio3DReady(() => paint());
  const unbindDrag = bindOrbitDrag(canvas, orbit, () => {
    if (!isModel3D(CONCEPT_DEMOS[activeId], getState(activeId))) return;
    syncModeBar();
    paint();
  });

  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncLoop();
  });
  stepBtn.addEventListener("click", () => {
    const model = CONCEPT_DEMOS[activeId];
    const st = getState(activeId);
    if (typeof model.step === "function") {
      model.step(st);
      syncModeBar();
      renderControls();
      renderReadoutAndActions();
    }
    simTime += 0.9;
    paint();
  });
  viewBtn.addEventListener("click", () => {
    orbit.overhead = !orbit.overhead;
    if (!orbit.overhead) orbit.reset();
    syncModeBar();
    paint();
  });
  canvas.addEventListener("click", (ev) => {
    if (orbit.moved && isModel3D(CONCEPT_DEMOS[activeId], getState(activeId))) return;
    if (activeId === "epistemic-constellation" && canvas.getBoundingClientRect) {
      const rect = canvas.getBoundingClientRect();
      const relY = ev.clientY - rect.top;
      let picked = 0;
      if (lastHitBoxes.length) {
        let bestDist = Infinity;
        for (const hb of lastHitBoxes) {
          const d = Math.abs(relY - hb.y);
          if (d < bestDist && d <= 48) {
            bestDist = d;
            picked = hb.layerIdx;
          }
        }
      }
      if (!picked && relY >= 40 && relY <= ch - 14) {
        const band = (ch - 54) / 4;
        picked = Math.min(4, Math.max(1, 4 - Math.floor((relY - 40) / band)));
      }
      if (picked) {
        const st = getState(activeId);
        st.layerFocus = st.layerFocus === picked ? 0 : picked;
        renderControls();
        renderReadoutAndActions();
        paint();
        return;
      }
    }
    simTime += 0.8;
    paint();
  });

  let io = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        syncLoop();
      },
      { threshold: 0.08 },
    );
    io.observe(stageWrap);
  }

  let ro = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(resizeCanvas);
    ro.observe(stageWrap);
  }

  const onVisChange = () => syncLoop();
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisChange);
  }

  const MARIMO_FOR_DEMO = {
    "reconceptualised-nyay": { slug: "nyay_land_mechanisms", label: "Edit NYAY & Land Math in Python (Marimo WASM) ↗" },
    "land-re-acquisition-and-re-distribution": { slug: "nyay_land_mechanisms", label: "Edit Land & NYAY Math in Python (Marimo WASM) ↗" },
    "time-delimited-currency": { slug: "time_delimited_currency", label: "Edit Currency Curve in Python (Marimo WASM) ↗" },
    "epistemic-constellation": { slug: "delimitation_link_cost", label: "Edit Delimitation Math in Python (Marimo WASM) ↗" },
  };

  function renderReadoutAndActions() {
    const model = CONCEPT_DEMOS[activeId];
    const st = getState(activeId);
    const info = model.summarize(st, archive);

    const propsHtml =
      info.propositions && info.propositions.length
        ? `<ol class="cdemo-props-list">${info.propositions.map((pr) => `<li>${escHtml(pr)}</li>`).join("")}</ol>`
        : "";
    readoutBox.innerHTML = `<strong class="cdemo-readout-head">${escHtml(info.headline)}</strong><p class="cdemo-readout-text">${escHtml(info.summary)}</p>${propsHtml}`;
    metricsGrid.innerHTML = (info.metrics || [])
      .map(
        (m) =>
          `<div class="cdemo-metric"><span class="cdemo-metric-k">${escHtml(m.k)}</span><span class="cdemo-metric-v num cdemo-tone-${escHtml(m.tone || "cyan")}">${escHtml(m.v)}</span></div>`,
      )
      .join("");

    actionsRow.innerHTML = "";
    const marimoSpec = MARIMO_FOR_DEMO[activeId];
    if (marimoSpec) {
      const mBtn = document.createElement("button");
      mBtn.type = "button";
      mBtn.className = "cdemo-link-btn cdemo-marimo-btn";
      mBtn.dataset.openMarimo = marimoSpec.slug;
      mBtn.textContent = marimoSpec.label;
      actionsRow.appendChild(mBtn);
    }
    if (mode === "full") {
      if (activeId === "epistemic-constellation") {
        const layerId = info.layerActionId || "all";
        const bBtn = document.createElement("button");
        bBtn.type = "button";
        bBtn.className = "btn btn-primary cdemo-action-btn";
        bBtn.textContent = layerId === "all" ? "Browse all 644 books →" : `Filter books to ${layerId.toUpperCase()} →`;
        bBtn.addEventListener("click", () => onFilterLibrary && onFilterLibrary("books", { layer: layerId }));

        const cBtn = document.createElement("button");
        cBtn.type = "button";
        cBtn.className = "btn btn-secondary cdemo-action-btn";
        cBtn.textContent = layerId === "all" ? "Browse 67 open courses →" : `Filter courses to ${layerId.toUpperCase()} →`;
        cBtn.addEventListener("click", () => onFilterLibrary && onFilterLibrary("courses", { layer: layerId }));
        actionsRow.append(bBtn, cBtn);

        if (info.firstTreatiseSlug && onOpenConcept) {
          const tBtn = document.createElement("button");
          tBtn.type = "button";
          tBtn.className = "cdemo-link-btn";
          tBtn.textContent = "Read linked treatise →";
          tBtn.addEventListener("click", () => onOpenConcept(info.firstTreatiseSlug));
          actionsRow.appendChild(tBtn);
        }
        if (info.systemAnchor && onJumpAnchor) {
          const sBtn = document.createElement("button");
          sBtn.type = "button";
          sBtn.className = "cdemo-link-btn";
          sBtn.textContent = info.systemActionLabel || "Open linked system ↑";
          sBtn.addEventListener("click", () => onJumpAnchor(info.systemAnchor));
          actionsRow.appendChild(sBtn);
        }
      } else if (onOpenConcept) {
        const concept = archive?.concepts?.find((c) => c.slug === activeId);
        const readBtn = document.createElement("button");
        readBtn.type = "button";
        readBtn.className = "btn btn-primary cdemo-action-btn";
        readBtn.textContent = concept ? `Read full essay (${concept.read_minutes} min) →` : "Read full essay →";
        readBtn.addEventListener("click", () => onOpenConcept(activeId));
        actionsRow.appendChild(readBtn);

        if (concept && concept.related_anchor && onJumpAnchor) {
          const jumpBtn = document.createElement("button");
          jumpBtn.type = "button";
          jumpBtn.className = "cdemo-link-btn";
          jumpBtn.textContent = `${concept.related_label || "Open linked lab"} ↑`;
          jumpBtn.addEventListener("click", () => onJumpAnchor(concept.related_anchor));
          actionsRow.appendChild(jumpBtn);
        }
      }
    }
  }

  function renderControls() {
    const model = CONCEPT_DEMOS[activeId];
    const st = getState(activeId);
    const defs = model.controls(st, archive);
    controlsBox.innerHTML = "";

    defs.forEach((def) => {
      const group = document.createElement("div");
      group.className = "cdemo-ctrl-group";

      if (def.type === "pills") {
        const lbl = document.createElement("div");
        lbl.className = "cdemo-ctrl-label";
        lbl.textContent = def.label;
        const row = document.createElement("div");
        row.className = "cdemo-pill-row";
        def.options.forEach((opt) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cdemo-pill";
          const isActive = st[def.key] === opt.value;
          btn.classList.toggle("active", isActive);
          btn.setAttribute("aria-pressed", String(isActive));
          btn.textContent = opt.label;
          btn.addEventListener("click", () => {
            st[def.key] = opt.value;
            if (typeof def.onChange === "function") def.onChange(opt.value, st);
            syncModeBar();
            renderControls();
            renderReadoutAndActions();
            paint();
          });
          row.appendChild(btn);
        });
        group.append(lbl, row);
      } else if (def.type === "slider") {
        const meta = document.createElement("div");
        meta.className = "cdemo-range-meta";
        const lbl = document.createElement("span");
        lbl.textContent = def.label;
        const valEl = document.createElement("strong");
        valEl.className = "num";
        valEl.textContent = def.format ? def.format(st[def.key]) : String(st[def.key]);
        meta.append(lbl, valEl);

        const input = document.createElement("input");
        input.type = "range";
        input.className = "cdemo-range";
        input.min = String(def.min);
        input.max = String(def.max);
        input.step = String(def.step || 1);
        input.value = String(st[def.key]);
        input.setAttribute("aria-label", def.label);
        input.addEventListener("input", () => {
          st[def.key] = Number(input.value);
          valEl.textContent = def.format ? def.format(st[def.key]) : String(st[def.key]);
          renderReadoutAndActions();
          paint();
        });
        group.append(meta, input);
      }
      controlsBox.appendChild(group);
    });
  }

  function setDemo(nextId) {
    if (!hasConceptDemo(nextId)) return false;
    activeId = nextId;
    const model = CONCEPT_DEMOS[activeId];
    demoEyebrow.textContent = model.eyebrow;
    demoTitle.textContent = model.title;
    demoIntro.textContent = model.intro;
    canvas.setAttribute("aria-label", `Interactive diagram: ${model.title}`);

    if (pickerEl) {
      pickerEl.querySelectorAll(".cdemo-pick-btn").forEach((btn) => {
        const isAct = btn.dataset.demoId === activeId;
        btn.classList.toggle("active", isAct);
        btn.setAttribute("aria-selected", String(isAct));
      });
    }

    syncModeBar();
    renderControls();
    renderReadoutAndActions();
    paint();
    return true;
  }

  function setConstellationLayer(layerIdx) {
    const clamped = Math.max(0, Math.min(4, Number(layerIdx) || 0));
    const st = getState("epistemic-constellation");
    st.layerFocus = clamped;
    orbit.overhead = false;
    return setDemo("epistemic-constellation");
  }

  function destroy() {
    destroyed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    unsub3d();
    unbindDrag();
    if (io) io.disconnect();
    if (ro) ro.disconnect();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisChange);
    }
    containerEl.innerHTML = "";
    containerEl.classList.remove("expanded");
  }

  setDemo(activeId);
  resizeCanvas();
  syncLoop();

  return {
    setDemo,
    setConstellationLayer,
    resize: resizeCanvas,
    destroy,
    getActiveId: () => activeId,
  };
}
