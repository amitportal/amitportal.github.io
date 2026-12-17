/**
 * High-DPI interactive native web plots embedded directly inside essay prose
 * and Living Notebook entries (replacing static WordPress figure screenshots).
 *
 * Supported plot IDs via [data-inline-plot="..."]:
 * - "currency-lifetime"     : 4-year staged lifecycle of a Time-Delimited ₹100 banknote
 * - "currency-final-year"   : Exact 365-day intra-month step schedule (-1%/day 1st–10th, flat 11th–end)
 * - "bangalore-deadweight"  : Bangalore 8-vehicle road mass & deadweight-to-essential ratio audit
 */

import { clamp01 } from "./stage-engine.js";
import { blue, box, dim, dot, gold, ink, line, mint, purple, red, text } from "./theatres/story.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const BANGALORE_FLEET = [
  { name: "Bikes (Personal)", essM: 350.0, dwM: 350.0, ratio: 2.0 },
  { name: "Bikes (Delivery)", essM: 12.0, dwM: 136.0, ratio: 12.33 },
  { name: "Bikes (Rider)", essM: 52.5, dwM: 119.0, ratio: 3.27 },
  { name: "Cars (Personal)", essM: 136.0, dwM: 1040.0, ratio: 8.65 },
  { name: "Cars (Rider)", essM: 30.0, dwM: 275.0, ratio: 10.17 },
  { name: "Autos", essM: 84.0, dwM: 522.0, ratio: 7.21 },
  { name: "Trucks", essM: 1200.0, dwM: 3030.0, ratio: 3.53 },
  { name: "Buses", essM: 15.0, dwM: 161.5, ratio: 11.77 },
];

function finalYearDay(dayOfYear) {
  let rem = Math.max(1, Math.min(365, Math.round(dayOfYear)));
  let m = 0;
  while (m < 11 && rem > MONTH_DAYS[m]) {
    rem -= MONTH_DAYS[m];
    m += 1;
  }
  const val = m < 9 ? 100 - m * 10 - Math.min(10, rem) : m === 9 ? Math.max(0, 10 - rem) : 0;
  return {
    monthIdx: m,
    monthName: MONTHS[m],
    dayInMonth: rem,
    value: val,
    isDropDay: m <= 9 && rem <= 10 && val > 0,
    isAuditWindow: m > 9 || (m === 9 && rem >= 10),
  };
}

function paintBg(c, w, h) {
  const g = c.createRadialGradient(w * 0.5, h * 0.3, 0, w * 0.5, h * 0.55, Math.max(w, h) * 0.82);
  g.addColorStop(0, "#153247");
  g.addColorStop(0.68, "#0a1c30");
  g.addColorStop(1, "#06101e");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function setupCanvasPlot(host, { title, subtitle, controls, height = 270, draw, onPointer }) {
  host.innerHTML = "";
  const shell = document.createElement("div");
  shell.className = "iplot-shell";

  const top = document.createElement("div");
  top.className = "iplot-top";
  const titles = document.createElement("div");
  titles.className = "iplot-titles";
  titles.innerHTML = `<strong class="iplot-title">${title}</strong><span class="iplot-sub">${subtitle}</span>`;
  top.appendChild(titles);

  const ctrlRow = document.createElement("div");
  ctrlRow.className = "iplot-controls";
  if (controls && controls.length) {
    controls.forEach((ctrl) => ctrlRow.appendChild(ctrl));
    top.appendChild(ctrlRow);
  }

  const wrap = document.createElement("div");
  wrap.className = "iplot-canvas-wrap";
  const canvas = document.createElement("canvas");
  canvas.className = "iplot-canvas";
  canvas.style.height = `${height}px`;
  wrap.appendChild(canvas);

  const readout = document.createElement("div");
  readout.className = "iplot-readout";
  readout.setAttribute("aria-live", "polite");

  shell.append(top, wrap, readout);
  host.appendChild(shell);

  const ctx = canvas.getContext ? canvas.getContext("2d") : null;
  let w = 620;
  let h = height;

  const paint = () => {
    if (!ctx) return;
    ctx.save();
    paintBg(ctx, w, h);
    const msg = draw(ctx, w, h);
    ctx.restore();
    if (msg) readout.textContent = msg;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    w = rect.width >= 60 ? rect.width : 620;
    h = rect.height >= 60 ? rect.height : height;
    const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (ctx && typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  };

  if (onPointer) {
    const handleMove = (ev) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const frac = clamp01((clientX - rect.left) / rect.width);
      onPointer(frac, w);
      paint();
    };
    canvas.addEventListener("pointermove", handleMove);
    canvas.addEventListener("pointerdown", handleMove);
  }

  let ro = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(resize);
    ro.observe(wrap);
  }
  resize();
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(resize);

  return {
    paint,
    resize,
    destroy: () => {
      if (ro) ro.disconnect();
    },
  };
}

