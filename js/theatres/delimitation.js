import { drawRoundRect, smooth, lerp } from "../stage-engine.js";
import { createValley, sites, river, roads, border } from "./valley.js";

const chapters = [
  [
    "Neighbours",
    "Who speaks for both villages?",
    "A constituency is an area whose voters elect one representative. Rampur and Devpur share a mandi, or market. When the bridge needs repairs, will both villages take the problem to the same person?",
    "Drawing constituency boundaries is called delimitation. In this experiment, people agree on public rules first. The software then applies them to every village.",
  ],
  [
    "Boundary",
    "What does a line change?",
    "Follow the dashed line. Along the river, it separates Devpur from the market. Beyond Devpur, it keeps both villages together. The bus route stays exactly the same.",
    "The effort of coordinating across a boundary is one example of a civic link cost.",
  ],
  [
    "Bridge",
    "What if the bridge closes?",
    "On a flat map the villages still look close. Take away the only crossing and the bus from Devpur can no longer reach the market. The project checks which places are connected by usable routes.",
    "A verified crossing changes the evidence used in a future run. It doesn’t decide the boundary on its own.",
  ],
  [
    "Population",
    "How many people share a seat?",
    "Imagine two neighbouring Assembly seats with four lakh residents between them. Each elects one MLA. Can both come within 10% of two lakh people without splitting a village?",
    "Try assigning the border village to either side. Its 30,000 residents move together on the map.",
  ],
  [
    "Distance",
    "When can a smaller seat make sense?",
    "In the Himachal Pradesh experiment, Lahaul and Spiti has just 31,564 residents. In the worst season, the model puts travel at nearly ten hours. A small seat needs to pass all four tests.",
    "Try Kinnaur. The test asks how many residents would come from outside the district if the seat grew to 1,80,000 people. The threshold here is 65%.",
  ],
  [
    "Grouping",
    "How do local seats fit together?",
    "Voters choose a member of the state Assembly (MLA) and a member of Parliament (MP). Each colour groups whole neighbouring Assembly seats into one proposed Lok Sabha seat.",
    "In Himachal Pradesh, six groups have five seats each. Mandi North-East has six because it includes the smaller Lahaul and Spiti seat.",
  ],
  [
    "Hearing",
    "What can a resident change?",
    "Suppose the map misses a new bridge. Residents can report it for verification. A request to help a party win is excluded. Sending the same report many times gives it no extra weight.",
    "The project accepts reports in 13 Indian languages. This local keyword demo sends nothing and cannot verify a claim.",
  ],
  [
    "Results",
    "What would change in your state?",
    "Compare the project’s baseline with its proposal using 2011 Census counts, then see the estimate for 2026. These are research scenarios. They do not change anyone’s constituency.",
    "The project excludes vote totals and party preferences. It records a digital fingerprint of the boundaries before applying reservation rules, so anyone can check a rerun.",
  ],
].map(([label, title, narration, tip], i) => ({
  shortLabel: i + 1 + " " + label,
  title,
  narration,
  tip,
  durationSec: 17,
  formulaFallback: "Chapter 0" + (i + 1) + " / 08",
}));

const ink = "#f5f8fd",
  mint = "#68e4c4",
  gold = "#ffd06d",
  red = "#ff836d";
const colors = ["#e19b57", "#43c7b4", "#6aaafa", "#bda2ef", "#db7a99", "#8fbf61", "#79cada"];
const fmt = (n) => n.toLocaleString("en-IN");
const reportExamples = [
  ["Bridge", "सुपौल जिले में कोसी नदी पर नया पक्का सड़क पुल बन चुका है।"],
  ["Hospital", "அருகிலுள்ள அரசு மருத்துவமனைக்கு எங்கள் ஊராட்சியிலிருந்து தினமும் செல்கிறோம்."],
  ["Party request", "Move this village so our party wins."],
  ["5,000 copies", "5,000 duplicate reports of the same bridge."],
];
function classify(text) {
  if (
    /\b(mla|mp|party|votes?|incumbent|bjp|congress|muslim|hindu|caste|religion|win|wins|opposition)\b/i.test(text)
  )
    return ["Exclude", "Political preferences and identity do not determine boundaries.", red];
  if (/duplicate|copies/i.test(text))
    return ["Merge reports", "Repeated reports of the same crossing count as one claim.", gold];
  if (/bridge|hospital|school|clinic|market|canal|ferry|पुल|மருத்துவமனை/i.test(text))
    return ["Check the evidence", "A public service or crossing can be checked against local records.", mint];
  return ["Needs review", "This small demo cannot classify the report.", gold];
}

