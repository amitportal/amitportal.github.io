/**
 * Interactive 3D visual & quantitative demonstrations for all 12 published essays (2019–2023)
 * plus the Four-Layer 3D Epistemic Constellation (644 books, 67 open courses, 12 essays, 5 live systems).
 *
 * Every model parameter, table row, and institutional rule is taken directly from
 * data/commons_archive.json. Rendered through the shared Three.js WebGL + Software3D
 * compositor (portfolio-3d.js) with drag-to-orbit and overhead toggle.
 * Zero external dependencies; isolated cdemo-* DOM namespace.
 */

import { beginStage3D, bindOrbitDrag, createOrbitState, onPortfolio3DReady } from "./portfolio-3d.js";
import { clamp01, lerp } from "./stage-engine.js";
import { blue, dim, gold, ink, mint, purple, red, text } from "./theatres/story.js";

const TAU = Math.PI * 2;

/* ==================== SHARED HELPERS ==================== */

function paintBackdrop(c, w, h) {
  const g = c.createRadialGradient(w * 0.5, h * 0.34, 0, w * 0.5, h * 0.52, Math.max(w, h) * 0.8);
  g.addColorStop(0, "#163549");
  g.addColorStop(0.62, "#0b1e33");
  g.addColorStop(1, "#06101f");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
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
    dist: defaults.dist ?? 13.4,
    target: defaults.target || [0, 0.7, 0],
    fov: defaults.fov ?? 35,
  };
}

function pulseOrb3D(stage, p0, p1, u, r, color) {
  const f = ((u % 1) + 1) % 1;
  stage.sphere3D(lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f), lerp(p0[2], p1[2], f), r, color);
}

/* ==================== MODEL 1: INSTANT DELIVERY & 3D CABLE PODS (2023) ==================== */

