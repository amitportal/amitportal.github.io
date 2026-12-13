import { beginStage3D, onPortfolio3DReady, pickCachedGIS } from "../portfolio-3d.js";
import { drawRoundRect, lerp, smooth } from "../stage-engine.js";
import { border, river, roads, sites, viewer } from "./valley.js";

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

function population(ctx, w, h, west, t, share, yaw, pitch, overhead) {
  const moved = Math.round(30000 * share);
  const values = [170000 + moved, 230000 - moved];
  const stage = beginStage3D(ctx, w, h, {
    yaw: overhead ? 0 : yaw * 0.8 - 0.16,
    pitch: overhead ? 1.48 : Math.max(0.32, Math.min(1.1, pitch * 0.72)),
    dist: 12.2,
    target: [0, 1.05, 0],
    fov: 35,
  });
  stage.floorGrid(8.6, 5.2, 0, "#78daff", 8);

  const unit = 2.5 / 200000;
  const targetH = 200000 * unit;
  // Translucent 2,00,000 parity reference plane
  stage.sheet3D(0, targetH, 0, 7.6, 3.8, ink, { opacity: 0.12 });
  stage.line3D([[-3.8, targetH, 1.9], [3.8, targetH, 1.9]], ink + "cc", 1.8, [6, 5]);
  stage.line3D([[-3.8, targetH, -1.9], [3.8, targetH, -1.9]], ink + "55", 1.2, [4, 4]);

  // West base (170k) & East base (200k) 3D towers
  const westBaseH = 170000 * unit;
  const eastBaseH = 200000 * unit;
  stage.box3D(-2.0, westBaseH * 0.5, 0, 2.1, westBaseH, 2.0, mint);
  stage.box3D(2.0, eastBaseH * 0.5, 0, 2.1, eastBaseH, 2.0, gold);

  // Whole 30,000-resident border village 3D block lifting and gliding intact from East (+2) to West (-2)
  const vx = lerp(2.0, -2.0, share);
  const blockH = 30000 * unit;
  const baseAt = lerp(eastBaseH, westBaseH, share);
  const liftArc = Math.sin(share * Math.PI) * 1.15;
  const vy = baseAt + blockH * 0.5 + liftArc;
  stage.box3D(vx, vy, 0, 2.04, blockH, 1.94, ink, { emissive: "#ffffff", emissiveIntensity: 0.18 });

  const res = stage.flush();
  const [wx, wy] = res.project(-2.0, Math.max(westBaseH, values[0] * unit) + 0.55, 0);
  const [ex, ey] = res.project(2.0, Math.max(eastBaseH, values[1] * unit) + 0.55, 0);
  const [wbx, wby] = res.project(-2.0, -0.1, 1.45);
  const [ebx, eby] = res.project(2.0, -0.1, 1.45);
  const [vx2, vy2] = res.project(vx, vy + blockH * 0.5 + 0.16, 0);
  label(ctx, fmt(values[0]), wx, Math.max(44, wy), w < 500 ? 18 : 25, mint);
  label(ctx, fmt(values[1]), ex, Math.max(44, ey), w < 500 ? 18 : 25, gold);
  label(ctx, "West seat", wbx, Math.min(h - 46, wby), 13.5, ink);
  label(ctx, "East seat", ebx, Math.min(h - 46, eby), 13.5, ink);
  label(ctx, "+ 30,000 village", vx2, Math.max(28, vy2), 11.5, ink);
  label(
    ctx,
    share > 0 && share < 1
      ? "Reassigning one whole village"
      : west
        ? "Both seats meet the 2,00,000 target"
        : "Both seats are 15% off target",
    w / 2,
    h - 22,
    13.5,
    west ? mint : red,
  );
}

