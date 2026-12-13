/**
 * Interactive visual & quantitative demonstrations for all 12 published essays (2019–2023)
 * plus the Four-Layer Epistemic Constellation (644 books, 67 open courses, 12 essays, 5 live systems).
 *
 * Every model parameter, table row, and institutional rule is taken directly from
 * data/commons_archive.json. Zero external dependencies; isolated cdemo-* DOM namespace.
 */

import { clamp01, drawRoundRect, lerp } from "./stage-engine.js";
import { blue, box, dim, dot, fmt, gold, ink, line, mint, purple, red, text } from "./theatres/story.js";

const TAU = Math.PI * 2;

/* ==================== SHARED CANVAS PRIMITIVES ==================== */

function paintBackdrop(c, w, h) {
  const g = c.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.52, Math.max(w, h) * 0.78);
  g.addColorStop(0, "#163549");
  g.addColorStop(0.62, "#0b1e33");
  g.addColorStop(1, "#06101f");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let x = 14; x < w; x += 22) {
    for (let y = 14; y < h; y += 22) {
      dot(c, x, y, 0.8, "#a8dcff1a");
    }
  }
}

function strokeBox(c, x, y, w, h, fill, stroke, r = 8, lw = 1.2) {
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
  const t = ((u % 1) + 1) % 1;
  dot(c, lerp(x1, x2, t), lerp(y1, y2, t), r, color);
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
  title: "Deadweight Ratios & Overhead Cable-Pod Network",
  eyebrow: "2023 Logistics Blueprint · DWPLR & Curved Track Switching",
  intro:
    "Road vehicles haul three times more metal and driver mass than essentials across Bangalore (4.00× total mass, driving 7–11% of global emissions). Shift motors, power, and switching intelligence into fixed overhead cables to keep the moving pod light.",
  defaults: { modeIdx: 0, junction: 1, dwplrTarget: 90 }, // dwplrTarget in hundredths (0.50 to 2.00)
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const mode = DELIVERY_MODES[st.modeIdx];
    const dwplr = st.dwplrTarget / 100;

    if (mode.id === "bangalore") {
      text(c, "Bangalore Road Deadweight Audit (8 Vehicle Classes)", w / 2, 22, small ? 13 : 15, ink, w - 24);
      text(c, "Ratio = (Essential + Deadweight) / Essential  ·  Citywide Total: 4.00×", w / 2, 42, small ? 10 : 12, dim, w - 24);
      const padL = small ? 104 : 138;
      const padR = small ? 52 : 68;
      const span = Math.max(80, w - padL - padR);
      const topY = 64;
      const rowH = (h - 94) / BANGALORE_FLEET.length;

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

      text(c, "Mint = essential payload/passengers  ·  Amber/Coral = vehicle + driver deadweight", w / 2, h - 14, small ? 9.5 : 11, dim, w - 20);
      return;
    }

    // Top section: Animated Overhead Cable Network vs Street Below
    const splitY = h * 0.5;
    const cableY = h * 0.18;
    const branchX = w * 0.56;
    const streetY = splitY - 18;

    text(
      c,
      st.junction === 1 ? "Overhead Solar Cable · Curved Switch Rail (No Braking Queue)" : "Overhead Cable · 90° Intersection (Centrifugal Swing Forces Braking)",
      w / 2,
      18,
      small ? 10.5 : 12.5,
      st.junction === 1 ? mint : gold,
      w - 20,
    );

    // Street surface & calm neighbourhood lane below
    box(c, 16, streetY - 6, w - 32, 16, "#14263a", 4);
    line(c, [[24, streetY + 2], [w - 24, streetY + 2]], "#4b6985", 1, [8, 8]);
    // Pillars holding overhead cable
    for (const px of [w * 0.12, branchX, w * 0.88]) {
      line(c, [[px, cableY - 2], [px, streetY - 6]], "#5b7d9a", 3);
      box(c, px - 6, streetY - 10, 12, 6, "#5b7d9a", 2);
    }
    // Main horizontal cable + branch curve
    line(c, [[w * 0.06, cableY], [w * 0.94, cableY]], mint, 2.4);
    if (st.junction === 1) {
      // Dynamic semi-rigid curved switch rail branching to delivery hub
      const curvePts = Array.from({ length: 18 }, (_, i) => {
        const u = i / 17;
        const cx = lerp(branchX - 46, branchX + 68, u);
        const cy = cableY + Math.pow(u, 1.8) * 34;
        return [cx, cy];
      });
      line(c, curvePts, gold, 2.6);
      // Hub hoist drop at end of branch
      const hubX = branchX + 68;
      const hubY = cableY + 34;
      const hoist = 0.5 - 0.5 * Math.cos(t * 2.1);
      line(c, [[hubX, hubY], [hubX, hubY + 12 + hoist * 24]], "#b8e9ff", 1.4, [3, 2]);
      box(c, hubX - 9, hubY + 12 + hoist * 24, 18, 12, gold, 3);
      text(c, "Hub hoist", hubX, streetY - 14, 9.5, gold);
    } else {
      // Sharp 90-degree junction drop
      line(c, [[branchX, cableY], [branchX, cableY + 38]], red, 2.2, [4, 3]);
      text(c, "90° brake zone", branchX + 46, cableY + 28, 9.5, red);
    }

    // Moving pods along main cable
    const podCount = 4;
    for (let k = 0; k < podCount; k++) {
      let u = (t * (st.junction === 1 ? 0.22 : 0.12) + k / podCount) % 1;
      // In 90° mode, pods slow and bunch near branchX (u ~ 0.56)
      if (st.junction === 0 && u > 0.34 && u < 0.62) {
        u = 0.34 + (u - 0.34) * 0.65;
      }
      const px = lerp(w * 0.08, w * 0.92, u);
      const nearTurn = st.junction === 0 && Math.abs(px - branchX) < 42;
      const swing = nearTurn ? Math.sin(t * 9 + k) * 9 : Math.sin(t * 2 + k) * 1.4;
      // Top wheel carriage on cable
      box(c, px - 7, cableY - 5, 14, 6, blue, 2);
      // Fibre tether + hanging parcel pod
      line(c, [[px, cableY + 1], [px + swing, cableY + 15]], ink, 1.5);
      box(c, px + swing - 9, cableY + 14, 18, 12, nearTurn ? red : mint, 3);
    }

    // Children / pedestrian safely crossing calm road below
    const pedX = lerp(w * 0.22, w * 0.44, 0.5 + 0.5 * Math.sin(t * 0.8));
    dot(c, pedX, streetY - 12, 3.2, mint);
    line(c, [[pedX, streetY - 9], [pedX, streetY - 1]], mint, 2);
    text(c, "Calm street: children & elders cross safely", w * 0.31, streetY + 18, 9.5, dim, w * 0.55);

    // Bottom section: Log-Scaled Deadweight-to-Payload Comparison
    const podSupportKg = mode.id === "medicine" ? Math.max(0.1, 0.2 * (dwplr / 2)) : mode.payloadKg * dwplr;
    const items = [
      { label: "Car (1,400 kg)", ratio: 1400 / mode.payloadKg, col: red },
      { label: "Auto (1,000 kg)", ratio: 1000 / mode.payloadKg, col: red },
      { label: "Delivery Bike (175 kg)", ratio: 175 / mode.payloadKg, col: gold },
      { label: "Serve Robot (73 kg)", ratio: 73 / mode.payloadKg, col: purple },
      { label: `Cable Pod (${podSupportKg < 1 ? Math.round(podSupportKg * 1000) + " g" : podSupportKg.toFixed(1) + " kg"})`, ratio: podSupportKg / mode.payloadKg, col: mint },
    ];
    const chartTop = splitY + 28;
    const padL = small ? 114 : 146;
    const padR = small ? 64 : 84;
    const span = Math.max(70, w - padL - padR);
    const maxLog = Math.log10(Math.max(...items.map((x) => x.ratio)) + 1);
    const stepY = (h - chartTop - 16) / items.length;

    text(c, `Deadweight / Payload Ratio for ${mode.label} (log scale)`, w / 2, chartTop - 10, small ? 10 : 11.5, dim, w - 20);
    items.forEach((it, i) => {
      const y = chartTop + i * stepY + stepY * 0.5;
      const bh = Math.max(10, stepY * 0.56);
      const frac = Math.max(0.05, Math.log10(it.ratio + 1) / maxLog);
      text(c, it.label, padL - 8, y, small ? 9.5 : 11, it.col === mint ? mint : ink, padL - 12, "right");
      box(c, padL, y - bh / 2, span, bh, "#102438", 4);
      box(c, padL, y - bh / 2, span * frac, bh, it.col, 4);
      const txtVal = it.ratio >= 100 ? Math.round(it.ratio).toLocaleString("en-IN") + "×" : it.ratio.toFixed(1) + "×";
      text(c, txtVal, padL + span + 8, y, small ? 9.5 : 11, it.col, padR - 10, "left", "mono");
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
    // Months 0..8 (Jan..Sep): 1st–10th drops 1% per day, 11th–end stays flat
    value = 100 - m * 10 - Math.min(10, dayInMonth);
  } else if (m === 9) {
    // Oct 1..10 drops from 9 down to 0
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const totalYears = st.fullYears + 1;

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
    text(c, `₹100 NOTE · YR 1`, noteX + 10, noteY + 15, small ? 9 : 10, gold, noteW - 20, "left", "mono");
    text(c, `LIVE: ₹${curVal}`, noteX + noteW - 10, noteY + 15, small ? 9.5 : 10.5, curVal === 100 ? mint : curVal > 0 ? gold : red, 66, "right", "mono");
    // 10% step chips printed on note
    const chipW = (noteW - 20) / 10;
    for (let k = 0; k < 10; k++) {
      const pct = 90 - k * 10;
      const alive = curVal > pct;
      box(c, noteX + 10 + k * chipW, noteY + 28, chipW - 2, 11, alive ? mint + "88" : "#22364d", 2);
    }
    text(c, "Printed ladder: 90% · 80% · … · 10%", noteX + 10, noteY + 49, 8.5, dim, noteW - 18, "left");

    // Header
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

    // Chart area
    const padL = small ? 38 : 48;
    const padR = 18;
    const topY = noteY + noteH + 20;
    const botY = h - 34;
    const chartW = w - padL - padR;
    const chartH = botY - topY;

    // Gridlines
    for (const val of [0, 25, 50, 75, 100]) {
      const gy = botY - (val / 100) * chartH;
      line(c, [[padL, gy], [w - padR, gy]], "#ffffff18", 1);
      text(c, "₹" + val, padL - 6, gy, 9.5, dim, 34, "right", "mono");
    }

    if (st.view === 0) {
      // Phase shading
      const xAtYr = (yrFrac) => padL + (yrFrac / totalYears) * chartW;
      const atmCutoffX = xAtYr(Math.max(1, st.fullYears - 1));
      const decayStartX = xAtYr(st.fullYears);
      const oct10X = xAtYr(st.fullYears + 283 / 365);

      box(c, padL, topY, atmCutoffX - padL, chartH, mint + "14", 0);
      box(c, atmCutoffX, topY, decayStartX - atmCutoffX, chartH, blue + "14", 0);
      box(c, decayStartX, topY, oct10X - decayStartX, chartH, gold + "14", 0);
      box(c, oct10X, topY, w - padR - oct10X, chartH, red + "18", 0);

      // Circulating household flat ₹100 line
      line(c, [[padL, topY + 2], [w - padR, topY + 2]], mint, 2, [5, 4]);

      // Hoarded note trajectory
      const pts = [[padL, topY], [decayStartX, topY]];
      for (let d = 1; d <= 365; d += 2) {
        const info = year4DayInfo(d);
        pts.push([xAtYr(st.fullYears + d / 365), botY - (info.value / 100) * chartH]);
      }
      line(c, pts, gold, 2.5);

      // Year ticks
      for (let yr = 0; yr <= totalYears; yr++) {
        const tx = xAtYr(yr);
        line(c, [[tx, topY], [tx, botY]], "#ffffff24", 1, [2, 4]);
        text(c, yr === 0 ? "Issue" : `Yr ${yr}`, tx, botY + 14, 10, dim, 44, yr === 0 ? "left" : yr === totalYears ? "right" : "center");
      }

      // Labels in zones
      text(c, "Free ATM & spend", (padL + atmCutoffX) / 2, topY + 20, small ? 8.5 : 10, mint, atmCutoffX - padL - 6);
      text(c, "Deposit nudge", (atmCutoffX + decayStartX) / 2, topY + 20, small ? 8.5 : 10, blue, decayStartX - atmCutoffX - 6);
      text(c, "Decay", (decayStartX + oct10X) / 2, botY - 18, small ? 8.5 : 10, gold);

      // Scrubber marker
      const sx = padL + (st.day / 365) * chartW;
      const sy = botY - (curVal / 100) * chartH;
      line(c, [[sx, topY], [sx, botY]], ink + "88", 1.2, [3, 3]);
      dot(c, sx, sy, 5.5, curVal === 100 ? mint : curVal > 0 ? gold : red);
      dot(c, sx, topY + 2, 4, mint);
    } else {
      // Zoom into Final Year 1..365 exact 10-step staircase
      const xAtDay = (d) => padL + ((d - 1) / 364) * chartW;
      const oct10X = xAtDay(283);
      box(c, oct10X, topY, w - padR - oct10X, chartH, red + "1a", 0);
      text(c, "RBI audit", (oct10X + w - padR) / 2, topY + 22, 9.5, red);
      text(c, "10 Oct → ₹0", oct10X - 4, botY - 14, 9.5, red, 72, "right");

      const pts = [];
      for (let d = 1; d <= 365; d++) {
        const info = year4DayInfo(d);
        pts.push([xAtDay(d), botY - (info.value / 100) * chartH]);
      }
      line(c, pts, gold, 2.6);

      // Month ticks
      let acc = 1;
      for (let m = 0; m < 12; m++) {
        const mx = xAtDay(acc);
        line(c, [[mx, topY], [mx, botY]], "#ffffff16", 1);
        if (!small || m % 2 === 0) {
          text(c, MONTHS_SHORT[m], mx + 4, botY + 14, 9.5, dim, 28, "left");
        }
        acc += MONTH_DAYS[m];
      }

      // Marker
      const info = year4DayInfo(st.day);
      const sx = xAtDay(st.day);
      const sy = botY - (info.value / 100) * chartH;
      line(c, [[sx, topY], [sx, botY]], ink + "88", 1.2, [3, 3]);
      dot(c, sx, sy, 6, info.value > 0 ? gold : red);
      text(c, `${info.dayInMonth} ${info.monthName}: ₹${info.value}`, Math.min(w - padR - 50, Math.max(padL + 50, sx)), Math.max(topY + 14, sy - 16), 10.5, ink, 110, "center", "mono");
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const trueVal = 20; // in Lakhs
    const lt = LAND_TYPES[st.typeIdx];
    const mult = lt.allowMulti ? st.extraCount : 1;
    const effRate = lt.rate * mult;
    const declL = (trueVal * st.declPct) / 100;

    text(c, `Self-Assessment Scissors · ${lt.label} × ${mult} (${(effRate * 100).toFixed(1)}%/yr)`, w / 2, 20, small ? 11.5 : 13.5, ink, w - 20);
    text(c, "Reference parcel true value: ₹20L  ·  Under-declaration triggers buyout loss; hoarding multiplies tax", w / 2, 38, small ? 9.5 : 11, dim, w - 20);

    const padL = small ? 42 : 54;
    const padR = 18;
    const topY = 58;
    const botY = h - 54;
    const cw = w - padL - padR;
    const ch = botY - topY;
    const xAtPct = (p) => padL + ((p - 40) / 90) * cw;
    const yAtL = (lakhs) => botY - clamp01(lakhs / 36) * ch;

    // Horizontal grid (Lakhs)
    for (const lv of [0, 10, 20, 30]) {
      const gy = yAtL(lv);
      line(c, [[padL, gy], [w - padR, gy]], lv === 20 ? mint + "55" : "#ffffff18", lv === 20 ? 1.5 : 1, lv === 20 ? [5, 4] : []);
      text(c, `₹${lv}L`, padL - 6, gy, 9.5, lv === 20 ? mint : dim, 38, "right", "mono");
    }
    text(c, "True value ₹20L", padL + 8, yAtL(20) - 10, 9.5, mint, 110, "left");

    // 115% State random acquisition curve
    const statePts = [];
    const landlessPts = [];
    const tax10Pts = []; // 10-year cumulative tax
    for (let p = 40; p <= 130; p += 5) {
      const v = (trueVal * p) / 100;
      statePts.push([xAtPct(p), yAtL(v * 1.15)]);
      landlessPts.push([xAtPct(p), yAtL(v * 2.0)]);
      tax10Pts.push([xAtPct(p), yAtL(v * effRate * 10)]);
    }
    line(c, landlessPts, blue, 2.2);
    line(c, statePts, red, 2.2);
    line(c, tax10Pts, gold, 2.4);

    // Current declaration vertical line
    const sx = xAtPct(st.declPct);
    line(c, [[sx, topY], [sx, botY]], ink + "88", 1.3, [3, 3]);
    dot(c, sx, yAtL(declL * 2.0), 5, blue);
    dot(c, sx, yAtL(declL * 1.15), 5, red);
    dot(c, sx, yAtL(declL * effRate * 10), 5, gold);

    // Axis ticks
    for (const p of [40, 60, 80, 100, 120]) {
      text(c, p + "%", xAtPct(p), botY + 13, 9.5, p === 100 ? mint : dim, 36, "center", "mono");
    }

    // Legend strip
    const ly = h - 18;
    const leg = [
      [blue, "200% Landless Buyout"],
      [red, "115% State Floor"],
      [gold, "10-Yr Cumulative Tax"],
    ];
    leg.forEach(([col, lbl], i) => {
      const lx = padL + i * (cw / 3);
      dot(c, lx + 4, ly, 4, col);
      text(c, lbl, lx + 12, ly, small ? 8.8 : 10, col, cw / 3 - 14, "left");
    });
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const p = NYAY_PRESETS[st.presetIdx];
    const decl = st.declWage;
    const nyayGrant = Math.max(0, 6000 - decl);
    const workOffer = decl + 1;
    const underRep = Math.max(0, p.trueWage - decl);

    text(c, `NYAY Self-Declaration Payoff · True Wage ${fmtInr(p.trueWage)}/mo`, w / 2, 22, small ? 11.5 : 13.5, ink, w - 20);
    text(c, "Zero inspector gatekeeping for the honest poor  ·  1–2% flagged exemplary audit deters cheating", w / 2, 41, small ? 9.5 : 11, dim, w - 20);

    // 3 comparison columns
    const cols = [
      { title: "Honest Filing", val: Math.max(p.trueWage, 6000), sub: p.trueWage < 6000 ? `${fmtInr(p.trueWage)} + ${fmtInr(6000 - p.trueWage)} NYAY` : "Self-opts out cleanly", col: mint },
      { title: "Unflagged Under-Report", val: p.trueWage + nyayGrant, sub: `${fmtInr(p.trueWage)} hidden + ${fmtInr(nyayGrant)}`, col: underRep > 0 ? gold : dim },
      {
        title: p.exempt ? "Humane Exemption" : "1–2% Exemplary Call",
        val: p.exempt ? p.trueWage + nyayGrant : workOffer,
        sub: p.exempt ? "Protected group · no penalty" : `Assigned work @ ${fmtInr(workOffer)}/mo`,
        col: p.exempt ? blue : underRep > 0 ? red : mint,
      },
    ];

    const topY = 66;
    const barBottom = h * 0.67;
    const maxVal = 12000;
    const barMaxH = barBottom - topY - 20;
    const colW = (w - 40) / 3;

    cols.forEach((cl, i) => {
      const cx = 20 + i * colW + colW * 0.5;
      const bw = Math.min(76, colW * 0.54);
      const bh = (cl.val / maxVal) * barMaxH;
      box(c, cx - bw / 2, barBottom - barMaxH, bw, barMaxH, "#102337", 6);
      box(c, cx - bw / 2, barBottom - bh, bw, bh, cl.col, 6);
      text(c, fmtInr(cl.val), cx, barBottom - bh - 12, small ? 10.5 : 12, cl.col, colW - 8, "center", "mono");
      text(c, cl.title, cx, barBottom + 14, small ? 9.5 : 11, ink, colW - 6);
      text(c, cl.sub, cx, barBottom + 29, small ? 8.5 : 9.5, dim, colW - 6);
    });

    // Bottom wealth buyout banner (exact essay numbers ₹1,20,000 vs ₹75,000)
    const by = h - 42;
    strokeBox(c, 18, by, w - 36, 30, "#0e2236", p.repeat ? red : "#345471", 6, 1.2);
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    dot(c, 32, by + 15, 4 + pulse, p.repeat ? red : p.exempt ? blue : mint);
    text(
      c,
      p.repeat
        ? `Repeat Cheater Clause: True Wealth ${fmtInr(p.trueWealth)} bought at Declared ${fmtInr(p.declWealth)} (-${fmtInr(p.trueWealth - p.declWealth)})`
        : `Wealth Cap ₹2,00,000 (bank loan collateral) · Repeat offenders face buyout at declared wealth (${fmtInr(p.declWealth)})`,
      44,
      by + 15,
      small ? 8.8 : 10.5,
      p.repeat ? red : ink,
      w - 68,
      "left",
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const sh = CLIMATE_SHOCKS[st.shockIdx];
    const sg = CLIMATE_STAGES[st.stageIdx];
    const postRot = Math.round(sh.rotBase * (1 - sg.rotCut));

    text(c, `Seed-to-Plate Resilience · ${sh.label}`, w / 2, 20, small ? 11 : 13, ink, w - 20);

    // 4 pipeline nodes across middle
    const nodes = [
      { lbl: st.stageIdx >= 3 ? "Play-Farm + Millets" : "Monocrop Field", sub: st.stageIdx >= 3 ? "1 ac / 10–20k" : "5–15% shock", col: st.stageIdx >= 3 ? mint : gold },
      { lbl: st.stageIdx >= 1 ? "Solar Cold Store" : "Open Shed", sub: `Rot: ${postRot}%`, col: st.stageIdx >= 1 ? blue : red },
      { lbl: st.stageIdx >= 2 ? "FPO Micro-Mill" : "Distress Sale", sub: st.stageIdx >= 2 ? "Oil/Dried/Sauce" : "Middleman cut", col: st.stageIdx >= 2 ? mint : red },
      { lbl: st.stageIdx >= 3 ? "Co-op + 2× eRTF" : "Volatile Market", sub: `${sg.growerShare}% to grower`, col: st.stageIdx >= 2 ? gold : red },
    ];
    const ny = h * 0.38;
    const padX = small ? 42 : 64;
    const stepX = (w - padX * 2) / 3;
    const boxW = Math.min(118, stepX - 18);

    nodes.forEach((n, i) => {
      const cx = padX + i * stepX;
      if (i < 3) {
        const nx = padX + (i + 1) * stepX;
        arrow(c, cx + boxW / 2 + 2, ny, nx - boxW / 2 - 4, ny, n.col + "cc", 2);
        pulseDot(c, cx + boxW / 2 + 2, ny, nx - boxW / 2 - 4, ny, t * 0.35 - i * 0.25, 3.2, ink);
      }
      strokeBox(c, cx - boxW / 2, ny - 26, boxW, 52, "#0d2236", n.col, 8, 1.5);
      text(c, n.lbl, cx, ny - 7, small ? 9 : 10.5, n.col, boxW - 8);
      text(c, n.sub, cx, ny + 11, small ? 8.5 : 9.5, ink, boxW - 8, "center", "mono");
    });

    // Bottom split: Spoilage & Value Retention bars + 40%->10% workforce transition gauge
    const by = h * 0.62;
    const bars = [
      { lbl: "Post-Harvest Spoilage", pct: postRot, col: postRot > 20 ? red : mint },
      { lbl: "Grower Share of Plate Value", pct: sg.growerShare, col: mint },
      { lbl: "Sole Crop Workforce (40%→10%)", pct: (sg.workAgPct / 40) * 100, valTxt: `${sg.workAgPct}%`, col: blue },
    ];
    const lblW = small ? 132 : 184;
    const barW = Math.max(80, w - lblW - 64);
    bars.forEach((b, i) => {
      const y = by + i * 26;
      text(c, b.lbl, lblW - 8, y + 6, small ? 9.2 : 10.5, dim, lblW - 14, "right");
      box(c, lblW, y, barW, 12, "#112438", 4);
      box(c, lblW, y, (barW * clamp01(b.pct / 100)), 12, b.col, 4);
      text(c, b.valTxt || `${b.pct}%`, lblW + barW + 8, y + 6, 10, b.col, 48, "left", "mono");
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const s = FEMINIST_STAGES[st.stageIdx];
    const cx = w * 0.34;
    const cy = h * 0.54;
    const maxR = Math.min(w * 0.25, h * 0.34);

    text(c, "24-Hour Spatial Mobility & Positive-Sum Cooperative Web", w / 2, 20, small ? 11 : 13, ink, w - 20);

    // Outer 24-hour freedom ring vs 12-hour curfew cage
    c.beginPath();
    c.arc(cx, cy, maxR, 0, TAU);
    c.strokeStyle = st.stageIdx === 0 ? red + "77" : mint + "88";
    c.lineWidth = 2;
    c.stroke();

    if (s.curfewHrs > 0) {
      // Shaded locked-down half (12h curfew cage)
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, maxR, Math.PI * 0.1, Math.PI * 1.1);
      c.closePath();
      c.fillStyle = red + "33";
      c.fill();
      text(c, "12h Curfew Lock", cx, cy + maxR * 0.45, 9.5, red);
    }

    // 5 Cooperative Nodes around center
    const hubs = [
      { lbl: "Curfew-Free Room", active: st.stageIdx >= 1, ang: -Math.PI * 0.72 },
      { lbl: "Women Transit App", active: st.stageIdx >= 2, ang: -Math.PI * 0.28 },
      { lbl: "150d SHG Work", active: st.stageIdx >= 3, ang: Math.PI * 0.16 },
      { lbl: "Open Panchayat", active: st.stageIdx >= 3, ang: Math.PI * 0.62 },
      { lbl: "Solshare + AgFi", active: st.stageIdx >= 3, ang: Math.PI * 1.04 },
    ];
    hubs.forEach((hb, i) => {
      const hx = cx + Math.cos(hb.ang) * maxR;
      const hy = cy + Math.sin(hb.ang) * maxR;
      line(c, [[cx, cy], [hx, hy]], hb.active ? mint + "bb" : "#3a5168", hb.active ? 2 : 1, hb.active ? [] : [3, 4]);
      if (hb.active) pulseDot(c, cx, cy, hx, hy, t * 0.4 + i * 0.2, 3, gold);
      dot(c, hx, hy, hb.active ? 6.5 : 4.5, hb.active ? mint : "#455c73");
      text(c, hb.lbl, hx + (hx < cx ? -10 : 10), hy + (hy < cy ? -10 : 12), small ? 8.5 : 9.5, hb.active ? ink : dim, 96, hx < cx ? "right" : "left");
    });
    dot(c, cx, cy, 8, gold);
    text(c, "Young Women", cx, cy - 16, 9.5, gold);

    // Right side: 3 live gauges
    const rx = w * 0.64;
    const rw = w - rx - 18;
    const meters = [
      { lbl: "Realized Utility (vs Deadweight Loss)", val: s.utility, col: s.utility > 50 ? mint : red },
      { lbl: "24-Hr Unrestricted Mobility", val: s.mobility, col: blue },
      { lbl: "Direct Panchayat & Civic Agency", val: s.agency, col: gold },
    ];
    meters.forEach((m, i) => {
      const my = h * 0.28 + i * 54;
      text(c, m.lbl, rx, my, small ? 9 : 10.5, dim, rw, "left");
      box(c, rx, my + 12, rw, 12, "#102337", 4);
      box(c, rx, my + 12, rw * (m.val / 100), 12, m.col, 4);
      text(c, m.val + "%", rx + rw, my, 10.5, m.col, 42, "right", "mono");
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const open = st.mode === 1;
    const sc = SCIENCE_CASES[st.caseIdx];

    text(
      c,
      open ? "Falsifiable Science · Lift Hind Leg When Experiment Refutes Old Stone" : "Closed Gurukul Circle · Both Legs Fenced Inside Authority",
      w / 2,
      20,
      small ? 10.5 : 13,
      open ? mint : red,
      w - 20,
    );
    text(c, sc.claim, w / 2, 39, small ? 9.5 : 11, dim, w - 24);

    // Stepping stones across ground line
    const gy = h * 0.72;
    const stones = [
      { x: w * 0.16, lbl: "Old Dogma", col: open ? "#486077" : red },
      { x: w * 0.42, lbl: "Proven Base", col: blue },
      { x: w * 0.68, lbl: "Experiment Test", col: gold },
      { x: w * 0.86, lbl: "New Frontier", col: mint },
    ];
    stones.forEach((s) => {
      strokeBox(c, s.x - 42, gy, 84, 24, "#102438", s.col, 6, 1.5);
      text(c, s.lbl, s.x, gy + 12, small ? 8.5 : 9.8, s.col, 78);
    });

    if (!open) {
      // Rigid red boundary fence around Stone 0..1
      strokeBox(c, w * 0.06, h * 0.25, w * 0.46, gy - h * 0.25 + 28, red + "14", red, 12, 2);
      text(c, "Sacred Boundary (No Re-Examining Past)", w * 0.29, h * 0.3, small ? 9.2 : 10.5, red, w * 0.42);

      // Figure stuck inside fence trying and bouncing back
      const hipX = w * 0.27;
      const hipY = gy - 46;
      const hindX = w * 0.19;
      const frontX = w * 0.35 + Math.sin(t * 2.5) * 6;
      line(c, [[hipX, hipY], [hindX, gy]], red, 3);
      line(c, [[hipX, hipY], [frontX, gy]], gold, 3);
      line(c, [[hipX, hipY], [hipX, hipY - 26]], ink, 3);
      dot(c, hipX, hipY - 34, 8, ink);
      text(c, "Hind leg", hindX, gy + 36, 9, red);
      text(c, "Front leg blocked", frontX + 12, gy + 36, 9, gold);

      // Reality anomaly bouncing off fence
      const ax = lerp(w * 0.72, w * 0.54, 0.5 + 0.5 * Math.sin(t * 2.2));
      dot(c, ax, gy - 34, 7, gold);
      text(c, "Observed anomaly denied ×", w * 0.74, gy - 54, small ? 9.2 : 10.5, gold, w * 0.42);
    } else {
      // Science stepping cycle: hind leg on stone 1 -> front leg probes stone 2 -> shifts forward to stone 3
      const phase = (t * 0.32) % 1;
      const shift = clamp01((phase - 0.45) / 0.4);
      const hindX = lerp(stones[1].x, stones[2].x, shift);
      const frontX = lerp(stones[2].x, stones[3].x, clamp01(phase / 0.55));
      const hipX = (hindX + frontX) * 0.5;
      const hipY = gy - 48 - Math.sin(shift * Math.PI) * 14;

      line(c, [[hipX, hipY], [hindX, gy - Math.sin(shift * Math.PI) * 10]], blue, 3.2);
      line(c, [[hipX, hipY], [frontX, gy]], mint, 3.2);
      line(c, [[hipX, hipY], [hipX, hipY - 26]], ink, 3);
      dot(c, hipX, hipY - 34, 8, ink);

      // Refutation spark on old stone -> arrow to new stone
      arrow(c, stones[1].x + 20, gy - 84, stones[3].x - 16, gy - 84, mint, 1.8, [4, 3]);
      text(c, "Guess → Experiment → Refute Falsehood → Update Foundation", w * 0.56, gy - 98, small ? 9.2 : 11, mint, w * 0.8);
      text(c, "Hind leg (proven)", hindX, gy + 36, 9, blue);
      text(c, "Front leg (frontier)", frontX, gy + 36, 9, mint);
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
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
      const bw = small ? 84 : 112;
      strokeBox(c, n.x - bw / 2, n.y - 22, bw, 44, "#0d2236", n.col, 8, 1.5);
      text(c, n.lbl, n.x, n.y - 5, small ? 9.2 : 10.5, n.col, bw - 8);
      text(c, n.sub, n.x, n.y + 11, small ? 8.2 : 9.2, ink, bw - 8);
    });

    // Bottom metrics bar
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const tier = PLATFORM_TIERS[st.tierIdx];

    text(c, `Digital Medium Audit · ${tier.label}`, w / 2, 20, small ? 11.5 : 13.5, tier.col, w - 20);
    text(c, "CAG-grade Digital Transparency Agency (DTA): elected by Open Source coalition · 3-yr hard lifetime cap", w / 2, 39, small ? 9.2 : 10.8, dim, w - 20);

    // Citizen A -> Platform Nodes -> Citizen B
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

      // DTA Lens above/below platform
      const dtaY = h * 0.74;
      strokeBox(c, mx - 96, dtaY - 19, 192, 38, "#10283d", gold, 8, 1.4);
      text(c, "Digital Transparency Agency (DTA)", mx, dtaY - 4, small ? 9 : 10, gold, 184);
      text(c, tier.dta, mx, dtaY + 10, 9, ink, 184);
      arrow(c, mx, dtaY - 20, mx, yMid + 30, tier.id === "t1" ? dim : gold, 1.6, tier.id === "t1" ? [3, 4] : []);
    }

    // Bottom ecosystem migration bar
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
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

    // 4-node verification flow
    const ny = h * 0.44;
    const padX = small ? 40 : 60;
    const stepX = (w - padX * 2) / 3;
    const bw = Math.min(116, stepX - 16);
    const nodes = [
      { lbl: "Citizen Body", sub: safe ? "Shares VID" : "Parts w/ Raw UID", col: safe ? mint : gold },
      { lbl: safe ? "UIDAI Official App" : "3rd-Party Terminal", sub: safe ? "Hash-Verified" : "Unchecked Client", col: safe ? blue : st.stressIdx === 1 ? red : gold },
      { lbl: safe ? "Right-to-Net Link" : "Shutdownable Net", sub: safe ? "Habeas Corpus Only" : "Blackout Risk", col: safe ? cyanHex() : st.stressIdx === 0 ? red : gold },
      { lbl: safe ? "Open-Source Core" : "Black-Box Vault", sub: safe ? "Bug-Bounty Audited" : "1.3B Honeypot", col: safe ? mint : st.stressIdx === 2 ? red : red },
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

    // Bottom outcome box
    const by = h * 0.7;
    strokeBox(c, 20, by, w - 40, h - by - 16, "#0d2134", safe ? mint : red, 8, 1.4);
    text(c, safe ? "GOOD-SAMARITAN & RIGHTS OUTCOME" : "EXCLUSION & BREACH OUTCOME", 34, by + 18, 9.5, safe ? mint : red, w - 68, "left", "mono");
    text(c, safe ? sc.goodOut : sc.badOut, 34, by + 38, small ? 9.8 : 11.5, ink, w - 68, "left");
  },
};

function cyanHex() {
  return blue;
}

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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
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
    const lx = w * 0.22;
    const mx = w * 0.5;
    const rx = w * 0.78;
    const bw = small ? 96 : 128;

    // Left: Citizens / Community
    strokeBox(c, lx - bw / 2, cy - 34, bw, 68, "#0d2236", sym ? mint : red, 10, 1.6);
    text(c, "Citizens", lx, cy - 10, 11.5, sym ? mint : red);
    text(c, sym ? "Public Net · Solar Mesh" : "Blacked Out / Silenced", lx, cy + 10, 9, ink, bw - 10);

    // Center: Structural Interlock Bus
    strokeBox(c, mx - bw * 0.48, cy - 34, bw * 0.96, 68, "#10283d", sym ? gold : "#455a70", 10, 1.6);
    text(c, sym ? "SHARED BUS" : "SEPARATE BUS", mx, cy - 10, 10, sym ? gold : dim, bw * 0.9, "center", "mono");
    const lockLabel =
      st.testIdx === 0 ? (sym ? "1 Public Internet" : "2 Nets (Split)") : st.testIdx === 1 ? (sym ? "Local Micro-Grid" : "Central Kill-Switch") : sym ? "A/V Rec Interlock" : "No Hardware Lock";
    text(c, lockLabel, mx, cy + 10, 9, ink, bw * 0.9);

    // Right: State Machinery
    strokeBox(c, rx - bw / 2, cy - 34, bw, 68, "#0d2236", sym ? blue : gold, 10, 1.6);
    text(c, "State / Police", rx, cy - 10, 11.5, sym ? blue : gold);
    text(c, sym ? "Bound by Same Link" : "Unrestricted Force", rx, cy + 10, 9, ink, bw - 10);

    // Connecting circuits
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

    // Bottom readout card inside canvas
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
  render(c, w, h, t, st) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const d = EXPANDED_DOMAINS[st.domIdx];
    const frac = st.mobilization / 100;

    text(c, `Capacity Conversion · ${d.label}`, w / 2, 20, small ? 11.5 : 13.5, ink, w - 20);
    text(c, `${d.beforeLbl}  →  ${d.afterLbl}`, w / 2, 40, small ? 9 : 10.5, dim, w - 20);

    // Visual funnel: Idle/Wasted Left -> Public Infrastructure Core -> Universal Floor Right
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

    // Streams proportional to mobilization
    const streams = Math.max(1, Math.round(frac * 5));
    for (let s = 0; s < streams; s++) {
      const oy = (s - (streams - 1) / 2) * 11;
      line(c, [[lx + bw / 2, cy + oy], [mx - bw * 0.48, cy + oy * 0.5]], gold + "aa", 1.8);
      line(c, [[mx + bw * 0.48, cy + oy * 0.5], [rx - bw / 2, cy + oy]], mint + "cc", 1.8);
      pulseDot(c, lx + bw / 2, cy + oy, mx - bw * 0.48, cy + oy * 0.5, t * 0.4 + s * 0.17, 2.8, gold);
      pulseDot(c, mx + bw * 0.48, cy + oy * 0.5, rx - bw / 2, cy + oy, t * 0.4 + s * 0.17 + 0.5, 2.8, mint);
    }

    // Bottom comparative gauge
    const by = h - 38;
    const pad = 28;
    const span = w - pad * 2;
    text(c, "Static 1948 Ceiling vs Deliverable 21st-Century Floor", w / 2, by - 6, 9.8, dim);
    box(c, pad, by + 6, span, 12, "#102438", 5);
    box(c, pad, by + 6, span * 0.25, 12, red + "aa", 4);
    box(c, pad + span * 0.25, by + 6, span * 0.75 * frac, 12, mint, 4);
  },
};

/* ==================== MODEL 13: FOUR-LAYER EPISTEMIC CONSTELLATION (644 BOOKS · 67 COURSES) ==================== */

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
  },
];

const DEMO_CONSTELLATION = {
  id: "epistemic-constellation",
  shortLabel: "4-Layer Reading Map",
  year: "2014–2026",
  pillar: "all",
  title: "From 644 Books & 67 Open Courses to 12 Proposals & 5 Live Systems",
  eyebrow: "Epistemological Lineage · 438 Authors · 32 Institutions (~10,000 Study Hours)",
  intro:
    "Five years of independent study (2014–2019) connected physics, cognitive neuroscience, political economy, and justice directly into twelve policy proposals (2019–2023) and five deployed public tools (2024–2026). Choose a layer to trace its upstream shelves and downstream systems.",
  defaults: { layerFocus: 0 }, // 0 = All 4, 1..4 = layer-1..layer-4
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
          "Physical limits (L1) constrain what minds can inspect (L2), which shapes how institutions distribute power (L3) and whose rights become enforceable (L4). Click any layer above to filter the 644-book and 67-course indexes.",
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
    };
  },
  render(c, w, h, t, st, archive) {
    paintBackdrop(c, w, h);
    const small = w < 460;
    const bCounts = archive?.stats?.book_layer_counts || { "layer-1": 83, "layer-2": 90, "layer-3": 175, "layer-4": 296 };
    const cCounts = archive?.stats?.course_layer_counts || { "layer-1": 9, "layer-2": 11, "layer-3": 28, "layer-4": 19 };
    const focus = st.layerFocus; // 0 = all, 1..4 = specific

    text(c, "Study → Blueprints → Verifiable Systems (2014–2026)", w / 2, 18, small ? 11 : 13, ink, w - 20);
    const colX = [w * 0.17, w * 0.5, w * 0.83];
    const colHdrs = ["644 Books · 67 Courses", "12 Policy Treatises", "5 Live Public Tools"];
    colHdrs.forEach((hdr, i) => {
      text(c, hdr, colX[i], 38, small ? 9 : 10.5, dim, w * 0.31, "center", "mono");
    });

    const rowTop = 58;
    const rowSpan = (h - rowTop - 16) / 4;
    const bw = Math.min(small ? 96 : 154, w * 0.28);

    LAYER_META.forEach((lm, i) => {
      const active = focus === 0 || focus === i + 1;
      const y = rowTop + i * rowSpan + rowSpan * 0.5;
      const bc = bCounts[lm.id] || 0;
      const cc = cCounts[lm.id] || 0;
      const alpha = active ? "" : "38";
      const lineCol = active ? lm.col + "cc" : "#3a506844";

      // Connections col 0 -> col 1 -> col 2
      line(c, [[colX[0] + bw / 2, y], [colX[1] - bw / 2, y]], lineCol, active ? 2.1 : 1);
      line(c, [[colX[1] + bw / 2, y], [colX[2] - bw / 2, y]], lineCol, active ? 2.1 : 1);
      if (active) {
        pulseDot(c, colX[0] + bw / 2, y, colX[1] - bw / 2, y, t * 0.32 + i * 0.22, 3, ink);
        pulseDot(c, colX[1] + bw / 2, y, colX[2] - bw / 2, y, t * 0.32 + i * 0.22 + 0.5, 3, lm.col);
      }

      // Column 1: Layer shelf
      strokeBox(c, colX[0] - bw / 2, y - 22, bw, 44, "#0d2236", lm.col + alpha, 7, active ? 1.6 : 1);
      text(c, `${lm.code} · ${lm.short}`, colX[0], y - 6, small ? 8.5 : 10, active ? lm.col : dim, bw - 8);
      text(c, `${bc} books · ${cc} courses`, colX[0], y + 10, small ? 8 : 9, active ? ink : "#6e87a1", bw - 8, "center", "mono");

      // Column 2: Treatises group
      const trTitle = i === 0 ? "3D Delivery · Climate" : i === 1 ? "Education Revival" : i === 2 ? "NYAY·Land·Currency·DTA·UID" : "Expanded Rights·Feminism·Sci";
      strokeBox(c, colX[1] - bw / 2, y - 22, bw, 44, "#0d2236", lm.col + alpha, 7, active ? 1.6 : 1);
      text(c, `${lm.treatises.length} ${lm.treatises.length === 1 ? "Treatise" : "Treatises"}`, colX[1], y - 6, small ? 8.5 : 10, active ? ink : dim, bw - 8);
      text(c, trTitle, colX[1], y + 10, small ? 7.8 : 8.8, active ? lm.col : "#6e87a1", bw - 8);

      // Column 3: Live systems
      const sysShort = i === 0 ? "CoRE Stack Atlas" : i === 1 ? "Form20Former · Unroll" : i === 2 ? "Open Delimitation · Tax" : "Discourse Audit · DPI";
      strokeBox(c, colX[2] - bw / 2, y - 22, bw, 44, "#0d2236", lm.col + alpha, 7, active ? 1.6 : 1);
      text(c, sysShort, colX[2], y - 5, small ? 8.5 : 10, active ? lm.col : dim, bw - 8);
      text(c, "2024–2026 Live", colX[2], y + 10, small ? 7.8 : 8.8, active ? ink : "#6e87a1", bw - 8, "center", "mono");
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
    return { setDemo: () => {}, destroy: () => {}, getActiveId: () => null };
  }

  const mode = opts.mode === "reader" ? "reader" : "full";
  const archive = opts.archive || null;
  const onOpenConcept = typeof opts.onOpenConcept === "function" ? opts.onOpenConcept : null;
  const onFilterLibrary = typeof opts.onFilterLibrary === "function" ? opts.onFilterLibrary : null;

  let activeId = hasConceptDemo(opts.initialId) ? opts.initialId : CONCEPT_DEMO_ORDER[0];
  let collapsed = false;
  const stateByDemo = new Map();

  function getState(id) {
    if (!stateByDemo.has(id)) {
      stateByDemo.set(id, { ...CONCEPT_DEMOS[id].defaults });
    }
    return stateByDemo.get(id);
  }

  // Build static outer shell inside containerEl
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
        <span class="cdemo-eyebrow">Interactive Demonstrations · 12 Essays + 4-Layer Reading Map</span>
        <h3 class="cdemo-head-title">Test the numbers and mechanisms directly</h3>
      </div>
      <div class="cdemo-head-hint">Select any essay or the 644-book knowledge map below</div>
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
    lbl.textContent = "Interactive Model · Companion to This Essay";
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

  // Left column: canvas + play/step bar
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
  const noteSpan = document.createElement("span");
  noteSpan.className = "cdemo-bar-note";
  noteSpan.textContent = "Exact parameters from the essay text";
  transportBar.append(playBtn, stepBtn, noteSpan);

  stageCol.append(stageWrap, transportBar);

  // Right column: metadata, interactive controls, live readout, action links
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

  // Canvas & Animation Lifecycle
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
    ctx.save();
    model.render(ctx, cw, ch, simTime, st, archive);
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

  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncLoop();
  });
  stepBtn.addEventListener("click", () => {
    simTime += 0.8;
    paint();
  });
  canvas.addEventListener("click", (ev) => {
    if (activeId === "epistemic-constellation" && canvas.getBoundingClientRect) {
      const rect = canvas.getBoundingClientRect();
      const relY = ev.clientY - rect.top;
      const rowTop = 58;
      const rowSpan = (ch - rowTop - 16) / 4;
      if (relY >= rowTop && relY <= ch - 16) {
        const picked = Math.min(4, Math.max(1, Math.floor((relY - rowTop) / rowSpan) + 1));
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
      } else if (onOpenConcept) {
        const concept = archive?.concepts?.find((c) => c.slug === activeId);
        const readBtn = document.createElement("button");
        readBtn.type = "button";
        readBtn.className = "btn btn-primary cdemo-action-btn";
        readBtn.textContent = concept ? `Read full essay (${concept.read_minutes} min) →` : "Read full essay →";
        readBtn.addEventListener("click", () => onOpenConcept(activeId));
        actionsRow.appendChild(readBtn);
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
    canvas.setAttribute("aria-label", `Interactive diagram: ${model.title}`);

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

  function destroy() {
    destroyed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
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
    destroy,
    getActiveId: () => activeId,
  };
}