const BANGALORE_FLEET = [
  { name: "Bikes (Personal)", short: "Pers. Bike", veh: 100, drv: 0, load: 100, count: 3500000, essM: 350, dwM: 350, ratio: 2.0 },
  { name: "Bikes (Delivery)", short: "Deliv. Bike", veh: 100, drv: 70, load: 15, count: 800000, essM: 12, dwM: 136, ratio: 12.33 },
  { name: "Bikes (Rider)", short: "Rider Bike", veh: 100, drv: 70, load: 75, count: 700000, essM: 52.5, dwM: 119, ratio: 3.27 },
  { name: "Cars (Personal)", short: "Pers. Car", veh: 1300, drv: 0, load: 170, count: 800000, essM: 136, dwM: 1040, ratio: 8.65 },
  { name: "Cars (Rider)", short: "Cab Car", veh: 1300, drv: 75, load: 150, count: 200000, essM: 30, dwM: 275, ratio: 10.17 },
  { name: "Autos", short: "Autos", veh: 800, drv: 70, load: 140, count: 600000, essM: 84, dwM: 522, ratio: 7.21 },
  { name: "Trucks", short: "Trucks", veh: 15000, drv: 150, load: 6000, count: 200000, essM: 1200, dwM: 3030, ratio: 3.53 },
  { name: "Buses", short: "Buses", veh: 16000, drv: 150, load: 1500, count: 10000, essM: 15, dwM: 161.5, ratio: 11.77 },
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
  title: "Deadweight Ratios & Overhead Cable-Pod Network",
  eyebrow: "2023 Logistics Blueprint · DWPLR & Curved Track Switching",
  intro:
    "Road vehicles haul three times more metal and driver mass than essentials across Bangalore (4.00× total mass, driving 7–11% of global emissions). Shift motors, power, and switching intelligence into fixed overhead cables to keep the moving pod light.",
  defaults: { modeIdx: 0, junction: 1, dwplrTarget: 90 },
  controls(st) {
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
        label: "Cable intersection mechanics",
        options: [
          { value: 0, label: "90° Perpendicular (Brake & Swing)" },
          { value: 1, label: "Curved Switch Rail (Continuous)" },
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
          ? `Curved semi-rigid switch rails bank pods cleanly onto branch lines without slowing traffic behind, cutting deadweight ${Math.round(factorVsBike).toLocaleString("en-IN")}× versus a 175 kg bike + rider.`
          : "At a perpendicular 90° intersection, each pod must brake sharply so centrifugal swing does not destabilise the suspended parcel, causing pods behind it to queue.",
      metrics: [
        { k: "Bike + Rider (175 kg)", v: `${Math.round(bikeRatio).toLocaleString("en-IN")}×`, tone: "coral" },
        { k: "Auto / Car Extra", v: `${Math.round(autoRatio).toLocaleString("en-IN")}× / ${Math.round(carRatio).toLocaleString("en-IN")}×`, tone: "gold" },
        { k: "Cable Pod Support", v: podSupportKg < 1 ? `${Math.round(podSupportKg * 1000)} g (${podRatio.toFixed(1)}×)` : `${podSupportKg.toFixed(1)} kg (${podRatio.toFixed(2)}×)`, tone: "mint" },
        { k: "India 14M/day Saved", v: `${Number(dailySavedKt).toLocaleString("en-IN")}k tonnes/day`, tone: "cyan" },
      ],
    };
  },
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const mode = DELIVERY_MODES[st.modeIdx];
    const dwplr = st.dwplrTarget / 100;

    if (mode.id === "bangalore") {
      const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.2, target: [0, 1.15, 0.1] }));
      stage.floorGrid(10.8, 5.4, 0, "#78daff", 8);
      const maxR = 13.0;
      BANGALORE_FLEET.forEach((row, i) => {
        const x = -4.2 + i * 1.2;
        const essH = (1 / maxR) * 3.3;
        const dwH = Math.max(0.18, ((row.ratio - 1) / maxR) * 3.3);
        const col = row.name.includes("Delivery") ? red : row.ratio >= 8 ? gold : blue;
        // Front emerald essential plinth + taller deadweight monolith behind
        stage.box3D(x, essH * 0.5, 1.05, 0.72, essH, 0.65, mint);
        stage.box3D(x, dwH * 0.5, -0.45, 0.78, dwH, 0.95, col);
      });
      const res = stage.flush();
      text(c, "Bangalore 3D Road Deadweight Audit · Citywide 4.00×", w / 2, 20, small ? 11.5 : 14, ink, w - 20);
      BANGALORE_FLEET.forEach((row, i) => {
        const x = -4.2 + i * 1.2;
        const dwH = Math.max(0.18, ((row.ratio - 1) / maxR) * 3.3);
        const col = row.name.includes("Delivery") ? red : row.ratio >= 8 ? gold : blue;
        const [tx, ty] = res.project(x, dwH + 0.34, -0.45);
        const [bx, by] = res.project(x, 0.12, 1.85);
        text(c, row.ratio.toFixed(1) + "×", tx, Math.max(38, ty), small ? 8.5 : 10, col, 48, "center", "mono");
        if (!small || i % 2 === 0 || row.name.includes("Delivery")) {
          text(c, row.short, bx, Math.min(h - 24, by), small ? 8 : 9.2, row.name.includes("Delivery") ? red : dim, 60);
        }
      });
      text(c, "Mint = 1× essential mass  ·  Back towers = vehicle + driver deadweight", w / 2, h - 11, small ? 9 : 10.5, dim, w - 18);
      return;
    }

    // 3D Streetscape + Overhead Solar Cable Network + Front Log-Scale Deadweight Towers
    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.4, target: [0, 1.05, 0.2] }));
    stage.floorGrid(11.0, 6.8, 0, "#6ee8bc", 8);

    // Calm pedestrian street + miniature urban buildings along rear
    stage.box3D(0, 0.04, -0.35, 10.2, 0.08, 1.5, "#173047");
    const bldgs = [
      [-4.1, 1.4, "#1b3a54"],
      [-2.1, 2.0, "#1f4260"],
      [0.3, 1.65, "#19354d"],
      [2.5, 2.15, "#1f4260"],
      [4.2, 1.5, "#1b3a54"],
    ];
    bldgs.forEach(([bx, bh, col]) => {
      stage.box3D(bx, bh * 0.5, -2.15, 1.35, bh, 1.15, col);
    });

    // Pedestrian walking safely on calm street
    const pedX = lerp(-2.6, 0.4, 0.5 + 0.5 * Math.sin(t * 0.8));
    stage.cylinder3D(pedX, 0.34, -0.3, 0.09, 0.11, 0.52, mint);
    stage.sphere3D(pedX, 0.72, -0.3, 0.13, gold);

    // 3 Overhead Cable Pylons & Main Taut Solar Cable (y = 2.65)
    const cableY = 2.65;
    for (const px of [-4.4, 0.6, 4.4]) {
      stage.cylinder3D(px, cableY * 0.5, -0.95, 0.08, 0.12, cableY, "#698ca8");
      stage.box3D(px, cableY + 0.05, -0.45, 0.16, 0.1, 1.1, "#698ca8");
    }
    stage.tube3D([[-4.8, cableY, -0.15], [4.8, cableY, -0.15]], 0.045, mint);

    if (st.junction === 1) {
      // Sweeping 3D curved semi-rigid switch rail into rooftop/hub hoist
      const curvePts = Array.from({ length: 12 }, (_, i) => {
        const u = i / 11;
        return [lerp(-0.4, 3.1, u), cableY - Math.pow(u, 1.7) * 0.35, lerp(-0.15, 1.35, Math.pow(u, 1.4))];
      });
      stage.tube3D(curvePts, 0.05, gold);
      const hoist = 0.5 - 0.5 * Math.cos(t * 2.1);
      const dropY = 2.1 - hoist * 1.15;
      stage.line3D([[3.1, 2.3, 1.35], [3.1, dropY + 0.18, 1.35]], "#b8e9ff", 1.8, [3, 2]);
      stage.box3D(3.1, dropY, 1.35, 0.44, 0.32, 0.34, gold);
      stage.box3D(3.1, 0.25, 1.35, 0.95, 0.5, 0.85, "#244d6e");
    } else {
      // Sharp 90-degree perpendicular T-junction
      stage.tube3D([[0.6, cableY, -0.15], [0.6, cableY, 1.45]], 0.05, red);
    }

    // 4 Suspended 3D Cable Pods riding the main line
    for (let k = 0; k < 4; k++) {
      let u = (t * (st.junction === 1 ? 0.22 : 0.12) + k / 4) % 1;
      if (st.junction === 0 && u > 0.35 && u < 0.62) u = 0.35 + (u - 0.35) * 0.62;
      const px = lerp(-4.5, 4.5, u);
      const nearTurn = st.junction === 0 && Math.abs(px - 0.6) < 1.1;
      const swingZ = nearTurn ? Math.sin(t * 9 + k) * 0.42 : Math.sin(t * 2 + k) * 0.06;
      stage.box3D(px, cableY + 0.04, -0.15, 0.34, 0.14, 0.2, blue);
      stage.line3D([[px, cableY - 0.03, -0.15], [px, cableY - 0.52, -0.15 + swingZ]], ink, 1.5);
      stage.box3D(px, cableY - 0.66, -0.15 + swingZ, 0.42, 0.3, 0.32, nearTurn ? red : mint);
    }

    // Front row: 5 Log-Scaled 3D Deadweight Comparison Columns
    const podSupportKg = mode.id === "medicine" ? Math.max(0.1, 0.2 * (dwplr / 2)) : mode.payloadKg * dwplr;
    const items = [
      { short: "Car", ratio: 1400 / mode.payloadKg, col: red },
      { short: "Auto", ratio: 1000 / mode.payloadKg, col: red },
      { short: "Bike", ratio: 175 / mode.payloadKg, col: gold },
      { short: "Robot", ratio: 73 / mode.payloadKg, col: purple },
      { short: "Cable Pod", ratio: podSupportKg / mode.payloadKg, col: mint },
    ];
    const maxLog = Math.log10(Math.max(...items.map((x) => x.ratio)) + 1);
    items.forEach((it, i) => {
      const ix = -3.8 + i * 1.55;
      const ih = Math.max(0.16, (Math.log10(it.ratio + 1) / maxLog) * 1.55);
      stage.box3D(ix, ih * 0.5, 2.35, 0.72, ih, 0.62, it.col);
    });

    const res = stage.flush();
    text(
      c,
      st.junction === 1 ? "3D Overhead Solar Cable · Curved Switch Rail" : "3D Overhead Cable · 90° Brake & Pendulum Swing",
      w / 2,
      19,
      small ? 10.5 : 13,
      st.junction === 1 ? mint : gold,
      w - 20,
    );
    items.forEach((it, i) => {
      const ix = -3.8 + i * 1.55;
      const ih = Math.max(0.16, (Math.log10(it.ratio + 1) / maxLog) * 1.55);
      const [tx, ty] = res.project(ix, ih + 0.26, 2.35);
      const [bx, by] = res.project(ix, 0.05, 3.0);
      const txtVal = it.ratio >= 100 ? Math.round(it.ratio).toLocaleString("en-IN") + "×" : it.ratio.toFixed(1) + "×";
      text(c, txtVal, tx, Math.max(40, ty), small ? 8.5 : 10, it.col, 62, "center", "mono");
      text(c, it.short, bx, Math.min(h - 12, by), small ? 8 : 9.5, it.col === mint ? mint : dim, 60);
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
  title: "Time-Delimited ₹100 Banknote & Year-4 Step Schedule",
  eyebrow: "2019 Monetary Policy Blueprint · Anti-Hoarding with Cash Privacy",
  intro:
    "Every banknote prints its issue year and 10% step values. Banks stop issuing notes older than 2 years; ordinary households spend or deposit in Year 3 at ₹0 loss with full cash privacy, while unbanked vaults step down 1%/day on the 1st–10th of each month in the final year to ₹0 on 10 October.",
  defaults: { view: 0, day: 125, fullYears: 3 },
  controls(st) {
    return [
      {
        type: "pills",
        key: "view",
        label: "Inspection view",
        options: [
          { value: 0, label: "Full Staged Lifecycle (Years 1–4)" },
          { value: 1, label: "Zoom: Final Year Staircase (Jan–Dec)" },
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
          : `11th–month-end flat plateau at ₹${info.value}`;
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
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const totalYears = st.fullYears + 1;
    let curVal = 100;
    if (st.view === 1) {
      curVal = year4DayInfo(st.day).value;
    } else {
      const curDay = Math.max(1, Math.round((st.day / 365) * totalYears * 365));
      const yr = Math.min(totalYears, Math.floor((curDay - 1) / 365) + 1);
      if (yr === totalYears) curVal = year4DayInfo(((curDay - 1) % 365) + 1).value;
    }

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.25, 0] }));
    stage.floorGrid(10.6, 5.2, 0, "#f0b956", 8);

    // Back lane: Circulating Household ₹100 Elevated Causeway (0% loss)
    stage.box3D(0, 1.35, -1.55, 9.6, 2.7, 0.72, "#194847", { opacity: 0.75 });
    stage.tube3D([[-4.8, 2.74, -1.55], [4.8, 2.74, -1.55]], 0.055, mint);
    for (let k = 0; k < 3; k++) {
      pulseOrb3D(stage, [-4.7, 2.86, -1.55], [4.7, 2.86, -1.55], t * 0.28 + k / 3, 0.13, mint);
    }

    let scrubX = 0;
    let scrubY = (curVal / 100) * 2.7;

    if (st.view === 0) {
      // Full Staged Lifecycle: Year-by-year 3D blocks + Year-4 10-step slope
      const span = 9.6;
      const xAtYr = (yrFrac) => -span * 0.5 + (yrFrac / totalYears) * span;
      const atmEnd = Math.max(1, st.fullYears - 1);
      for (let yr = 0; yr < st.fullYears; yr++) {
        const x0 = xAtYr(yr);
        const x1 = xAtYr(yr + 1);
        const col = yr < atmEnd ? mint : blue;
        stage.box3D((x0 + x1) * 0.5, 1.35, 0.65, x1 - x0 - 0.12, 2.7, 1.15, col);
      }
      // Final year 10 descending steps + RBI audit pad
      const stepW = (xAtYr(totalYears) - xAtYr(st.fullYears)) / 12;
      for (let m = 0; m < 12; m++) {
        const val = m < 10 ? 90 - m * 10 : 0;
        const bh = Math.max(0.12, (val / 100) * 2.7);
        const mx = xAtYr(st.fullYears) + (m + 0.5) * stepW;
        stage.box3D(mx, bh * 0.5, 0.65, Math.max(0.08, stepW - 0.04), bh, 1.15, val > 0 ? gold : red);
      }
      scrubX = -span * 0.5 + (st.day / 365) * span;
    } else {
      // Zoom into Final Year 12-Month 3D Staircase (Jan -> Dec)
      for (let m = 0; m < 12; m++) {
        const val = m < 10 ? 90 - m * 10 : 0;
        const bh = Math.max(0.14, (val / 100) * 2.7);
        const mx = -4.4 + m * 0.8;
        stage.box3D(mx, bh * 0.5, 0.65, 0.68, bh, 1.25, val > 0 ? gold : red);
      }
      scrubX = -4.4 + ((st.day - 1) / 364) * 8.8;
    }

    // Floating 3D Banknote Slab at the scrubber position with 10 step chips
    const noteY = Math.max(0.55, scrubY + 0.52);
    stage.box3D(scrubX, noteY, 0.65, 1.35, 0.68, 0.12, "#13314a");
    stage.cylinder3D(scrubX, noteY * 0.5, 0.65, 0.035, 0.035, noteY, curVal === 100 ? mint : curVal > 0 ? gold : red);
    for (let k = 0; k < 10; k++) {
      const alive = curVal > 90 - k * 10;
      stage.box3D(scrubX - 0.54 + k * 0.12, noteY - 0.12, 0.74, 0.09, 0.16, 0.04, alive ? mint : "#253e56");
    }

    const res = stage.flush();
    text(
      c,
      st.view === 0 ? `3D Staged Banknote (${st.fullYears} yrs full + 1 yr decay)` : "3D Final-Year Staircase (1st–10th -1%/day → ₹0 on 10 Oct)",
      w / 2,
      19,
      small ? 10.5 : 13,
      ink,
      w - 20,
    );
    const [hx, hy] = res.project(-2.2, 3.05, -1.55);
    text(c, "Circulating Household · ₹100", hx, Math.max(38, hy), small ? 9.5 : 11, mint);
    const [nx, ny] = res.project(scrubX, noteY + 0.56, 0.65);
    text(c, `VAULT NOTE: ₹${curVal}`, nx, Math.max(42, ny), small ? 10 : 11.5, curVal === 100 ? mint : curVal > 0 ? gold : red, 128, "center", "mono");

    if (st.view === 1) {
      for (let m = 0; m < 12; m += small ? 2 : 1) {
        const [mx, my] = res.project(-4.4 + m * 0.8, 0.08, 1.55);
        text(c, MONTHS_SHORT[m], mx, Math.min(h - 14, my), 9, m >= 9 ? red : dim);
      }
    } else {
      const span = 9.6;
      for (let yr = 0; yr <= totalYears; yr++) {
        const [yx, yy] = res.project(-span * 0.5 + (yr / totalYears) * span, 0.08, 1.55);
        text(c, yr === 0 ? "Issue" : `Yr ${yr}`, yx, Math.min(h - 14, yy), 9.5, yr === totalYears ? red : dim);
      }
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
  title: "Self-Assessed Land Valuation & Landless-Only Forced Buyouts",
  eyebrow: "2019 Land Blueprint · 7% Hold ~50% of Farm Area",
  intro:
    "Owners declare market value semi-annually. Under-declaring lowers tax but drops the 115% state acquisition floor and 200% landless-only buyout price below true value; hoarding extra properties multiplies annual tax 2×, 3×, 4× while primary-home owners are barred from forcing sales.",
  defaults: { typeIdx: 4, extraCount: 2, declPct: 75 },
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
        label: "Owner's self-assessed declaration (% of ₹20 Lakh true value)",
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
    const stateRisk = stateBuy < trueVal;
    const landlessRisk = landlessBuy < trueVal;
    const voluntarySurcharge = (mult - 1) * 10;
    return {
      headline: stateRisk
        ? `Under-declared (${st.declPct}%): 115% state buyout loses ${fmtInr(trueVal - stateBuy)}`
        : effRate >= 0.08
          ? `Speculative carry ${(effRate * 100).toFixed(1)}%/yr (${fmtInr(annualTax)}/yr) pushes parcel to market`
          : `Truth-zone declaration: ${fmtInr(annualTax)}/yr tax · ${fmtInr(landlessBuy)} landless buyout floor`,
      summary:
        landlessRisk
          ? "At 40–45% declaration, even the 200% post-3-year forced buyout falls below true market value, so a landless buyer can acquire the parcel at a discount. Existing home owners cannot force sales and pay +" +
            (voluntarySurcharge + 10) +
            "% surcharge on extra voluntary purchases."
          : `${lt.note}. Years 1–3 private buyout (125%) requires owner consent; after 3 years, only landless/homeless citizens can enforce a 200% buyout with 3 months' notice.`,
      metrics: [
        { k: "Effective Annual Rate", v: `${(effRate * 100).toFixed(1)}% (${mult}×)`, tone: effRate >= 0.06 ? "coral" : "cyan" },
        { k: "Annual Land Tax", v: fmtInr(annualTax), tone: "gold" },
        { k: "State Random Floor (115%)", v: fmtInr(stateBuy), tone: stateRisk ? "coral" : "mint" },
        { k: "Landless Buyout (200%)", v: fmtInr(landlessBuy), tone: landlessRisk ? "coral" : "mint" },
      ],
    };
  },
  render(c, w, h, _t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const trueVal = 20;
    const lt = LAND_TYPES[st.typeIdx];
    const mult = lt.allowMulti ? st.extraCount : 1;
    const effRate = lt.rate * mult;
    const declL = (trueVal * st.declPct) / 100;

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.2, 0] }));
    stage.floorGrid(10.8, 5.6, 0, "#78daff", 8);

    // Left 3D Land Parcel Plinth adapting to selected property type
    const px = -3.6;
    stage.box3D(px, 0.12, 0, 2.3, 0.24, 2.5, lt.id === "cult" ? "#266e50" : lt.id === "uncult" ? "#5a4d34" : "#223b54");
    if (lt.id === "cult") {
      for (let r = -2; r <= 2; r++) stage.box3D(px, 0.32, r * 0.44, 1.9, 0.16, 0.22, mint);
    } else if (lt.id === "uncult") {
      stage.box3D(px - 0.35, 0.34, -0.3, 0.55, 0.22, 0.55, "#877149");
      stage.box3D(px + 0.4, 0.3, 0.35, 0.45, 0.16, 0.45, "#74603e");
    } else if (lt.id === "primary") {
      stage.box3D(px, 0.72, 0, 1.25, 0.95, 1.15, "#8dc6e8");
      stage.cylinder3D(px, 1.48, 0, 0.06, 0.96, 0.58, gold);
    } else if (lt.id === "extra") {
      for (let k = 0; k < mult; k++) {
        stage.box3D(px - 0.5 + (k % 2) * 1.0, 0.65 + Math.floor(k / 2) * 0.85, (k % 2 ? 0.35 : -0.35), 0.78, 0.78, 0.72, gold);
      }
    } else {
      // Vacant urban plot with red speculative fence posts
      for (const [fx, fz] of [[-0.9, -1.0], [0.9, -1.0], [0.9, 1.0], [-0.9, 1.0]]) {
        stage.cylinder3D(px + fx, 0.55, fz, 0.05, 0.05, 0.7, red);
      }
      stage.line3D(
        [
          [px - 0.9, 0.8, -1.0],
          [px + 0.9, 0.8, -1.0],
          [px + 0.9, 0.8, 1.0],
          [px - 0.9, 0.8, 1.0],
          [px - 0.9, 0.8, -1.0],
        ],
        red,
        2,
      );
    }

    // Right 3D Harberger Scissors Ribbons across 40% .. 130% declaration
    const xAtPct = (p) => -1.3 + ((p - 40) / 90) * 5.8;
    const yAtL = (lakhs) => clamp01(lakhs / 36) * 2.95;

    // Translucent emerald ₹20L True Value Reference Plane
    stage.sheet3D(1.6, yAtL(20), 0, 5.9, 2.7, mint, { opacity: 0.16 });
    stage.line3D([[-1.35, yAtL(20), 1.35], [4.55, yAtL(20), 1.35]], mint, 1.8, [5, 4]);

    const landlessPts = [];
    const statePts = [];
    const tax10Pts = [];
    for (let p = 40; p <= 130; p += 10) {
      const v = (trueVal * p) / 100;
      const x = xAtPct(p);
      landlessPts.push([x, yAtL(v * 2.0), -0.9]);
      statePts.push([x, yAtL(v * 1.15), 0]);
      tax10Pts.push([x, yAtL(v * effRate * 10), 0.9]);
    }
    stage.tube3D(landlessPts, 0.06, blue);
    stage.tube3D(statePts, 0.06, red);
    stage.tube3D(tax10Pts, 0.065, gold);

    // Live Scrubber Spire at st.declPct
    const sx = xAtPct(st.declPct);
    const yLandless = yAtL(declL * 2.0);
    const yState = yAtL(declL * 1.15);
    const yTax = yAtL(declL * effRate * 10);
    stage.cylinder3D(sx, 1.45, 0, 0.03, 0.03, 2.9, "#d8f0ff", { opacity: 0.55 });
    stage.sphere3D(sx, yLandless, -0.9, 0.14, blue);
    stage.sphere3D(sx, yState, 0, 0.14, red);
    stage.sphere3D(sx, yTax, 0.9, 0.14, gold);

    const res = stage.flush();
    text(c, `3D Self-Assessment Scissors · ${lt.label} × ${mult}`, w / 2, 19, small ? 11 : 13.5, ink, w - 20);
    const [tx20, ty20] = res.project(-1.3, yAtL(20) + 0.2, 1.35);
    text(c, "True ₹20L", tx20, Math.max(38, ty20), 9.5, mint);
    const [lx, ly] = res.project(sx, yLandless + 0.28, -0.9);
    const [rx, ry] = res.project(sx, yState + 0.28, 0);
    const [gx, gy] = res.project(sx, yTax + 0.28, 0.9);
    text(c, `200% ₹${(declL * 2).toFixed(0)}L`, lx, Math.max(40, ly), 9.5, blue, 86, "center", "mono");
    text(c, `115% ₹${(declL * 1.15).toFixed(1)}L`, rx, Math.max(54, ry), 9.5, red, 90, "center", "mono");
    text(c, `10y Tax ₹${(declL * effRate * 10).toFixed(1)}L`, gx, Math.max(68, gy), 9.5, gold, 100, "center", "mono");
    const [plx, ply] = res.project(px, 0.1, 1.75);
    text(c, `Parcel (${(effRate * 100).toFixed(1)}%/yr)`, plx, Math.min(h - 14, ply), 9.5, ink);
    for (const p of [40, 70, 100, 130]) {
      const [ax, ay] = res.project(xAtPct(p), 0.05, 1.75);
      text(c, p + "%", ax, Math.min(h - 14, ay), 9, p === 100 ? mint : dim, 34, "center", "mono");
    }
  },
};