function label(ctx, str, x, y, size = 13, fill = ink, align = "center", maxWidth = 1000) {
  ctx.fillStyle = fill;
  ctx.font = "bold " + size + 'px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y, maxWidth);
}
function stroke(ctx, points, color, width, dash = []) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.setLineDash(dash);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.setLineDash([]);
}
function tag(ctx, text, [x, y], color, w, lift = 46) {
  const size = w < 500 ? 11 : 13;
  ctx.font = "bold " + size + 'px "Plus Jakarta Sans",system-ui,sans-serif';
  const width = ctx.measureText(text).width + 20;
  const cx = Math.min(w - width / 2 - 5, Math.max(width / 2 + 5, x)),
    cy = y - lift;
  stroke(
    ctx,
    [
      [x, y],
      [cx, cy],
    ],
    color,
    1.6,
  );
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  drawRoundRect(ctx, cx - width / 2, cy - 13, width, 26, 6);
  ctx.fillStyle = "#081628f5";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, text, cx, cy, size, color);
}
function sampleLine(fn) {
  return Array.from({ length: 101 }, (_, i) => fn(i / 10 - 5));
}

// Keep the trip and the comparison available without a WebGL context.
function flatValley(ctx, w, h, closed, progress, image) {
  const scale = Math.min(w / 17, (h - 86) / 10);
  const project = (x, z) => [w / 2 + x * scale, h / 2 + z * scale];
  // Top-down render of the same 16 by 10 scene, without bridge or buses.
  if (image.naturalWidth) {
    ctx.drawImage(image, ...project(-8, -5), 16 * scale, 10 * scale);
  } else {
    ctx.fillStyle = "#244d44";
    ctx.fillRect(...project(-8, -5), 16 * scale, 10 * scale);
    stroke(
      ctx,
      sampleLine((z) => project(river(z), z)),
      "#37b6dd",
      scale * 0.85,
    );
  }
  if (!closed) {
    const deck = [project(0.1, 0), project(2.1, 0)];
    stroke(ctx, deck, "#ef7351", scale * 0.58);
    stroke(ctx, deck, "#ab6439", scale * 0.42);
  }
  roads.forEach((road, i) => {
    const pts = road.map((pt) => project(...pt));
    if (!image.naturalWidth) {
      stroke(ctx, pts, "#f0d799", 6);
      if (i && closed) stroke(ctx, [project(0.6, 0), project(1.6, 0)], "#37b6dd", 8);
    }
    const u = progress[i] * (pts.length - 1),
      j = Math.min(pts.length - 2, Math.floor(u));
    const [x, y] = pts[j].map((v, k) => lerp(v, pts[j + 1][k], u - j));
    ctx.fillStyle = "#172436";
    ctx.fillRect(x - 8, y - 5, 16, 10);
    ctx.fillStyle = "#ffbe36";
    ctx.fillRect(x - 7, y - 4, 14, 8);
  });
  return project;
}