function himachal(ctx, w, h, hp, district, seat, t, hits, yaw, pitch, overhead) {
  const focus = seat || district;
  const regions = seat ? hp.assembly : hp.districts;
  const selected = (region) => (seat ? region.pc_id === seat.id : region.code === district.id);
  const esreById = new Map(hp.esre_audit.map((r) => [r.id, r]));
  const cacheKey = seat ? "lab:hp:assembly" : "lab:hp:districts";

  const stage = beginStage3D(ctx, w, h, {
    yaw: overhead ? 0 : yaw * 0.9 - 0.12,
    pitch: overhead ? 1.52 : Math.max(0.36, Math.min(1.4, pitch)),
    dist: 14.5,
    target: [0, 0.35, 0],
    fov: 35,
  });
  stage.floorGrid(11.4, 9.8, -0.03, "#6fc4ea", 10);

  const reveal = 0.25 + 0.75 * smooth(t * 2.4);
  const centers = stage.extrudeGIS(
    cacheKey,
    regions,
    hp.bbox,
    (r) => {
      const active = selected(r);
      if (seat) {
        const pcIdx = Math.max(0, hp.parliament.findIndex((p) => p.id === r.pc_id));
        const popScale = Math.max(0.2, Math.min(1.0, (r.pop || 180000) / 225000));
        return {
          height: (r.is_esre ? 1.5 : 0.28 + popScale * 0.78) * reveal + (active ? 0.34 : 0),
          baseY: active ? 0.14 : 0,
          color: colors[pcIdx % colors.length],
          active,
          opacity: active ? 1 : 0.84,
        };
      }
      const audit = esreById.get(r.code);
      const barrierH = audit ? 0.22 + (audit.barrier_pct / 100) * 1.45 + (audit.certified ? 0.42 : 0) : 0.45;
      return {
        height: barrierH * reveal + (active ? 0.22 : 0),
        baseY: active ? 0.1 : 0,
        color: audit?.certified ? mint : active ? gold : "#4b7b95",
        active,
        opacity: active ? 1 : 0.85,
      };
    },
    10.0,
  );
  const res = stage.flush();

  const focusId = seat ? regions.find((r) => r.pc_id === seat.id)?.id : district.id;
  const focusCenter = centers.get(focusId);
  if (focusCenter) {
    const pt = res.project(focusCenter[0], focusCenter[1] + 0.12, focusCenter[2]);
    tag(ctx, focus.name, [pt[0], pt[1]], ink, w, pt[1] < 100 ? -42 : 42);
  }
  label(
    ctx,
    seat ? "36 Assembly seats  →  7 Lok Sabha seats (3D GIS)" : "12 districts  ·  Himalayan isolation & ESRE relief",
    w / 2,
    h - 22,
    w < 480 ? 11.5 : 14,
    mint,
  );
}

function results(ctx, w, h, row, t, yaw, pitch, overhead) {
  const data = [
    ["Baseline", row.current_ac, row.current_pc, "#acc0dc"],
    ["2011 proposal", row.proposed_ac_2011, row.proposed_pc_2011, mint],
    ["2026 estimate", row.approx_ac_2026, row.approx_pc_2026, gold],
  ];
  const stage = beginStage3D(ctx, w, h, {
    yaw: overhead ? 0 : yaw * 0.7 - 0.22,
    pitch: overhead ? 1.48 : Math.max(0.32, Math.min(1.15, pitch * 0.72)),
    dist: 13.0,
    target: [0, 1.0, 0],
    fov: 35,
  });
  stage.floorGrid(9.4, 5.6, 0, "#78daff", 8);

  const maxAc = Math.max(1, ...data.map((d) => d[1]));
  const maxPc = Math.max(1, ...data.map((d) => d[2]));
  const anim = 0.2 + 0.8 * smooth(t * 2.6);

  const acCoords = [];
  const pcCoords = [];
  data.forEach((d, i) => {
    const xAc = -3.3 + i * 1.12;
    const hAc = Math.max(0.22, (d[1] / maxAc) * 2.85 * anim);
    stage.box3D(xAc, hAc * 0.5, 0, 0.78, hAc, 1.05, d[3]);
    acCoords.push([xAc, hAc, d[1], d[3], d[0]]);

    const xPc = 1.05 + i * 1.12;
    const hPc = Math.max(0.22, (d[2] / maxPc) * 2.85 * anim);
    stage.box3D(xPc, hPc * 0.5, 0, 0.78, hPc, 1.05, d[3]);
    pcCoords.push([xPc, hPc, d[2], d[3], d[0]]);
  });

  const res = stage.flush();
  label(ctx, row.name, w / 2, 34, w < 500 ? 17 : 22, ink, "center", w - 24);
  for (const [x, ht, val, col] of [...acCoords, ...pcCoords]) {
    const [sx, sy] = res.project(x, ht + 0.25, 0);
    label(ctx, fmt(val), sx, Math.max(52, sy), w < 460 ? 10.5 : 12.5, col);
  }
  const [acLx, acLy] = res.project(-2.18, 0, 1.45);
  const [pcLx, pcLy] = res.project(2.17, 0, 1.45);
  label(ctx, "State Assembly", acLx, Math.min(h - 42, acLy), 13, ink);
  label(ctx, "Lok Sabha", pcLx, Math.min(h - 42, pcLy), 13, ink);
  label(ctx, "Grey = Baseline  ·  Mint = 2011 Proposal  ·  Gold = 2026 Estimate", w / 2, h - 18, w < 480 ? 10 : 12, "#b6c9db");
}