function mountCurrencyLifetime(host) {
  let fullYears = 3;
  let cursorFrac = 0.82;
  const btns = [];

  const mkBtn = (yrs) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "iplot-btn" + (yrs === fullYears ? " active" : "");
    b.textContent = `${yrs} yrs full`;
    b.setAttribute("aria-pressed", String(yrs === fullYears));
    b.addEventListener("click", () => {
      fullYears = yrs;
      btns.forEach((x) => {
        const on = Number(x.dataset.yrs) === fullYears;
        x.classList.toggle("active", on);
        x.setAttribute("aria-pressed", String(on));
      });
      plot.paint();
    });
    b.dataset.yrs = String(yrs);
    btns.push(b);
    return b;
  };

  const plot = setupCanvasPlot(host, {
    title: "Staged Circulation Lifetime of a ₹100 Time-Delimited Banknote",
    subtitle: "Hover or drag across the timeline to compare a circulating household note vs. an unbanked vault note",
    controls: [mkBtn(2), mkBtn(3), mkBtn(4)],
    height: 268,
    onPointer: (frac, width) => {
      const padL = width < 460 ? 40 : 48;
      const padR = 18;
      const px = frac * width;
      cursorFrac = clamp01((px - padL) / Math.max(40, width - padL - padR));
    },
    draw: (c, w, h) => {
      const small = w < 460;
      const totalYears = fullYears + 1;
      const padL = small ? 40 : 48;
      const padR = 18;
      const topY = 30;
      const botY = h - 36;
      const cw = w - padL - padR;
      const ch = botY - topY;

      const xAtYr = (yr) => padL + (yr / totalYears) * cw;
      const yAtVal = (v) => botY - (v / 100) * ch;

      for (const v of [0, 25, 50, 75, 100]) {
        const gy = yAtVal(v);
        line(c, [[padL, gy], [w - padR, gy]], "#ffffff18", 1);
        text(c, `₹${v}`, padL - 6, gy, 9.5, dim, 34, "right", "mono");
      }

      const atmX = xAtYr(Math.max(1, fullYears - 1));
      const decayX = xAtYr(fullYears);
      const oct10X = xAtYr(fullYears + 283 / 365);

      box(c, padL, topY, atmX - padL, ch, mint + "15", 0);
      box(c, atmX, topY, decayX - atmX, ch, blue + "16", 0);
      box(c, decayX, topY, oct10X - decayX, ch, gold + "16", 0);
      box(c, oct10X, topY, w - padR - oct10X, ch, red + "1c", 0);

      // Circulating citizen reference (always ₹100 through bank swap)
      line(c, [[padL, topY + 2], [w - padR, topY + 2]], mint, 2, [6, 4]);

      // Unbanked hoarded vault curve
      const pts = [[padL, topY], [decayX, topY]];
      for (let d = 1; d <= 365; d += 2) {
        const info = finalYearDay(d);
        pts.push([xAtYr(fullYears + d / 365), yAtVal(info.value)]);
      }
      line(c, pts, gold, 2.7);

      for (let yr = 0; yr <= totalYears; yr++) {
        const tx = xAtYr(yr);
        line(c, [[tx, topY], [tx, botY]], "#ffffff24", 1, [2, 4]);
        text(c, yr === 0 ? "Issue" : `Year ${yr}`, tx, botY + 15, 9.5, dim, 48, yr === 0 ? "left" : yr === totalYears ? "right" : "center");
      }

      text(c, "Active ATM & Spend (₹100)", (padL + atmX) / 2, topY + 17, small ? 8.2 : 9.8, mint, atmX - padL - 8);
      text(c, "Deposit Nudge (₹100)", (atmX + decayX) / 2, topY + 17, small ? 8.2 : 9.8, blue, decayX - atmX - 8);
      text(c, "Step Decay", (decayX + oct10X) / 2, botY - 16, small ? 8.2 : 9.8, gold);
      text(c, "RBI Audit", (oct10X + w - padR) / 2, topY + 17, small ? 8 : 9.2, red, w - padR - oct10X);

      const curDayTotal = Math.max(1, Math.round(cursorFrac * totalYears * 365));
      const curYr = Math.min(totalYears, Math.floor((curDayTotal - 1) / 365) + 1);
      const dayInYr = ((curDayTotal - 1) % 365) + 1;
      const info = finalYearDay(dayInYr);
      const vaultVal = curYr < totalYears ? 100 : info.value;
      const sx = padL + cursorFrac * cw;
      const sy = yAtVal(vaultVal);

      line(c, [[sx, topY], [sx, botY]], ink + "99", 1.3, [3, 3]);
      dot(c, sx, topY + 2, 4.5, mint);
      dot(c, sx, sy, 6, vaultVal === 100 ? mint : vaultVal > 0 ? gold : red);
      text(
        c,
        `Yr ${curYr} · ${info.dayInMonth} ${info.monthName}: ₹${vaultVal}`,
        Math.min(w - padR - 68, Math.max(padL + 68, sx)),
        Math.max(topY + 34, sy - 16),
        small ? 9.2 : 10.5,
        ink,
        142,
        "center",
        "mono",
      );

      const stage =
        curYr <= Math.max(1, fullYears - 1)
          ? "Active bank & ATM issuance (100% legal tender)"
          : curYr === fullYears
            ? "Deposit-nudge year: ATMs stop issuing, still ₹100 everywhere"
            : info.isAuditWindow
              ? "Souvenir only (₹0) · RBI reconciliation before 1 Jan new series"
              : info.isDropDay
                ? "Final-year 1st–10th active drop (-1%/day outside banks)"
                : "Final-year 11th–month-end flat trade plateau (dV/dt = 0)";

      return `Year ${curYr}, ${info.dayInMonth} ${info.monthName} · Circulating citizen: ₹100 | Unbanked vault: ₹${vaultVal} — ${stage}`;
    },
  });
  return plot;
}