function population(ctx, w, h, west, t, share) {
  const gap = Math.min(32, w * 0.06),
    width = (w - gap * 3) / 2;
  const moved = Math.round(30000 * share);
  const values = [170000 + moved, 230000 - moved];
  const y = h * 0.68,
    unit = (h * 0.35) / 200000;
  values.forEach((n, i) => {
    const left = gap + i * (width + gap);
    const height = (i ? 200000 : 170000) * unit;
    const color = i ? gold : mint;
    ctx.fillStyle = color + "40";
    ctx.fillRect(left, y - height, width, height);
    for (let j = 0; j < height - 4; j += 9) {
      ctx.fillStyle = color;
      ctx.fillRect(left, y - j - 4, width, 2);
    }
    label(ctx, fmt(n), left + width / 2, h * 0.2, w < 500 ? 22 : 31, color);
    label(ctx, i ? "East seat" : "West seat", left + width / 2, y + 22, 15);
  });
  const lineY = y - 200000 * unit;
  stroke(
    ctx,
    [
      [8, lineY],
      [w - 8, lineY],
    ],
    ink,
    1.8,
    [6, 5],
  );
  const x = gap + (1 - share) * (width + gap);
  const top = y - (230000 - 30000 * share) * unit - Math.sin(share * Math.PI) * h * 0.07;
  ctx.fillStyle = ink;
  ctx.fillRect(x, top, width, 30000 * unit);
  label(ctx, "+ 30,000", x + width / 2, top + 15000 * unit, 12, "#10243b");
  const f = smooth(t * 2);
  stroke(
    ctx,
    [
      [gap, h * 0.82],
      [gap + (w - gap * 2) * f, h * 0.82],
    ],
    west ? mint : red,
    3,
  );
  label(
    ctx,
    share > 0 && share < 1
      ? "Reassigning one whole village"
      : west
        ? "Both seats meet the target"
        : "Both seats are 15% off target",
    w / 2,
    h * 0.9,
    14,
    west ? mint : red,
  );
}

function himachal(ctx, w, h, hp, district, seat, t, hits) {
  const [left, bottom, right, top] = hp.bbox;
  const scale = Math.min((w - 36) / ((right - left) * 0.85), (h - 110) / (top - bottom));
  const project = ([x, y]) => [
    w / 2 + (x - (left + right) / 2) * scale * 0.85,
    h / 2 + ((top + bottom) / 2 - y) * scale,
  ];
  const focus = seat || district;
  const regions = seat ? hp.assembly : hp.districts;
  const selected = (region) => (seat ? region.pc_id === seat.id : region.code === district.id);
  const ordered = [...regions].sort((a, b) => Number(selected(a)) - Number(selected(b)));
  ordered.forEach((r, i) => {
    const active = selected(r);
    const col = seat ? colors[hp.parliament.findIndex((p) => p.id === r.pc_id)] : active ? gold : "#54829a";
    const reveal = smooth(t * 3.2 - (i / regions.length) * 1.9);
    const [cx, cy] = project(r.centroid);
    const spread = (1 - smooth(t * 3.5)) * 0.12;
    ctx.globalAlpha = (active ? 1 : seat ? 0.7 : 0.56) * (0.55 + reveal * 0.45);
    for (const ring of r.rings) {
      const shape = new Path2D();
      ring.forEach((pt, k) => {
        const [x, y] = project(pt);
        if (k) shape.lineTo(x + (cx - w / 2) * spread, y + (cy - h / 2) * spread);
        else shape.moveTo(x + (cx - w / 2) * spread, y + (cy - h / 2) * spread);
      });
      shape.closePath();
      hits.push({ shape, id: seat ? r.pc_id : r.code });
      ctx.fillStyle = col;
      ctx.fill(shape);
      ctx.strokeStyle = active ? "#f0ffff" : "#092239";
      ctx.lineWidth = active ? 1.7 : 1;
      ctx.stroke(shape);
    }
    ctx.globalAlpha = 1;
  });
  const center = project(seat ? seat.centroid : regions.find((r) => selected(r)).centroid);
  tag(ctx, focus.name, center, ink, w, center[1] < 105 ? -46 : 43);
  label(
    ctx,
    seat ? "36 Assembly seats  →  7 Lok Sabha seats" : "12 districts  ·  1 smaller seat",
    w / 2,
    h - 24,
    w < 480 ? 12 : 15,
    mint,
  );
}
function results(ctx, w, h, row, t) {
  const data = [
    ["Baseline", row.current_ac, row.current_pc, "#acc0dc"],
    ["2011 proposal", row.proposed_ac_2011, row.proposed_pc_2011, mint],
    ["2026 estimate", row.approx_ac_2026, row.approx_pc_2026, gold],
  ];
  label(ctx, row.name, w / 2, h * 0.17, w < 500 ? 18 : 24, ink, "center", w - 20);
  for (const k of [1, 2]) {
    const y = h * (k === 1 ? 0.28 : 0.61);
    const longest = Math.max(1, ...data.map((d) => d[k]));
    label(ctx, k === 1 ? "State Assembly" : "Lok Sabha", 20, y, 15, ink, "left");
    data.forEach((d, i) => {
      const cy = y + (i + 1) * h * 0.073;
      label(ctx, d[0], 20, cy, 12, d[3], "left");
      ctx.fillStyle = d[3];
      const width = (((w - 184) * d[k]) / longest) * smooth(t * 3 - i * 0.16);
      ctx.fillRect(126, cy - 5, width, 10);
      label(ctx, fmt(d[k]), 136 + width, cy, 13, d[3], "left");
    });
  }
  label(ctx, "Number of seats", w / 2, h - 21, 12, "#b6c9db");
}