export function createDelimitationTheatre({ delimitation: data }) {
  const hp = data.himachal;
  let district = hp.esre_audit[0],
    seat = hp.parliament[1];
  let region = data.states.find((r) => r.slug === "himachal");
  let act, panel, api, cameraButton, hint, drag;
  let yaw = -0.24,
    pitch = 0.68,
    overhead = false;
  let override, syncChoice;
  const hits = [];
  let option = 0,
    report = reportExamples[0][1];
  const { canvas, poster } = viewer;
  let unsub3d = null;
  let dragMoved = false;
  function buildSandbox(el, controls) {
    panel = el;
    api = controls;
    viewer.mount(api);
    unsub3d = onPortfolio3DReady(() => api.redraw());
    api.wrap.onclick = (e) => {
      if (dragMoved || (act !== 4 && act !== 5)) return;
      const rect = api.wrap.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const cacheKey = act === 4 ? "lab:hp:districts" : "lab:hp:assembly";
      let hitId = pickCachedGIS(cacheKey, px, py);
      if (hitId && act === 5) {
        const acObj = hp.assembly.find((a) => a.id === hitId);
        hitId = acObj ? acObj.pc_id : null;
      }
      if (hitId) {
        const sel = panel.querySelector("select");
        const list = act === 4 ? hp.esre_audit : hp.parliament;
        const idx = list.findIndex((r) => r.id === hitId);
        if (sel && idx >= 0) {
          sel.selectedIndex = idx;
          sel.dispatchEvent(new Event("change"));
        }
      }
    };
    cameraButton = document.createElement("button");
    cameraButton.type = "button";
    cameraButton.className = "view-switch";
    cameraButton.textContent = "View from above";
    cameraButton.onclick = (e) => {
      e.stopPropagation();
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
    const startDrag = (e) => {
      if (e.target === cameraButton) return;
      dragMoved = false;
      if (overhead) return;
      drag = [e.clientX, e.clientY, yaw, pitch];
    };
    const moveDrag = (e) => {
      if (!drag) return;
      if (Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 4) dragMoved = true;
      if (!dragMoved) return;
      yaw = Math.max(-0.95, Math.min(0.95, drag[2] - (e.clientX - drag[0]) * 0.0055));
      pitch = Math.max(0.35, Math.min(1.38, drag[3] + (e.clientY - drag[1]) * 0.0055));
      api.redraw();
    };
    const endDrag = () => {
      drag = null;
    };
    api.wrap.onpointerdown = startDrag;
    api.wrap.onpointermove = moveDrag;
    api.wrap.onpointerup = endDrag;
    api.wrap.onpointercancel = endDrag;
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
    if (terrain && visible) viewer.load();
    const gl = terrain && viewer.scene;
    canvas.hidden = !gl;
    cameraButton.hidden = terrain && !gl;
    hint.hidden = (terrain && !gl) || overhead;
    ctx.clearRect(0, 0, w, h);
    const sceneName = terrain
      ? "Illustrative valley"
      : act === 3
        ? "Illustrative seats"
        : act === 7
          ? "India · research model"
          : "Himachal Pradesh · 2011 model";
    label(ctx, sceneName, 16, 24, w < 460 ? 11 : 13, "#bbd6e7", "left");
    if (act === 3) return population(ctx, w, h, option, t, share, yaw, pitch, overhead);
    if (act === 4 || act === 5) return himachal(ctx, w, h, hp, district, act === 5 ? seat : null, t, hits, yaw, pitch, overhead);
    if (act === 7) return results(ctx, w, h, region, t, yaw, pitch, overhead);

    const closed = (act === 0 && option === 1) || (act === 2 && option === 0);
    const trip = t < 0.54 ? t / 0.54 : (1 - t) / 0.46;
    // On reopening, the waiting bus completes the crossing before heading home.
    const east =
      act === 2 && !override
        ? 0.43 * smooth(t / 0.36) + 0.5 * smooth((t - 0.5) / 0.23) - 0.93 * smooth((t - 0.76) / 0.24)
        : smooth(trip * 1.1) * (closed ? 0.43 : 0.93);
    const progress = [smooth(trip * 1.25) * 0.92, east];
    const project = gl
      ? gl.render({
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
      { label: "Himachal 3D map ↓", url: "#himachal" },
      { label: "Related essays ↓", url: "#library-workbench" },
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
      if (unsub3d) {
        unsub3d();
        unsub3d = null;
      }
      api.wrap.onclick = null;
      api.wrap.onpointerdown = api.wrap.onpointermove = api.wrap.onpointerup = api.wrap.onpointercancel = null;
      api.wrap.classList.remove("pick-region");
      canvas.remove();
      cameraButton.remove();
      hint.remove();
      drag = null;
      overhead = false;
    },
  };
}