/* ==================== MODEL 4: RECONCEPTUALISED NYAY (2019) ==================== */

const NYAY_PRESETS = [
  { label: "Essay Case (₹7k true → ₹4k)", trueWage: 7000, declWage: 4000, trueWealth: 120000, declWealth: 75000, exempt: false, repeat: false },
  { label: "Honest Vulnerable (₹3.5k)", trueWage: 3500, declWage: 3500, trueWealth: 40000, declWealth: 40000, exempt: false, repeat: false },
  { label: "Repeat Cheater (Asset Call)", trueWage: 7000, declWage: 4000, trueWealth: 120000, declWealth: 75000, exempt: false, repeat: true },
  { label: "Pregnant / Differently-Abled", trueWage: 5000, declWage: 3500, trueWealth: 60000, declWealth: 50000, exempt: true, repeat: false },
];

const DEMO_NYAY = {
  id: "reconceptualised-nyay",
  shortLabel: "Self-Declared NYAY",
  year: "2019",
  pillar: "political-economy",
  title: "Reconceptualised NYAY: Self-Assessment & Exemplary Work-Offer Deterrence",
  eyebrow: "2019 Social Security Blueprint · ₹2 Lakh Wealth Ceiling",
  intro:
    "Instead of corruptible bureaucratic surveys, applicants self-declare income and wealth (capped at ₹2,00,000) with affirmative consent: statistical flags pick 1–2% exemplary audits where under-reporters face nearby public work at Declared Wage + ₹1, and repeat cheaters face asset buyout at declared wealth.",
  defaults: { presetIdx: 0, declWage: 4000 },
  controls(st) {
    return [
      {
        type: "pills",
        key: "presetIdx",
        label: "Worked cases from the 2019 blueprint",
        options: NYAY_PRESETS.map((p, i) => ({ value: i, label: p.label })),
        onChange: (next, cur) => {
          cur.declWage = NYAY_PRESETS[next].declWage;
        },
      },
      {
        type: "slider",
        key: "declWage",
        label: "Self-declared monthly income (NYAY top-up below ₹6,000)",
        min: 2000,
        max: 7500,
        step: 500,
        format: (v) => fmtInr(v) + "/mo",
      },
    ];
  },
  summarize(st) {
    const p = NYAY_PRESETS[st.presetIdx];
    const decl = st.declWage;
    const nyayGrant = Math.max(0, 6000 - decl);
    const underRep = Math.max(0, p.trueWage - decl);
    const workCallWage = decl + 1;
    const wageLossIfCalled = Math.max(0, p.trueWage - workCallWage);
    const wealthLoss = p.repeat ? Math.max(0, p.trueWealth - p.declWealth) : 0;

    if (p.exempt) {
      return {
        headline: "Humane safeguard active: no punitive work call or buyout",
        summary:
          "The essay explicitly protects pregnant women, mothers with infants, differently-abled persons, and severely disadvantaged groups from harsh deterrence actions.",
        metrics: [
          { k: "NYAY Support", v: fmtInr(nyayGrant) + "/mo", tone: "mint" },
          { k: "Penalty Exemption", v: "Protected", tone: "cyan" },
          { k: "Wealth Ceiling", v: "₹2,00,000", tone: "gold" },
          { k: "Bureaucratic Bribe", v: "₹0 (self-filed)", tone: "mint" },
        ],
      };
    }
    if (underRep === 0) {
      return {
        headline: `Honest declaration (${fmtInr(decl)}/mo): zero downside from exemplary audit`,
        summary:
          "Because declared income matches true earnings, a nearby public job at Declared + ₹1 is a raise, not a penalty. Genuine poor households receive support without chasing local inspectors.",
        metrics: [
          { k: "True / Declared Wage", v: fmtInr(p.trueWage), tone: "mint" },
          { k: "NYAY Top-Up", v: fmtInr(nyayGrant) + "/mo", tone: "cyan" },
          { k: "Audit Exposure", v: "₹0 loss", tone: "mint" },
          { k: "Wealth Ceiling", v: "₹2,00,000", tone: "gold" },
        ],
      };
    }
    return {
      headline: p.repeat
        ? `Repeat cheater: -${fmtInr(wealthLoss)} non-sentimental asset buyout at ${fmtInr(p.declWealth)}`
        : `Under-reporting by ${fmtInr(underRep)}: exemplary work call pays ${fmtInr(workCallWage)} (-${fmtInr(wageLossIfCalled)}/mo)`,
      summary:
        "From statistically flagged probable cheaters, a 1–2% random exemplary sample (after a home living-condition visit) is called to nearby public work at Declared + ₹1. Non-eligible earners actively reject mistaken inclusion.",
      metrics: [
        { k: "Tempted NYAY Gain", v: `+${fmtInr(nyayGrant)}/mo`, tone: "gold" },
        { k: "Work Call Offer", v: `${fmtInr(workCallWage)}/mo`, tone: "coral" },
        { k: "Monthly Loss If Called", v: `-${fmtInr(wageLossIfCalled)}/mo`, tone: "coral" },
        { k: "Repeat Asset Loss", v: p.repeat ? `-${fmtInr(wealthLoss)}` : `${fmtInr(p.trueWealth - p.declWealth)} at risk`, tone: "purple" },
      ],
    };
  },
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const p = NYAY_PRESETS[st.presetIdx];
    const decl = st.declWage;
    const nyayGrant = Math.max(0, 6000 - decl);
    const workOffer = decl + 1;
    const underRep = Math.max(0, p.trueWage - decl);

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 13.6, target: [0, 1.15, 0] }));
    stage.floorGrid(10.2, 5.4, 0, "#6ee8bc", 8);

    // ₹6,000 NYAY Floor reference rail
    const yFloor = (6000 / 12000) * 3.1;
    stage.tube3D([[-4.4, yFloor, -1.2], [4.4, yFloor, -1.2]], 0.04, blue);

    const cols = [
      { x: -2.8, title: "Honest Filing", val: Math.max(p.trueWage, 6000), col: mint },
      { x: 0, title: "Unflagged Cheat", val: p.trueWage + nyayGrant, col: underRep > 0 ? gold : dim },
      {
        x: 2.8,
        title: p.exempt ? "Humane Shield" : "1–2% Work Call",
        val: p.exempt ? p.trueWage + nyayGrant : workOffer,
        col: p.exempt ? blue : underRep > 0 ? red : mint,
      },
    ];
    cols.forEach((cl) => {
      const ch = Math.max(0.24, (cl.val / 12000) * 3.1);
      stage.box3D(cl.x, ch * 0.5, 0.35, 1.35, ch, 1.15, cl.col);
    });

    // Audit deterrence pulse arc from Unflagged -> Exemplary Call
    if (underRep > 0 && !p.exempt) {
      const arcPts = [
        [0, 2.75, 0.35],
        [1.4, 3.35, 0.35],
        [2.8, (workOffer / 12000) * 3.1 + 0.35, 0.35],
      ];
      stage.tube3D(arcPts, 0.045, red);
      pulseOrb3D(stage, [0, 2.95, 0.35], [2.8, (workOffer / 12000) * 3.1 + 0.45, 0.35], t * 0.45, 0.13, red);
    }

    // Back Collateral Vault Slab (₹2,00,000 wealth cap & repeat-cheater buyout)
    const capW = 6.2;
    const trueW = (p.trueWealth / 200000) * capW;
    const declW = (p.declWealth / 200000) * capW;
    stage.box3D(0, 0.18, -1.65, capW, 0.32, 0.72, "#19354d");
    stage.box3D(-capW * 0.5 + declW * 0.5, 0.48, -1.65, Math.max(0.2, declW), 0.32, 0.56, mint);
    if (trueW > declW) {
      const gapW = trueW - declW;
      stage.box3D(-capW * 0.5 + declW + gapW * 0.5, 0.48 + (p.repeat ? 0.25 : 0), -1.65, gapW, 0.32, 0.56, p.repeat ? red : gold);
    }

    const res = stage.flush();
    text(c, `3D NYAY Payoff Monument · True Wage ${fmtInr(p.trueWage)}/mo`, w / 2, 19, small ? 11 : 13.5, ink, w - 20);
    cols.forEach((cl) => {
      const ch = Math.max(0.24, (cl.val / 12000) * 3.1);
      const [tx, ty] = res.project(cl.x, ch + 0.34, 0.35);
      const [bx, by] = res.project(cl.x, 0.06, 1.45);
      text(c, fmtInr(cl.val), tx, Math.max(38, ty), small ? 10 : 11.5, cl.col, 96, "center", "mono");
      text(c, cl.title, bx, Math.min(h - 24, by), small ? 9 : 10.5, ink, 110);
    });
    const [vx, vy] = res.project(0, 1.05, -1.65);
    text(
      c,
      p.repeat ? `Repeat Buyout: -${fmtInr(p.trueWealth - p.declWealth)}` : "₹2L Collateral Cap",
      vx,
      Math.max(42, vy),
      small ? 9 : 10.5,
      p.repeat ? red : gold,
    );
    text(
      c,
      `₹6,000 NYAY Floor · ${p.exempt ? "Humane Exemption Active" : "Declared + ₹1 = " + fmtInr(workOffer) + "/mo"}`,
      w / 2,
      h - 11,
      small ? 9 : 10.5,
      dim,
      w - 20,
    );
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
  title: "Marginalized Growers: Solar Canals, FPO Processing & Play-Farming",
  eyebrow: "2022 SELCO Study · 5–15% Yield Threat · 2.5M/4M Fisherfolk in Poverty",
  intro:
    "Erratic heat shifts pollinators to higher altitudes and threatens 5–15% staple yields while grid outages rot unstored harvests. Combine decentralized solar canals, FPO micro-mills, 1-acre-per-10–20k Play-Farms, twice-daily cooked eRTF, and a 40%→10% workforce transition with elder pensions.",
  defaults: { shockIdx: 1, stageIdx: 3 },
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
    paintBackdrop(c, w, h);
    const small = w < 460;
    const sh = CLIMATE_SHOCKS[st.shockIdx];
    const sg = CLIMATE_STAGES[st.stageIdx];
    const postRot = Math.round(sh.rotBase * (1 - sg.rotCut));

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.2, target: [0, 0.9, 0.1] }));
    stage.terrain3D(
      "cdemo-climate-watershed",
      10.6,
      5.8,
      18,
      10,
      (x, z) => {
        const canal = Math.exp(-Math.pow((z + 0.15) / 0.72, 2)) * -0.35;
        const hill = Math.exp(-Math.pow((x + 3.4) / 2.8, 2) - Math.pow((z + 2.2) / 1.9, 2)) * 1.15;
        return 0.28 + hill + canal;
      },
      (_x, y, z) => (Math.abs(z + 0.15) < 0.45 && y < 0.18 ? "#2f93c9" : y > 0.75 ? "#356652" : "#274e47"),
    );

    // Stage 0..3 Watershed Cooperative Infrastructure along X
    // 1. Field / Play-Farm terraces (x = -3.4)
    for (let r = 0; r < 3; r++) {
      stage.box3D(-3.5, 0.42 + r * 0.12, -1.25 + r * 0.45, 1.55, 0.16, 0.34, st.stageIdx >= 3 ? mint : "#8f7d44");
    }
    // 2. Solar Canal Canopy + Solar Cold-Storage Cube (x = -1.0)
    if (st.stageIdx >= 1) {
      for (let p = 0; p < 3; p++) {
        stage.box3D(-2.2 + p * 0.85, 0.65, -0.15, 0.72, 0.06, 1.15, "#59bfff", { rotX: 0.18 });
      }
      stage.box3D(-0.8, 0.78, 1.05, 1.25, 1.05, 1.05, blue);
      stage.box3D(-0.8, 1.36, 1.05, 1.32, 0.1, 1.12, gold);
    } else {
      stage.box3D(-0.8, 0.45, 1.05, 1.1, 0.45, 0.9, red);
    }

    // 3. FPO Micro-Mill & Processing Silo (x = +1.5)
    if (st.stageIdx >= 2) {
      stage.cylinder3D(1.25, 0.95, -0.8, 0.38, 0.42, 1.4, mint);
      stage.box3D(1.9, 0.7, -0.75, 0.85, 0.9, 0.95, "#2b8a78");
      stage.tube3D([[-0.2, 0.8, 1.05], [1.4, 0.75, -0.4]], 0.055, mint);
      pulseOrb3D(stage, [-0.2, 0.8, 1.05], [1.4, 0.75, -0.4], t * 0.42, 0.12, gold);
    } else {
      stage.box3D(1.55, 0.45, -0.8, 1.1, 0.48, 0.85, "#6b3b3d");
    }

    // 4. Co-op Kitchen + Flood-Proof Cable to Community eRTF (x = +3.7)
    stage.box3D(3.75, st.stageIdx >= 3 ? 0.88 : 0.46, 0.45, 1.2, st.stageIdx >= 3 ? 1.25 : 0.5, 1.1, st.stageIdx >= 3 ? gold : red);
    if (st.stageIdx >= 2) {
      stage.tube3D([[1.9, 1.25, -0.6], [3.75, 1.55, 0.45]], 0.045, gold);
      pulseOrb3D(stage, [1.9, 1.25, -0.6], [3.75, 1.55, 0.45], t * 0.42 + 0.45, 0.12, mint);
    }

    // Front metric plinth bars (Spoilage, Grower Share, Workforce)
    const bars = [
      { x: -2.9, lbl: `Rot ${postRot}%`, val: postRot / 100, col: postRot > 20 ? red : mint },
      { x: 0.1, lbl: `Grower ${sg.growerShare}%`, val: sg.growerShare / 100, col: mint },
      { x: 3.1, lbl: `Ag-Only ${sg.workAgPct}%`, val: sg.workAgPct / 40, col: blue },
    ];
    bars.forEach((b) => {
      const bw = 2.2;
      stage.box3D(b.x, 0.12, 2.55, bw, 0.2, 0.34, "#13293f");
      const fw = Math.max(0.14, bw * clamp01(b.val));
      stage.box3D(b.x - bw * 0.5 + fw * 0.5, 0.24, 2.55, fw, 0.24, 0.38, b.col);
    });

    const res = stage.flush();
    text(c, `3D Watershed Resilience · ${sh.label}`, w / 2, 19, small ? 10.5 : 13, ink, w - 20);
    const callouts = [
      [-3.5, 1.15, -1.0, st.stageIdx >= 3 ? "1-ac Play-Farm" : "Monocrop", st.stageIdx >= 3 ? mint : gold],
      [-0.8, 1.75, 1.05, st.stageIdx >= 1 ? "Solar Cold Store" : "Open Shed", st.stageIdx >= 1 ? blue : red],
      [1.55, 1.85, -0.75, st.stageIdx >= 2 ? "FPO Micro-Mill" : "Distress Sale", st.stageIdx >= 2 ? mint : red],
      [3.75, 1.85, 0.45, st.stageIdx >= 3 ? "2× Cooked eRTF" : "Volatile Market", st.stageIdx >= 3 ? gold : red],
    ];
    callouts.forEach(([x, y, z, lbl, col]) => {
      const [sx, sy] = res.project(x, y, z);
      text(c, lbl, sx, Math.max(38, sy), small ? 8.8 : 10, col);
    });
    bars.forEach((b) => {
      const [bx, by] = res.project(b.x, 0.15, 3.08);
      text(c, b.lbl, bx, Math.min(h - 11, by), small ? 8.8 : 10, b.col, 110, "center", "mono");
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
  title: "Token Handouts vs. Interlocking Women-Led Infrastructure",
  eyebrow: "2021 Structural Feminism Proposal · Pinjra Tod to Rural Transit",
  intro:
    "Accommodating individual women inside male hierarchies leaves root cages intact, and handing out a scooty or phone under 12-hour curfews yields deadweight loss. Interlock curfew-free post-10+2 housing, women-coded rural transit, 150-day SHG/MGNREGA work, open Panchayat voting, and peer solar grids.",
  defaults: { stageIdx: 3 },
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
    paintBackdrop(c, w, h);
    const small = w < 460;
    const s = FEMINIST_STAGES[st.stageIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.0, 0] }));
    stage.floorGrid(10.6, 6.0, 0, "#6ee8bc", 8);

    // 24-Hour Spatial Plaza centered at (-1.3, 0, 0)
    const cx = -1.35;
    const rad = 2.45;
    stage.cylinder3D(cx, 0.08, 0, rad + 0.35, rad + 0.4, 0.16, "#163047");
    // Center Young Women Hub
    stage.cylinder3D(cx, 0.55, 0, 0.48, 0.54, 0.9, gold);
    stage.sphere3D(cx, 1.2, 0, 0.24, ink);

    if (s.curfewHrs > 0) {
      // Translucent coral 12-hour curfew cage locking down half the ring
      stage.cylinder3D(cx, 0.95, 0, rad + 0.18, rad + 0.18, 1.75, red, {
        opacity: 0.34,
        thetaStart: 0,
        thetaLength: Math.PI,
      });
      for (let b = 0; b <= 6; b++) {
        const ang = (b / 6) * Math.PI;
        stage.cylinder3D(cx + Math.sin(ang) * rad, 0.95, Math.cos(ang) * rad, 0.04, 0.04, 1.8, red);
      }
    }

    const hubs = [
      { lbl: "Curfew-Free Room", active: st.stageIdx >= 1, ang: -2.25, col: mint },
      { lbl: "Women Transit", active: st.stageIdx >= 2, ang: -0.95, col: blue },
      { lbl: "150d SHG Work", active: st.stageIdx >= 3, ang: 0.3, col: gold },
      { lbl: "Open Panchayat", active: st.stageIdx >= 3, ang: 1.55, col: purple },
      { lbl: "Solshare + AgFi", active: st.stageIdx >= 3, ang: 2.8, col: mint },
    ];
    hubs.forEach((hb, i) => {
      const hx = cx + Math.cos(hb.ang) * rad;
      const hz = Math.sin(hb.ang) * rad;
      const bh = hb.active ? 1.15 : 0.34;
      stage.box3D(hx, bh * 0.5 + 0.12, hz, 0.78, bh, 0.78, hb.active ? hb.col : "#3a5068");
      if (hb.active) {
        stage.tube3D([[cx, 0.55, 0], [hx, 0.55, hz]], 0.045, hb.col);
        pulseOrb3D(stage, [cx, 0.62, 0], [hx, 0.62, hz], t * 0.4 + i * 0.2, 0.11, gold);
      }
    });

    // Right-hand 3D Telemetry Towers: Utility, Mobility, Agency
    const meters = [
      { lbl: "Utility", val: s.utility, z: -1.3, col: s.utility > 50 ? mint : red },
      { lbl: "Mobility", val: s.mobility, z: 0, col: blue },
      { lbl: "Agency", val: s.agency, z: 1.3, col: gold },
    ];
    meters.forEach((m) => {
      const mh = Math.max(0.22, (m.val / 100) * 2.8);
      stage.box3D(3.55, mh * 0.5, m.z, 0.92, mh, 0.84, m.col);
    });

    const res = stage.flush();
    text(
      c,
      s.curfewHrs > 0 ? "3D 12-Hour Curfew Cage → Deadweight Loss" : "3D 24-Hour Curfew-Free Cooperative Web",
      w / 2,
      19,
      small ? 11 : 13.5,
      s.curfewHrs > 0 ? red : mint,
      w - 20,
    );
    hubs.forEach((hb) => {
      const hx = cx + Math.cos(hb.ang) * rad;
      const hz = Math.sin(hb.ang) * rad;
      const [sx, sy] = res.project(hx, hb.active ? 1.55 : 0.75, hz);
      text(c, hb.lbl, sx, Math.max(38, sy), small ? 8.5 : 9.8, hb.active ? ink : dim, 92);
    });
    meters.forEach((m) => {
      const mh = Math.max(0.22, (m.val / 100) * 2.8);
      const [mx, my] = res.project(3.55, mh + 0.3, m.z);
      text(c, `${m.lbl} ${m.val}%`, mx, Math.max(40, my), small ? 8.8 : 10, m.col, 92, "center", "mono");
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
  title: "Tool-Making vs. Falsifiable Science: Hind Leg & Exploratory Front Leg",
  eyebrow: "2021 Scientific Temper Essay · Feynman Falsifiability Standard",
  intro:
    "A closed Gurukul cult locks both hind leg and front leg inside a sacred fence, swallowing contradictions and endorsing unverified claims. Science keeps the hind leg on reproducible proof, probes forward with the front leg, and lifts the hind leg whenever experiment refutes the old foundation.",
  defaults: { mode: 1, caseIdx: 0 },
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
    paintBackdrop(c, w, h);
    const small = w < 460;
    const open = st.mode === 1;
    const sc = SCIENCE_CASES[st.caseIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 13.8, target: [0, 1.1, 0] }));
    stage.floorGrid(10.8, 4.8, -0.35, "#78daff", 8);

    // 4 Raised 3D Epistemic Stepping Stones over the Chasm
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
      // Towering Translucent Red Gurukul Dogma Fence enclosing Stones 0..1
      stage.box3D(-2.4, 1.25, -1.1, 4.9, 2.3, 0.12, red, { opacity: 0.42 });
      stage.box3D(-2.4, 1.25, 1.1, 4.9, 2.3, 0.12, red, { opacity: 0.25 });
      stage.box3D(0.05, 1.25, 0, 0.14, 2.3, 2.2, red, { opacity: 0.65 });

      // Articulated 3D Explorer Trapped Inside Fence
      const hindX = -3.3;
      const frontX = -1.2 + Math.sin(t * 2.5) * 0.35;
      const hipX = -2.25;
      const hipY = 1.65;
      stage.tube3D([[hipX, hipY, 0], [hindX, 0.52, 0.18]], 0.09, red);
      stage.tube3D([[hipX, hipY, 0], [frontX, 0.62, -0.18]], 0.09, gold);
      stage.cylinder3D(hipX, hipY + 0.5, 0, 0.18, 0.22, 0.9, ink);
      stage.sphere3D(hipX, hipY + 1.15, 0, 0.24, ink);

      // Golden Observed Anomaly orb bouncing off the Red Fence Wall
      const ax = lerp(2.6, 0.45, 0.5 + 0.5 * Math.sin(t * 2.2));
      stage.sphere3D(ax, 1.55, 0, 0.26, gold);
    } else {
      // Open Science: Hind leg lifts & updates from Proven Base -> Experiment as Front leg reaches New Frontier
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

      // Overhead Falsifiability Update Arc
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
  title: "From Technical Silos to Cross-Class Liberal Arts & South–South Exchange",
  eyebrow: "2019 Education Blueprint · Article 51A(h) Scientific Temper",
  intro:
    "Purely technical institutes built engineering capability while starving empathy, dissent, and cross-class solidarity — and fee-walled private liberal arts serve only the wealthy. Lift universities into need-blind free-speech spaces with IIT Humanities schools, Civic Hackathons, and Global South exchanges.",
  defaults: { stageIdx: 3 },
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
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const e = EDU_STAGES[st.stageIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.2, target: [0, 0.9, 0.1] }));
    stage.floorGrid(10.8, 6.2, 0, "#78daff", 8);

    const nodes = [
      { x: -3.6, z: -1.3, h: 1.55, lbl: "IIT / STEM", col: blue },
      { x: -3.6, z: 1.25, h: st.stageIdx >= 1 ? 1.5 : 0.7, lbl: st.stageIdx >= 1 ? "Need-Blind Arts" : "Fee-Walled Arts", col: st.stageIdx >= 1 ? purple : red },
      { x: 0, z: 0, h: st.stageIdx >= 2 ? 1.7 : 0.85, lbl: st.stageIdx >= 2 ? "Free-Speech Quad" : "Curfew Silo", col: st.stageIdx >= 2 ? mint : gold },
      { x: 3.6, z: -1.3, h: st.stageIdx >= 2 ? 1.3 : 0.45, lbl: "Local Villages", col: mint },
      { x: 3.6, z: 1.25, h: st.stageIdx >= 3 ? 1.45 : 0.45, lbl: "Global South", col: gold },
    ];

    // If Stage 0, put a red fee-wall isolating Liberal Arts
    if (st.stageIdx === 0) {
      stage.box3D(-2.2, 0.75, 1.25, 0.14, 1.4, 1.8, red, { opacity: 0.75 });
    }

    const links = [
      [0, 2, true, blue],
      [1, 2, st.stageIdx >= 1, purple],
      [0, 1, st.stageIdx >= 1, mint],
      [2, 3, st.stageIdx >= 2, mint],
      [2, 4, st.stageIdx >= 3, gold],
    ];
    links.forEach(([a, b, on, col], i) => {
      if (on) {
        const p0 = [nodes[a].x, 0.55, nodes[a].z];
        const p1 = [nodes[b].x, 0.55, nodes[b].z];
        stage.tube3D([p0, p1], 0.055, col);
        pulseOrb3D(stage, p0, p1, t * 0.36 + i * 0.18, 0.13, ink);
      }
    });

    nodes.forEach((n, idx) => {
      if (idx === 2) {
        stage.cylinder3D(n.x, n.h * 0.5, n.z, 0.95, 1.1, n.h, n.col);
        if (st.stageIdx >= 2) stage.sphere3D(n.x, n.h + 0.3, n.z, 0.24, gold);
      } else {
        stage.box3D(n.x, n.h * 0.5, n.z, 1.35, n.h, 1.15, n.col);
      }
    });

    // Front metric bars
    const stats = [
      { x: -3.0, lbl: `Equity ${e.mix}%`, val: e.mix / 100, col: mint },
      { x: 0, lbl: `Inquiry ${e.inquiry}%`, val: e.inquiry / 100, col: blue },
      { x: 3.0, lbl: `Frugal ${e.frugal}%`, val: e.frugal / 100, col: gold },
    ];
    stats.forEach((s) => {
      stage.box3D(s.x, 0.1, 2.55, 2.2, 0.18, 0.34, "#13293f");
      const fw = Math.max(0.14, 2.2 * s.val);
      stage.box3D(s.x - 1.1 + fw * 0.5, 0.2, 2.55, fw, 0.22, 0.38, s.col);
    });

    const res = stage.flush();
    text(c, "3D Open University Quad · Technical + Liberal Arts + Global South", w / 2, 19, small ? 10.5 : 13, ink, w - 20);
    nodes.forEach((n) => {
      const [sx, sy] = res.project(n.x, n.h + 0.45, n.z);
      text(c, n.lbl, sx, Math.max(38, sy), small ? 8.8 : 10, n.col);
    });
    stats.forEach((s) => {
      const [bx, by] = res.project(s.x, 0.12, 3.05);
      text(c, s.lbl, bx, Math.min(h - 11, by), small ? 8.8 : 10, s.col, 110, "center", "mono");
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
  title: "4-Tier Digital Openness Architecture & Independent DTA",
  eyebrow: "2019 Digital Sovereignty Blueprint · >1M User Threshold & CAG-Grade DTA",
  intro:
    "Unlike spoken conversation in air, digital bits pass through opaque tracking servers that can manipulate voters. Any platform reaching >1 million citizens — and every political party or leader website — falls under four statutory tiers audited by an independent, open-source-elected Digital Transparency Agency (DTA, 3-year lifetime term cap).",
  defaults: { tierIdx: 3, openShare: 55 },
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
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const tier = PLATFORM_TIERS[st.tierIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.1, 0] }));
    stage.floorGrid(10.6, 5.6, 0, "#78daff", 8);

    // Citizen Sender (left) & Recipient (right) pavilions
    stage.box3D(-3.9, 0.75, 0, 1.15, 1.5, 1.15, mint);
    stage.box3D(3.9, 0.75, 0, 1.15, 1.5, 1.15, mint);

    if (tier.id === "air") {
      // Acoustic voice waves dissipating in < 1 second — zero server tower!
      for (let k = 0; k < 4; k++) {
        const u = (t * 0.55 + k / 4) % 1;
        const r = 0.4 + u * 2.1;
        stage.cylinder3D(-3.2 + u * 6.4, 0.9, 0, r * 0.45, r * 0.45, 0.08, mint, { opacity: 0.7 * (1 - u) });
      }
      stage.tube3D([[-3.2, 0.9, 0], [3.2, 0.9, 0]], 0.035, mint, { opacity: 0.55 });
    } else {
      const blocked = tier.id === "t4";
      const hTower = tier.id === "t1" ? 1.55 : tier.id === "t2" ? 1.85 : tier.id === "t3" ? 2.2 : 2.55;
      // Central Platform Server Monolith
      stage.box3D(0, hTower * 0.5, 0, 1.75, hTower, 1.45, tier.col, { opacity: tier.id === "t1" ? 0.55 : 0.95 });
      stage.tube3D([[-3.25, 0.85, 0], [-0.9, 0.85, 0]], 0.055, blocked ? red : blue);
      if (!blocked) {
        stage.tube3D([[0.9, 0.85, 0], [3.25, 0.85, 0]], 0.055, tier.col);
        pulseOrb3D(stage, [-3.25, 0.85, 0], [-0.9, 0.85, 0], t * 0.45, 0.13, ink);
        pulseOrb3D(stage, [0.9, 0.85, 0], [3.25, 0.85, 0], t * 0.45 + 0.5, 0.13, tier.col);
      } else {
        // Coral prohibition barrier wall
        stage.box3D(1.85, 1.0, 0, 0.18, 2.0, 1.9, red);
      }

      // Elevated CAG-Grade DTA Inspection Bridge straddling the server core
      stage.box3D(-1.35, 1.45, -1.25, 0.24, 2.9, 0.24, gold);
      stage.box3D(1.35, 1.45, -1.25, 0.24, 2.9, 0.24, gold);
      stage.box3D(0, 2.95, -0.65, 3.1, 0.34, 1.45, "#1a3c58");
      stage.box3D(0, 3.16, -0.65, 3.16, 0.1, 1.5, gold);
      if (tier.id !== "t1") {
        stage.tube3D([[0, 2.75, -0.2], [0, hTower, 0]], 0.05, gold);
      }
    }

    // Front Ecosystem Tax-Weight Split Bar
    const openW = 8.4 * (st.openShare / 100);
    const closedW = 8.4 - openW;
    stage.box3D(-4.2 + openW * 0.5, 0.16, 2.35, Math.max(0.2, openW), 0.28, 0.42, mint);
    stage.box3D(-4.2 + openW + closedW * 0.5, 0.16, 2.35, Math.max(0.2, closedW), 0.28, 0.42, gold);

    const res = stage.flush();
    text(c, `3D Digital Openness & DTA Bridge · ${tier.label}`, w / 2, 19, small ? 10.5 : 13, tier.col, w - 20);
    const [sx, sy] = res.project(-3.9, 1.8, 0);
    const [rx, ry] = res.project(3.9, 1.8, 0);
    text(c, "Citizen", sx, Math.max(38, sy), 9.5, mint);
    text(c, "Citizen", rx, Math.max(38, ry), 9.5, mint);
    if (tier.id === "air") {
      const [ax, ay] = res.project(0, 1.8, 0);
      text(c, "Voice in Air · <1s decay", ax, Math.max(42, ay), 10.5, mint);
    } else {
      const [dx, dy] = res.project(0, 3.5, -0.65);
      text(c, `DTA Bridge · ${tier.dta}`, dx, Math.max(38, dy), small ? 9 : 10.5, gold);
    }
    text(
      c,
      `Open Source ${st.openShare}% (Tax-Exempt)  ·  Closed ${100 - st.openShare}% (Funds 100% of DTA)`,
      w / 2,
      h - 11,
      small ? 8.8 : 10,
      dim,
      w - 18,
    );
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
  title: "'Share' vs. 'Part Ways With': Open-Source UIDAI, VID & Bug Bounties",
  eyebrow: "2019 Identity Audit · 1.3 Billion Biometric Custody",
  intro:
    "Constitutional bodily autonomy means a citizen may at most share — never part ways with — their biometrics. Guarantee uninterrupted negligible-cost internet as a right, open-source UIDAI's code, enforce Virtual ID (VID) via encrypted official clients, and replace researcher harassment with Good-Samaritan bug bounties.",
  defaults: { mode: 1, stressIdx: 0 },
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
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const safe = st.mode === 1;
    const sc = AADHAAR_STRESS[st.stressIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.0, 0] }));
    stage.floorGrid(10.8, 5.2, 0, "#78daff", 8);

    const xs = [-3.9, -1.3, 1.3, 3.9];
    // 1. Citizen Body + Biometric Shield (VID dome in safe mode)
    stage.cylinder3D(xs[0], 0.65, 0, 0.42, 0.5, 1.3, safe ? mint : gold);
    stage.sphere3D(xs[0], 1.55, 0, 0.34, safe ? mint : red, { opacity: safe ? 0.55 : 0.9 });

    // 2. Client App Terminal
    const spoofFail = !safe && st.stressIdx === 1;
    stage.box3D(xs[1], 0.72, 0, 1.15, 1.44, 1.0, safe ? blue : spoofFail ? red : gold);

    // 3. Right-to-Internet Bridge
    const netFail = !safe && st.stressIdx === 0;
    if (netFail) {
      stage.box3D(xs[2] - 0.55, 0.4, 0, 0.45, 0.8, 1.0, red);
      stage.box3D(xs[2] + 0.55, 0.4, 0, 0.45, 0.8, 1.0, red);
    } else {
      stage.box3D(xs[2], 0.65, 0, 1.35, 1.3, 1.0, safe ? blue : gold);
    }

    // 4. Open-Source Core vs 1.3B Black-Box Vault + Orbiting Bug-Bounty Nodes
    stage.box3D(xs[3], 1.1, 0, 1.45, 2.2, 1.35, safe ? mint : red, { opacity: safe ? 0.55 : 0.96 });
    if (safe) {
      for (let b = 0; b < 3; b++) {
        const ang = t * 1.1 + (b * TAU) / 3;
        stage.sphere3D(xs[3] + Math.cos(ang) * 1.1, 1.25 + Math.sin(ang * 2) * 0.25, Math.sin(ang) * 1.1, 0.16, gold);
      }
    }

    // Links between the 4 stations
    for (let i = 0; i < 3; i++) {
      const cut = !safe && ((st.stressIdx === 0 && i === 1) || (st.stressIdx === 1 && i === 0));
      if (!cut) {
        stage.tube3D([[xs[i] + 0.6, 0.85, 0], [xs[i + 1] - 0.6, 0.85, 0]], 0.055, safe ? mint : gold);
        pulseOrb3D(stage, [xs[i] + 0.6, 0.85, 0], [xs[i + 1] - 0.6, 0.85, 0], t * 0.42 - i * 0.2, 0.13, ink);
      } else {
        stage.box3D((xs[i] + xs[i + 1]) * 0.5, 0.95, 0, 0.16, 1.5, 1.1, red);
      }
    }

    const res = stage.flush();
    text(
      c,
      safe ? "3D Bodily Autonomy · Shared VID & Bug-Bounty Core" : "3D Black-Box UIDAI · Honeypot & Shutdown Exclusion",
      w / 2,
      19,
      small ? 10.5 : 13,
      safe ? mint : red,
      w - 20,
    );
    const lbls = [
      [xs[0], 2.15, safe ? "Shared VID" : "Raw UID", safe ? mint : gold],
      [xs[1], 1.75, safe ? "Official Client" : "3rd-Party App", safe ? blue : red],
      [xs[2], 1.65, safe ? "Habeas Net" : "Shutdown Risk", safe ? blue : red],
      [xs[3], 2.5, safe ? "Open Core + Bounty" : "1.3B Black Box", safe ? mint : red],
    ];
    lbls.forEach(([x, y, lbl, col]) => {
      const [sx, sy] = res.project(x, y, 0);
      text(c, lbl, sx, Math.max(38, sy), small ? 8.8 : 10, col);
    });
    text(c, safe ? sc.goodOut : sc.badOut, w / 2, h - 12, small ? 8.8 : 10.5, safe ? mint : red, w - 20);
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
  title: "Symmetric Connectivity, Recording-Interlocked Policing & Community Grids",
  eyebrow: "2020 Governance Manifesto · Structurally Self-Limiting State",
  intro:
    "Design a social contract where the state is physically and structurally unable to invade recognized rights: police and military share the same public internet as citizens, open-source non-lethal policing gear cannot fire unless recording, and communities own ad-hoc power grids and listening circles.",
  defaults: { mode: 1, testIdx: 0 },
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
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const sym = st.mode === 1;
    const tt = WITBD_TESTS[st.testIdx];

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.0, 0] }));
    stage.floorGrid(10.6, 5.4, 0, "#6ee8bc", 8);

    // Left: Citizen Neighbourhood Cluster + Community Solar Roofs
    stage.box3D(-3.55, 0.72, -0.45, 1.15, 1.44, 1.0, sym ? mint : "#55343c");
    stage.box3D(-3.55, 0.55, 0.85, 1.0, 1.1, 0.9, sym ? "#45b89a" : "#442c34");
    if (sym) {
      stage.box3D(-3.55, 1.5, -0.45, 1.2, 0.08, 1.06, gold);
      stage.box3D(-3.55, 1.16, 0.85, 1.04, 0.08, 0.94, gold);
    }

    // Right: State / Police Post
    stage.box3D(3.55, 0.92, 0, 1.45, 1.84, 1.55, sym ? blue : gold);

    // Center: Elevated 3D Structural Interlock Bus
    stage.box3D(0, 1.05, 0, 1.85, 2.1, 1.35, sym ? "#1b4459" : "#3a252e");
    stage.box3D(0, 2.18, 0, 1.95, 0.14, 1.42, sym ? gold : red);
    if (st.testIdx === 2 && sym) {
      // Active A/V Recording Optical Dome interlock
      stage.sphere3D(0, 2.52, 0, 0.28, mint);
    }

    if (sym) {
      // Single symmetric bidirectional bus linking Citizens <-> Interlock <-> State
      stage.tube3D([[-2.9, 1.15, -0.25], [2.8, 1.15, -0.25]], 0.065, mint);
      stage.tube3D([[2.8, 0.7, 0.35], [-2.9, 0.7, 0.35]], 0.055, gold);
      pulseOrb3D(stage, [-2.9, 1.15, -0.25], [2.8, 1.15, -0.25], t * 0.38, 0.14, mint);
      pulseOrb3D(stage, [2.8, 0.7, 0.35], [-2.9, 0.7, 0.35], t * 0.38, 0.14, gold);
    } else {
      // Severed Citizen Line + Unchecked Private State Bypass
      stage.box3D(-1.9, 0.95, 0, 0.18, 1.7, 1.4, red);
      stage.tube3D([[0.95, 1.0, 0], [2.8, 1.0, 0]], 0.075, gold);
      pulseOrb3D(stage, [0.95, 1.0, 0], [2.8, 1.0, 0], t * 0.55, 0.14, red);
    }

    const res = stage.flush();
    text(
      c,
      sym ? "3D Symmetric Contract · Shared Public Bus & Hardware Interlock" : "3D Asymmetric State · Citizens Cut Off While Coercion Runs",
      w / 2,
      19,
      small ? 10.5 : 13,
      sym ? mint : red,
      w - 20,
    );
    const lockLabel =
      st.testIdx === 0 ? (sym ? "1 Shared Public Net" : "2 Split Nets") : st.testIdx === 1 ? (sym ? "Local Solar Grid" : "Central Kill-Switch") : sym ? "A/V Rec Interlock" : "Unrecorded Force";
    const [lx, ly] = res.project(-3.55, 1.9, 0);
    const [mx, my] = res.project(0, 2.75, 0);
    const [rx, ry] = res.project(3.55, 2.15, 0);
    text(c, "Citizens", lx, Math.max(38, ly), 10, sym ? mint : red);
    text(c, lockLabel, mx, Math.max(38, my), 10, sym ? gold : red);
    text(c, "State / Police", rx, Math.max(38, ry), 10, sym ? blue : gold);
    text(c, sym ? tt.sym : tt.asym, w / 2, h - 12, small ? 8.8 : 10.2, sym ? ink : red, w - 20);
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
  title: "Deliverable Capacity Floor: Converting Idle Surplus Into Enforceable Rights",
  eyebrow: "2022 Foundational Treatise · Seed of Expanded Human Rights",
  intro:
    "Rights expand when collective state and technological capacity expands. Explore how four concrete conversions — a 7-hour workday with 4h apprenticeships, 300M shared vehicles, live-location cooked PDS, and offline LAN + audio-library squares — turn wasted capacity into universal guarantees.",
  defaults: { domIdx: 0, mobilization: 75 },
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
  render(c, w, h, t, st, _archive, orbit) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const d = EXPANDED_DOMAINS[st.domIdx];
    const frac = st.mobilization / 100;

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.0, target: [0, 1.05, 0] }));
    stage.floorGrid(10.6, 5.6, 0, "#6ee8bc", 8);

    // Left: Idle / Wasted Reservoir Columns
    for (let k = 0; k < 3; k++) {
      const rh = 1.9 - frac * 0.65 + k * 0.25;
      stage.box3D(-3.6, rh * 0.5, -0.85 + k * 0.85, 1.1, rh, 0.65, gold);
    }

    // Center: Rotating 3D Public Infrastructure Capacity Turbine
    stage.cylinder3D(0, 1.05, 0, 1.0, 1.1, 2.0, "#173c57");
    for (let b = 0; b < 4; b++) {
      const ang = t * (0.7 + frac * 1.4) + (b * Math.PI) / 2;
      stage.box3D(0, 1.05, 0, 2.35, 0.28, 0.16, blue, { rotY: ang });
    }
    stage.cylinder3D(0, 2.15, 0, 0.65, 0.65, 0.22, mint);

    // Right: Rising Universal Daily-Floor Towers proportional to mobilization
    for (let k = 0; k < 3; k++) {
      const fh = Math.max(0.35, 0.55 + frac * (1.85 + k * 0.22));
      stage.box3D(3.6, fh * 0.5, -0.85 + k * 0.85, 1.15, fh, 0.68, mint);
    }

    // Energy conduits scaled by deployment
    const streams = Math.max(1, Math.round(frac * 4));
    for (let s = 0; s < streams; s++) {
      const oz = (s - (streams - 1) / 2) * 0.45;
      stage.tube3D([[-2.95, 1.0, oz], [-1.05, 1.05, oz * 0.4]], 0.05, gold);
      stage.tube3D([[1.05, 1.05, oz * 0.4], [2.95, 1.0, oz]], 0.05, mint);
      pulseOrb3D(stage, [-2.95, 1.0, oz], [-1.05, 1.05, oz * 0.4], t * 0.45 + s * 0.2, 0.11, gold);
      pulseOrb3D(stage, [1.05, 1.05, oz * 0.4], [2.95, 1.0, oz], t * 0.45 + s * 0.2 + 0.5, 0.11, mint);
    }

    // Front 1948 Ceiling vs Deliverable 21st-Century Floor bar
    stage.box3D(-3.15, 0.16, 2.35, 2.1, 0.26, 0.38, red);
    const expW = Math.max(0.25, 6.3 * frac);
    stage.box3D(-2.1 + expW * 0.5, 0.16, 2.35, expW, 0.28, 0.42, mint);

    const res = stage.flush();
    text(c, `3D Capacity Engine · ${d.label}`, w / 2, 19, small ? 11 : 13.5, ink, w - 20);
    const leftTitle = d.id === "work" ? "10h Overwork" : d.id === "movement" ? "300M Parked" : d.id === "food" ? "Surplus Waste" : "Closed Files";
    const rightTitle = d.id === "work" ? `+${Math.round(frac * 43)}% Slots` : d.id === "movement" ? `${Math.round(frac * 300)}M Pooled` : d.id === "food" ? `${Math.round(frac * 100)}% Cooked` : `${Math.round(frac * 100)}% Open`;
    const [lx, ly] = res.project(-3.6, 2.55, 0);
    const [mx, my] = res.project(0, 2.65, 0);
    const [rx, ry] = res.project(3.6, 2.9, 0);
    text(c, leftTitle, lx, Math.max(38, ly), small ? 9 : 10.5, gold);
    text(c, `${st.mobilization}% Active`, mx, Math.max(38, my), small ? 10 : 11.5, blue, 100, "center", "mono");
    text(c, rightTitle, rx, Math.max(38, ry), small ? 9.5 : 10.5, mint, 100, "center", "mono");
    text(c, "Coral = 1948 Ceiling  ·  Emerald = Deliverable 21st-Century Rights Floor", w / 2, h - 11, small ? 8.8 : 10, dim, w - 20);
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
    systems: ["CoRE Stack Village Atlas (116 Catchments · 4.21M Facilities)"],
    systemAnchor: "#atlas",
    systemActionLabel: "Open 3D Water Atlas ↑",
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
    systemActionLabel: "Open Form20Former 3D Lab ↑",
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
    systemActionLabel: "Open 3D Discourse Lab ↑",
  },
];