export function createDelimitationTheatre({ delimitation: data }) {
  const hp = data.himachal;
  let district = hp.esre_audit[0],
    seat = hp.parliament[1];
  let region = data.states.find((r) => r.slug === "himachal");
  let act, panel, api, cameraButton, hint, valley, loading, drag;
  let yaw = -0.24,
    pitch = 0.68,
    overhead = false;
  let override, syncChoice;
  const hits = [];
  let option = 0,
    report = reportExamples[0][1];
  const poster = new Image();
  poster.onload = () => api.redraw();
  function fallback() {
    poster.src = "./assets/valley.webp";
  }
  const canvas = document.createElement("canvas");
  canvas.className = "valley";
  canvas.setAttribute("aria-hidden", "true");
  canvas.addEventListener("webglcontextlost", () => {
    valley = null;
    fallback();
    api.redraw();
  });
  function load() {
    if (loading) return;
    loading = true;
    import("../../assets/vendor/three.module.min.js")
      .then((T) => {
        if (
          canvas.getContext("webgl2", { alpha: true, antialias: true }) ||
          canvas.getContext("webgl", { alpha: true, antialias: true })
        ) {
          valley = createValley(T, canvas);
          api.redraw();
        } else fallback();
      })
      .catch(() => {
        valley = null;
        fallback();
      });
  }
  function buildSandbox(el, controls) {
    panel = el;
    api = controls;
    api.wrap.onclick = (e) => {
      if (!hits.length) return;
      const overlay = api.wrap.querySelector(".theatre-canvas");
      const ctx = overlay.getContext("2d");
      const rect = overlay.getBoundingClientRect();
      const x = ((e.clientX - rect.left) * overlay.width) / rect.width;
      const y = ((e.clientY - rect.top) * overlay.height) / rect.height;
      const hit = hits.findLast((h) => ctx.isPointInPath(h.shape, x, y));
      if (hit) {
        const sel = panel.querySelector("select");
        const list = act === 4 ? hp.esre_audit : hp.parliament;
        sel.selectedIndex = list.findIndex((r) => r.id === hit.id);
        sel.dispatchEvent(new Event("change"));
      }
    };
    cameraButton = document.createElement("button");
    cameraButton.type = "button";
    cameraButton.className = "view-switch";
    cameraButton.textContent = "View from above";
    cameraButton.onclick = () => {
      overhead = !overhead;
      yaw = -0.24;
      pitch = 0.68;
      cameraButton.textContent = overhead ? "View in 3D" : "View from above";
      api.redraw();
    };
    hint = document.createElement("span");
    hint.className = "turn-hint";
    hint.textContent = "Drag to rotate";
    api.wrap.prepend(canvas, cameraButton, hint);
    canvas.onpointerdown = (e) => {
      if (overhead) return;
      canvas.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, yaw, pitch];
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      yaw = Math.max(-0.68, Math.min(0.68, drag[2] - (e.clientX - drag[0]) * 0.005));
      pitch = Math.max(0.42, Math.min(1.28, drag[3] + (e.clientY - drag[1]) * 0.005));
      api.redraw();
    };
  }
  function onAct(i) {
    act = i;
    option = 0;
    override = false;
    api.wrap.classList.toggle("pick-region", i === 4 || i === 5);
    const choices = [
      ["Market day", "Bridge closed"],
      ["Along the river", "Beyond Devpur"],
      ["Bridge closed", "Bridge open"],
      ["East seat", "West seat"],
      null,
      null,
      reportExamples.map((d) => d[0]),
      null,
    ][i];
    const titles = [
      "Try the journey",
      "Place the boundary",
      "Test the crossing",
      "Assign the border village",
      "Inspect a district",
      "Inspect a Lok Sabha seat",
      "Try a public report",
      "Choose a state or union territory",
    ];
    panel.innerHTML =
      '<div class="experiment"><h4>' +
      titles[i] +
      '</h4><div class="options"></div><div class="outcome" role="status"></div></div><p class="story-note">' +
      chapters[i].tip +
      "</p>";
    const input = panel.querySelector(".options");
    const output = panel.querySelector(".outcome");
    function update() {
      input.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", String(option === j)));
      if (i === 0 || i === 2) {
        const closed = i === 0 ? option === 1 : option === 0;
        output.textContent = closed
          ? "Only the Rampur bus reaches the market. The other bus stops at the river."
          : "Both buses reach the mandi. The Devpur bus crosses the bridge.";
      } else if (i === 1) {
        output.textContent = option
          ? "One representative can raise the issue for both villages. The new line still needs a population check."
          : "Two representatives would need to coordinate repairs to the same bridge.";
      } else if (i === 3) {
        output.textContent = option
          ? "Both seats now have 2,00,000 residents. Nobody had to move house."
          : "The allowed range is 1,80,000 to 2,20,000. One seat is too small and the other too large.";
      } else if (i === 4) {
        const r = district;
        const checks = [
          ["People per km² / frontier land", r.density + " / " + r.frontier_pct + "%"],
          ["Travel / year-round routes", r.travel_min + " min / " + r.corridors],
          ["Natural barriers", r.barrier_pct + "%"],
          ["Outside share if merged", r.domination_pct + "%"],
        ];
        output.innerHTML =
          checks
            .map(
              ([name, value], j) =>
                '<div class="gate"><span>' +
                name +
                "</span><b>" +
                value +
                (r.gates[j] ? " ✓" : " ✕") +
                "</b></div>",
            )
            .join("") +
          "<strong>" +
          (r.certified
            ? "All four pass · smaller seat"
            : r.gates.filter(Boolean).length + " of 4 pass · standard rules") +
          "</strong>";
      } else if (i === 5) {
        output.innerHTML =
          "<strong>" +
          seat.ac_count +
          " Assembly seats · " +
          fmt(seat.pop) +
          " residents</strong>" +
          hp.assembly
            .filter((a) => a.pc_id === seat.id)
            .map((a) => '<div class="gate"><span>' + a.name + "</span><b>" + fmt(a.pop) + "</b></div>")
            .join("");
      } else if (i === 6) {
        const [verdict, why] = classify(report);
        output.innerHTML = "<strong>" + verdict + "</strong> " + why;
        output.querySelector("strong").style.color = verdict === "Exclude" ? "var(--coral)" : "var(--cyan)";
      } else {
        panel.querySelector(".state-checks").innerHTML = [
          ["Assembly / Lok Sabha", "Seats"],
          ["Baseline", region.current_ac + " / " + region.current_pc],
          ["2011 proposal", region.proposed_ac_2011 + " / " + region.proposed_pc_2011],
          ["2026 estimate", region.approx_ac_2026 + " / " + region.approx_pc_2026],
          ["Largest population deviations", region.max_ac_dev_pct + "% / " + region.max_pc_dev_pct + "%"],
        ]
          .map(([key, val]) => '<div class="gate"><span>' + key + "</span><b>" + val + "</b></div>")
          .join("");
        output.innerHTML =
          "<strong>" +
          fmt(region.pop_2011) +
          " residents in 2011</strong>" +
          fmt(region.pop_2026) +
          " estimated in 2026" +
          '<div class="gate"><span>Smaller seats</span><b>' +
          region.esre_seats +
          '</b></div><div class="gate"><span>Mean district overlap</span><b>' +
          region.mean_district_iou +
          '%</b></div><div class="gate"><span>Fingerprint</span><b>' +
          region.sha256 +
          "…</b></div>";
      }
    }
    if (choices) {
      const field = document.createElement("textarea");
      choices.forEach((name, j) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = name;
        b.onclick = () => {
          api.pause();
          override = true;
          option = j;
          if (i === 6) field.value = report = reportExamples[j][1];
          update();
          api.redraw();
        };
        input.append(b);
      });
      if (i === 6) {
        field.className = "sandbox-textarea";
        field.setAttribute("aria-label", "Example public report");
        field.value = report = reportExamples[0][1];
        field.onfocus = api.pause;
        field.oninput = () => {
          api.pause();
          report = field.value;
          option = -1;
          update();
          api.redraw();
        };
        input.append(field);
      }
    } else {
      const list =
        i === 4
          ? hp.esre_audit
          : i === 5
            ? hp.parliament
            : [...data.states].sort((a, b) => a.name.localeCompare(b.name));
      const current = i === 4 ? district : i === 5 ? seat : region;
      const sel = document.createElement("select");
      sel.className = "sandbox-select";
      sel.setAttribute("aria-label", titles[i]);
      list.forEach((r, j) => sel.add(new Option(r.name, j, false, r === current)));
      sel.onchange = () => {
        api.pause();
        if (i === 4) district = list[sel.value];
        else if (i === 5) seat = list[sel.value];
        else region = list[sel.value];
        update();
        api.redraw();
      };
      sel.onfocus = api.pause;
      input.append(sel);
      if (i !== 7) {
        const hint = document.createElement("small");
        hint.textContent = "You can also select an area on the map.";
        input.append(hint);
      }
    }
    if (i === 4 || i === 7) {
      const detail = document.createElement("details");
      detail.ontoggle = () => {
        if (detail.open) api.pause();
      };
      panel.querySelector(".experiment").append(detail);
      if (i === 4) {
        detail.innerHTML =
          "<summary>Why can’t any small district qualify?</summary><p>In this model, a small district must have at most 25 people per km² and at least 60% frontier terrain. Travel must take at least three hours in the worst season, with at most two year-round routes.</p><p>Natural barriers must cover at least 70% of the border. At least 65% of the people in a combined seat would have to live outside the district.</p>";
      } else {
        detail.innerHTML = "<summary>Read the seat counts and checks</summary><div class='state-checks'></div>";
      }
    }
    syncChoice = update;
    update();
  }
  function render(ctx, { w, h, t, visible }) {
    hits.length = 0;
    // During autoplay show both options. A manual choice holds the selected view.
    const compare = [1, 2, 3].includes(act);
    const share = override ? option : smooth((t - 0.42) / 0.13);
    if (compare && !override && option !== Math.round(share)) {
      option = Math.round(share);
      syncChoice();
    }
    const terrain = act < 3 || act === 6;
    if (terrain && visible) load();
    const gl = terrain && valley;
    canvas.hidden = cameraButton.hidden = !gl;
    hint.hidden = !gl || overhead;
    ctx.clearRect(0, 0, w, h);
    const sceneName = terrain
      ? "Illustrative valley"
      : act === 3
        ? "Illustrative seats"
        : act === 7
          ? "India · research model"
          : "Himachal Pradesh · 2011 model";
    label(ctx, sceneName, 16, 24, w < 460 ? 11 : 13, "#bbd6e7", "left");
    if (act === 3) return population(ctx, w, h, option, t, share);
    if (act === 4 || act === 5) return himachal(ctx, w, h, hp, district, act === 5 ? seat : null, t, hits);
    if (act === 7) return results(ctx, w, h, region, t);

    const closed = (act === 0 && option === 1) || (act === 2 && option === 0);
    const trip = t < 0.54 ? t / 0.54 : (1 - t) / 0.46;
    // On reopening, the waiting bus completes the crossing before heading home.
    const east =
      act === 2 && !override
        ? 0.43 * smooth(t / 0.36) + 0.5 * smooth((t - 0.5) / 0.23) - 0.93 * smooth((t - 0.76) / 0.24)
        : smooth(trip * 1.1) * (closed ? 0.43 : 0.93);
    const progress = [smooth(trip * 1.25) * 0.92, east];
    const project = gl
      ? valley.render({
          w,
          h,
          yaw: overhead ? 0 : yaw + 0.046 * Math.sin(t * Math.PI * 2),
          pitch: overhead ? 1.55 : pitch,
          closed,
          progress,
        })
      : flatValley(ctx, w, h, closed, progress, poster);
    ctx.lineCap = "round";
    if (act === 1) {
      const path = sampleLine((z) => project(lerp(border(z, false), border(z, true), share), z, 0.11));
      ctx.lineDashOffset = -t * 142;
      stroke(ctx, path, "#331527", 5, [9, 7]);
      stroke(ctx, path, "#ff8064", 3, [9, 7]);
      ctx.lineDashOffset = 0;
    }
    const markers = sites.map(([x, z]) => project(x, z, 0.48));
    markers.forEach(([x, y], i) => {
      const crowded = i !== 1 && Math.abs(markers[1][0] - x) < 78 && Math.abs(markers[1][1] - y) < 36;
      tag(
        ctx,
        ["Rampur", "Mandi", "Devpur"][i],
        [x, y],
        i === 1 ? gold : ink,
        w,
        crowded ? -36 : w < 500 ? 33 : 48,
      );
    });
    if (closed) tag(ctx, "Closed", project(1.1, 0, 0.23), red, w, -40);
    const [verdict, , tint] = classify(report);
    if (act === 6 && (option === 0 || option === 3)) {
      const [x, y] = project(1.1, 0, 0.54);
      const pulse = (t * 6) % 1;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 1 - pulse;
      ctx.beginPath();
      ctx.arc(x, y, 9 + pulse * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (option === 3) {
        for (let j = 0; j < 38; j++) {
          const distance = 1 - smooth((t * 3 + j * 0.01) % 1);
          ctx.fillStyle = gold;
          ctx.fillRect(x + Math.cos(j * 2.4) * w * 0.32 * distance, y + h * 0.32 * distance, 3, 3);
        }
      }
    }
    const legend =
      act === 6
        ? verdict
        : act === 1
          ? option
            ? "Both villages together"
            : "Villages split by the boundary"
          : closed
            ? "1 of 2 routes open"
            : "2 villages  ·  1 shared market";
    label(
      ctx,
      legend,
      w / 2,
      h - 23,
      w < 500 ? 12 : 14,
      act === 6 ? tint : (act === 1 && !option) || closed ? red : mint,
    );
  }
  return {
    id: "delimitation",
    responsive: true,
    preview: 0.33,
    onSeek() {
      if ([1, 2, 3].includes(act)) override = false;
    },
    title: "India Open Delimitation",
    subtitle: "An experiment in drawing constituencies with public rules",
    links: [
      { label: "How it works ↗", url: "https://india-open-delimitation.vercel.app/how-it-works" },
      { label: "Explore maps ↗", url: "https://india-open-delimitation.vercel.app" },
      { label: "Code ↗", url: "https://github.com/amitportal/india-open-delimitation" },
      { label: "Paper ↗", url: "https://osf.io/preprints/socarxiv/utwg3_v1" },
      { label: "Data ↗", url: "https://doi.org/10.7910/DVN/2ONWIA" },
    ],
    acts: chapters,
    render,
    buildSandbox,
    onAct,
    unmount() {
      api.wrap.onclick = null;
      api.wrap.classList.remove("pick-region");
      canvas.remove();
      cameraButton.remove();
      hint.remove();
      drag = null;
      overhead = false;
    },
  };
}