function mountCurrencyFinalYear(host) {
  let activeDay = 135;

  const plot = setupCanvasPlot(host, {
    title: "Final-Year Daily Depreciation Staircase (1 Jan – 31 Dec)",
    subtitle: "Drops 1%/day only on the 1st–10th of each month; stays flat on days 11–month-end so everyday trade stays stable",
    controls: [],
    height: 268,
    onPointer: (frac, width) => {
      const padL = width < 460 ? 40 : 48;
      const padR = 18;
      const f = clamp01((frac * width - padL) / Math.max(40, width - padL - padR));
      activeDay = Math.max(1, Math.min(365, Math.round(1 + f * 364)));
    },
    draw: (c, w, h) => {
      const small = w < 460;
      const padL = small ? 40 : 48;
      const padR = 18;
      const topY = 26;
      const botY = h - 36;
      const cw = w - padL - padR;
      const ch = botY - topY;

      const xAtDay = (d) => padL + ((d - 1) / 364) * cw;
      const yAtVal = (v) => botY - (v / 100) * ch;

      for (const v of [0, 20, 40, 60, 80, 100]) {
        const gy = yAtVal(v);
        line(c, [[padL, gy], [w - padR, gy]], "#ffffff16", 1);
        text(c, `${v}%`, padL - 6, gy, 9.2, dim, 34, "right", "mono");
      }

      // Highlight 1st-10th drop windows subtly in Jan..Oct
      let acc = 1;
      for (let m = 0; m < 12; m++) {
        const mx = xAtDay(acc);
        line(c, [[mx, topY], [mx, botY]], "#ffffff18", 1);
        if (m <= 9) {
          const d10x = xAtDay(acc + 9);
          box(c, mx, topY, Math.max(2, d10x - mx), ch, gold + "18", 0);
        }
        if (!small || m % 2 === 0) {
          text(c, MONTHS[m], mx + 3, botY + 15, 9.2, dim, 28, "left");
        }
        acc += MONTH_DAYS[m];
      }

      const oct10X = xAtDay(283);
      box(c, oct10X, topY, w - padR - oct10X, ch, red + "1e", 0);
      text(c, "10 Oct → ₹0 (RBI audit)", (oct10X + w - padR) / 2, topY + 18, small ? 8 : 9.5, red, w - padR - oct10X);

      // Draw exact 365-day staircase with colored drop ramps vs mint flat commerce plateaus
      let prev = null;
      for (let d = 1; d <= 365; d++) {
        const info = finalYearDay(d);
        const pt = [xAtDay(d), yAtVal(info.value)];
        if (prev) {
          const col = info.isAuditWindow ? red : info.isDropDay ? gold : mint;
          line(c, [prev, pt], col, 2.7);
        }
        prev = pt;
      }

      const info = finalYearDay(activeDay);
      const sx = xAtDay(activeDay);
      const sy = yAtVal(info.value);
      line(c, [[sx, topY], [sx, botY]], ink + "99", 1.3, [3, 3]);
      dot(c, sx, sy, 6, info.isAuditWindow ? red : info.isDropDay ? gold : mint);
      text(
        c,
        `${info.dayInMonth} ${info.monthName}: ₹${info.value}`,
        Math.min(w - padR - 58, Math.max(padL + 58, sx)),
        Math.max(topY + 16, sy - 16),
        small ? 9.2 : 10.5,
        ink,
        120,
        "center",
        "mono",
      );

      text(c, "Amber bands = days 1–10 (-1%/day)  ·  Mint shelves = days 11–end (flat value)", w / 2, topY - 12, small ? 8.2 : 9.6, dim, w - 20);

      const modeTxt = info.isAuditWindow
        ? "Invalid tender (souvenir) · RBI counts returned notes"
        : info.isDropDay
          ? `Day ${info.dayInMonth} of ${info.monthName}: active -1%/day step down`
          : `Day ${info.dayInMonth} of ${info.monthName}: flat commerce shelf at ₹${info.value} (zero daily friction)`;
      return `${info.dayInMonth} ${info.monthName} (Final Year) · Face value ₹${info.value} — ${modeTxt}`;
    },
  });
  return plot;
}