const DEMO_CONSTELLATION = {
  id: "epistemic-constellation",
  shortLabel: "4-Layer Reading Map",
  year: "2014–2026",
  pillar: "all",
  title: "From 644 Books & 67 Open Courses to 12 Proposals & 5 Live Systems",
  eyebrow: "3D Epistemological Lineage · 438 Authors · 32 Institutions (~10,000 Study Hours)",
  intro:
    "Five years of independent study (2014–2019) connected physics, cognitive neuroscience, political economy, and justice directly into twelve policy proposals (2019–2023) and five deployed public tools (2024–2026). Click any 3D deck below or drag to orbit.",
  defaults: { layerFocus: 0 },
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
    paintBackdrop(c, w, h);
    const small = w < 460;
    const bCounts = archive?.stats?.book_layer_counts || { "layer-1": 83, "layer-2": 90, "layer-3": 175, "layer-4": 296 };
    const cCounts = archive?.stats?.course_layer_counts || { "layer-1": 9, "layer-2": 11, "layer-3": 28, "layer-4": 19 };
    const focus = st.layerFocus;

    const stage = beginStage3D(c, w, h, camOpts(orbit, { dist: 14.8, target: [0, 1.75, 0], fov: 36 }));
    stage.floorGrid(10.8, 5.2, -0.05, "#78daff", 8);

    // Vertical spine conduits linking L1 -> L2 -> L3 -> L4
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

      // Deck platform connecting Study -> Treatises -> Live Systems
      stage.box3D(0, y - 0.16, 0, 9.2, 0.1, 2.15, active ? "#15324b" : "#0e2236", { opacity: active ? 0.72 : 0.24 });

      // Left Wing: Books & Courses Stack (width/height scales with actual count)
      const bH = 0.24 + (bc / 300) * 0.48;
      stage.box3D(-3.35, y + bH * 0.5 - 0.08, 0, 2.05, bH, 1.25, lm.col, { opacity: op });

      // Center Core: Policy Treatises crystal block
      const tH = 0.24 + (lm.treatises.length / 6) * 0.42;
      stage.box3D(0, y + tH * 0.5 - 0.08, 0, 1.85, tH, 1.1, lm.col, { opacity: op });

      // Right Wing: Deployed Live System Beacon
      stage.cylinder3D(3.35, y + 0.18, 0, 0.56, 0.65, 0.52, lm.col, { opacity: op });
      if (active) stage.sphere3D(3.35, y + 0.56, 0, 0.14, gold);

      // Spline bridges Study -> Treatises -> Live Systems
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

    // Column headers projected above top deck
    const hdrs = [
      [-3.35, "644 Books · 67 Courses"],
      [0, "12 Policy Treatises"],
      [3.35, "5 Live Public Tools"],
    ];
    hdrs.forEach(([hx, lbl]) => {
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

/* ==================== REUSABLE 3D WORKBENCH CONTROLLER ==================== */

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
  let collapsed = false;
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
        <span class="cdemo-eyebrow">Interactive 3D Demonstrations · 12 Essays + 4-Layer Reading Map</span>
        <h3 class="cdemo-head-title">Test the numbers and mechanisms directly in 3D</h3>
      </div>
      <div class="cdemo-head-hint">Drag any 3D stage to orbit · Select an essay or the 644-book tower below</div>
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
    lbl.textContent = "Interactive 3D Model · Companion to This Essay";
    toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "cdemo-toggle-btn";
    toggleBtn.textContent = "Hide model";
    toggleBtn.setAttribute("aria-expanded", "true");
    toggleBtn.addEventListener("click", () => {
      collapsed = !collapsed;
      if (bodyEl) bodyEl.hidden = collapsed;
      toggleBtn.textContent = collapsed ? "Show model" : "Hide model";
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
      syncLoop();
    });
    readerBar.append(lbl, toggleBtn);
    root.appendChild(readerBar);
  }

  bodyEl = document.createElement("div");
  bodyEl.className = "cdemo-grid";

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
  noteSpan.textContent = "Drag to rotate 3D · Exact parameters from the essay";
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
  let ch = mode === "reader" ? 264 : 350;
  let simTime = 1.6;
  let rafId = 0;
  let lastTs = 0;

  function syncViewBtn() {
    viewBtn.textContent = orbit.overhead ? "3D View" : "Top View";
    viewBtn.setAttribute("aria-pressed", String(orbit.overhead));
  }

  function resizeCanvas() {
    if (destroyed || !ctx) return;
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    const nextW = rect.width >= 40 ? rect.width : mode === "reader" ? 560 : 620;
    const nextH = rect.height >= 40 ? rect.height : mode === "reader" ? 264 : 350;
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
    syncViewBtn();
    paint();
  });

  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncLoop();
  });
  stepBtn.addEventListener("click", () => {
    simTime += 0.8;
    paint();
  });
  viewBtn.addEventListener("click", () => {
    orbit.overhead = !orbit.overhead;
    if (!orbit.overhead) orbit.reset();
    syncViewBtn();
    paint();
  });
  canvas.addEventListener("click", (ev) => {
    if (orbit.moved) return;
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

  function renderReadoutAndActions() {
    const model = CONCEPT_DEMOS[activeId];
    const st = getState(activeId);
    const info = model.summarize(st, archive);

    readoutBox.innerHTML = `<strong class="cdemo-readout-head">${escHtml(info.headline)}</strong><p class="cdemo-readout-text">${escHtml(info.summary)}</p>`;
    metricsGrid.innerHTML = (info.metrics || [])
      .map(
        (m) =>
          `<div class="cdemo-metric"><span class="cdemo-metric-k">${escHtml(m.k)}</span><span class="cdemo-metric-v num cdemo-tone-${escHtml(m.tone || "cyan")}">${escHtml(m.v)}</span></div>`,
      )
      .join("");

    actionsRow.innerHTML = "";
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
          sBtn.textContent = info.systemActionLabel || "Open linked 3D system ↑";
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
          jumpBtn.textContent = `${concept.related_label || "Open linked 3D lab"} ↑`;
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
    canvas.setAttribute("aria-label", `Interactive 3D diagram: ${model.title}`);

    if (pickerEl) {
      pickerEl.querySelectorAll(".cdemo-pick-btn").forEach((btn) => {
        const isAct = btn.dataset.demoId === activeId;
        btn.classList.toggle("active", isAct);
        btn.setAttribute("aria-selected", String(isAct));
      });
    }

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
    syncViewBtn();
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
  }

  setDemo(activeId);
  resizeCanvas();
  syncLoop();

  return {
    setDemo,
    setConstellationLayer,
    destroy,
    getActiveId: () => activeId,
  };
}