function mountBangaloreDeadweight(host) {
  let mode = "mass"; // "mass" | "ratio"
  const btns = [];

  const mkBtn = (id, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "iplot-btn" + (id === mode ? " active" : "");
    b.textContent = label;
    b.setAttribute("aria-pressed", String(id === mode));
    b.addEventListener("click", () => {
      mode = id;
      btns.forEach((x) => {
        const on = x.dataset.mode === mode;
        x.classList.toggle("active", on);
        x.setAttribute("aria-pressed", String(on));
      });
      plot.paint();
    });
    b.dataset.mode = id;
    btns.push(b);
    return b;
  };

  const plot = setupCanvasPlot(host, {
    title: "Bangalore Road Transport Mass Audit: Essential Payload vs. Deadweight",
    subtitle: "Switch between citywide aggregate mass (Million kg) and per-trip ratio (Total / Essential)",
    controls: [mkBtn("mass", "Citywide Mass (M kg)"), mkBtn("ratio", "Deadweight Ratio (×)")],
    height: 292,
    draw: (c, w, h) => {
      const small = w < 460;
      const padL = small ? 102 : 138;
      const padR = small ? 68 : 96;
      const topY = 28;
      const botY = h - 30;
      const span = Math.max(80, w - padL - padR);
      const rows = mode === "ratio" ? [...BANGALORE_FLEET, { name: "Cable Pod (Target)", essM: 1, dwM: 0.9, ratio: 1.9, isPod: true }] : BANGALORE_FLEET;
      const rowH = (botY - topY) / rows.length;

      if (mode === "mass") {
        const maxM = 4350;
        text(c, "Mint = Essential mass moved (M kg)  ·  Amber/Coral = Vehicle + driver deadweight (M kg)", w / 2, 14, small ? 8.3 : 9.8, dim, w - 20);
        rows.forEach((row, i) => {
          const y = topY + i * rowH + rowH * 0.5;
          const barH = Math.max(10, rowH * 0.58);
          const essW = (row.essM / maxM) * span;
          const dwW = (row.dwM / maxM) * span;
          const col = row.name.includes("Delivery") ? red : row.ratio >= 8 ? gold : blue;
          text(c, row.name, padL - 8, y, small ? 9.5 : 11, row.name.includes("Delivery") ? red : ink, padL - 12, "right");
          box(c, padL, y - barH / 2, span, barH, "#13293f", 4);
          box(c, padL, y - barH / 2, Math.max(2, essW), barH, mint, 3);
          box(c, padL + Math.max(2, essW) + 1, y - barH / 2, Math.max(3, dwW), barH, col + "cc", 3);
          text(c, `${Math.round(row.essM + row.dwM).toLocaleString("en-IN")}M kg`, padL + span + 7, y, small ? 9 : 10.5, col, padR - 10, "left", "mono");
        });
        text(c, "Citywide total: 1,879.5M kg essential + 5,633.5M kg deadweight = 7,513.0M kg (4.00×)", w / 2, h - 12, small ? 8.5 : 10, gold, w - 20);
        return "Across Bangalore's roads, moving 1,879.5M kg of people and goods hauls 5,633.5M kg of metal and driver deadweight (4.00× total mass).";
      }

      const maxR = 13.5;
      text(c, "Total Mass / Essential Payload Ratio (1.00× = ideal pure payload; lower is cleaner)", w / 2, 14, small ? 8.3 : 9.8, dim, w - 20);
      rows.forEach((row, i) => {
        const y = topY + i * rowH + rowH * 0.5;
        const barH = Math.max(10, rowH * 0.58);
        const essW = (1 / maxR) * span;
        const dwW = ((row.ratio - 1) / maxR) * span;
        const col = row.isPod ? purple : row.name.includes("Delivery") ? red : row.ratio >= 8 ? gold : blue;
        text(c, row.name, padL - 8, y, small ? 9.5 : 11, row.isPod ? mint : row.name.includes("Delivery") ? red : ink, padL - 12, "right");
        box(c, padL, y - barH / 2, span, barH, "#13293f", 4);
        box(c, padL, y - barH / 2, essW, barH, mint, 3);
        box(c, padL + essW + 1, y - barH / 2, Math.max(3, dwW), barH, col + "cc", 3);
        text(c, `${row.ratio.toFixed(2)}×`, padL + span + 7, y, small ? 9.5 : 11, col, padR - 10, "left", "mono");
      });
      text(c, "Delivery bikes hit 12.33× (and 86:1 for a single 2 kg meal) vs ≤1.90× overhead cable pods", w / 2, h - 12, small ? 8.5 : 10, mint, w - 20);
      return "Delivery bikes incur a 12.33× fleet deadweight ratio (worst among small parcels), compared to ≤1.90× for overhead cable pods.";
    },
  });
  return plot;
}

const REGISTRY = {
  "currency-lifetime": mountCurrencyLifetime,
  "currency-final-year": mountCurrencyFinalYear,
  "bangalore-deadweight": mountBangaloreDeadweight,
};

export function mountInlinePlots(rootEl) {
  if (!rootEl) return () => {};
  const instances = [];
  rootEl.querySelectorAll("[data-inline-plot]").forEach((host) => {
    const id = host.dataset.inlinePlot;
    const fn = REGISTRY[id];
    if (fn) instances.push(fn(host));
  });
  return () => {
    instances.forEach((inst) => inst && typeof inst.destroy === "function" && inst.destroy());
  };
}
