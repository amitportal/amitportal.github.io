import { lerp } from "./stage-engine.js";
import { text, box, line, dot, ink, dim, blue, gold, mint, purple, red, fmt } from "./theatres/story.js";

const tau = Math.PI * 2;
const orbit = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
function scene(c, w, h) {
  const gradient = c.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.5, w * 0.72);
  gradient.addColorStop(0, "#18384b");
  gradient.addColorStop(1, "#071427");
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  for (let x = 9; x < w; x += 18) for (let y = 9; y < h; y += 18) dot(c, x, y, 0.8, "#b3e2ff20");
}
function polygon(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

// The four plates carry terrain, a network, a town and a circle of people.
function hero(c, w, h, t) {
  const labels = [
    ["Physics", "What limits us?"],
    ["Mind", "What can we grasp?"],
    ["Power", "Who decides?"],
    ["Justice", "Who benefits?"],
  ];
  const colors = [blue, purple, gold, mint],
    r = Math.min(w * 0.27, h * 0.36),
    cx = w * 0.322;
  const a = Math.PI * 0.23 + 0.14 * Math.sin(t * 0.4);
  const project = (x, y, cy, z = 0) => [
    cx + r * (x * Math.cos(a) - y * Math.sin(a)),
    cy + r * 0.29 * (y * Math.cos(a) + x * Math.sin(a)) - z,
  ];
  for (let i = 0; i < 4; i++) {
    const cy = h * (0.84 - i * 0.216),
      col = colors[i];
    const at = (x, y, z) => project(x, y, cy, z);
    const ring = [
      [-0.68, -0.68],
      [0.68, -0.68],
      [0.68, 0.68],
      [-0.68, 0.68],
      [-0.68, -0.68],
    ].map(([x, y]) => at(x, y));
    polygon(
      c,
      ring.map(([x, y]) => [x, y + 6]),
      col + "70",
    );
    polygon(c, ring, "#0b2539");
    polygon(c, ring, col + "26");
    line(c, ring, col, 1.3);
    if (i === 0) {
      for (let k = 0; k <= 16; k++) {
        const u = k * 0.08 - 0.64;
        const path = Array.from({ length: 25 }, (_, j) => {
          const v = j * 0.052 - 0.62;
          const z = r * 0.25 * Math.exp(-6 * (u * u + v * v)) * (1 + 0.45 * Math.sin(v * 6 + t));
          return at(u, v, z);
        });
        line(c, path, col + "be", 1);
      }
    } else if (i === 1) {
      const nodes = Array.from({ length: 9 }, (_, k) => at(...orbit(0, 0, 0.53, (tau * k) / 9 + t * 0.08), 4));
      nodes.forEach((p, k) => {
        line(c, [p, nodes[(k + 3) % 9]], col + "91", 1.2);
        dot(c, ...p, 3 + Math.sin(t * 2 + k), col);
      });
    } else if (i === 2) {
      for (let y = -1; y <= 1; y++)
        for (let x = -1; x <= 1; x++) {
          const height = r * (0.14 + 0.08 * Math.sin(t * 0.8 + x * 2 + y));
          const top = [
            [0, 0],
            [0.19, 0],
            [0.19, 0.19],
            [0, 0.19],
          ].map(([u, v]) => at(x * 0.37 + u - 0.09, y * 0.37 + v - 0.09, height));
          const base = top.map(([x, y]) => [x, y + height]);
          polygon(c, [top[1], top[2], base[2], base[1]], "#cf8835");
          polygon(c, [top[2], top[3], base[3], base[2]], "#98642e");
          polygon(c, top, col);
        }
    } else {
      for (let k = 0; k < 12; k++) {
        const [x, y] = at(...orbit(0, 0, 0.52, (k * tau) / 12 + t * 0.09));
        box(c, x - 3, y - 8, 6, 9, col, 3);
        dot(c, x, y - 12, 3, col);
      }
    }
    if (i !== 3) {
      const pos = (t * 0.32 + i / 3) % 1;
      for (const x of [-0.38, 0.38]) {
        const pt = at(x, -x * 0.5);
        line(c, [pt, [pt[0], pt[1] - h * 0.216]], col + "74", 1, [2, 4]);
        dot(c, pt[0], pt[1] - h * 0.216 * pos, 2.8, ink);
      }
    }
    const x = w * 0.635;
    text(c, labels[i][0], x, cy - 6, w < 400 ? 17 : 22, col, w * 0.35, "left", "serif");
    text(c, labels[i][1], x, cy + 13, w < 400 ? 11 : 13, ink, w * 0.343, "left");
  }
}

function preamble(c, w, h, t, capacity) {
  const cx = w / 2,
    cy = h * 0.52,
    base = h * 0.13;
  const radius = base + (capacity + 1) * h * 0.068;
  for (let i = 0; i < 3; i++) {
    const a = t * 0.22 + (tau * i) / 3;
    const spot = orbit(cx, cy, radius, a);
    line(c, [[cx, cy], spot], [blue, gold, purple][i] + "90", 2);
    dot(c, ...spot, 5, [blue, gold, purple][i]);
  }
  for (const [r, col, width] of [
    [base, red, 1],
    [radius, mint, 2.5],
  ]) {
    c.beginPath();
    c.arc(cx, cy, r, 0, tau);
    c.strokeStyle = col;
    c.lineWidth = width;
    c.stroke();
  }
  for (let i = 0; i < 12; i++) dot(c, ...orbit(cx, cy, radius + 6, (i * tau) / 12 - t * 0.12), 2, mint);
  text(c, "1948", cx, cy, 15, ink);
  text(c, "A growing floor of rights", cx, 18, 15, mint, w - 22);
  text(
    c,
    ["Knowledge", "Knowledge + technology", "Knowledge + technology + organisation"][capacity],
    cx,
    h - 16,
    12,
    dim,
    w - 24,
  );
}
function movement(c, w, h, t, index) {
  const load = [1, 2, 5][index];
  const x = w * (0.13 + 0.74 * (0.5 - 0.5 * Math.cos(t * 0.85)));
  const y = h * 0.32;
  line(
    c,
    [
      [w * 0.09, y],
      [w * 0.91, y],
    ],
    dim,
    3,
  );
  for (const f of [0.1, 0.5, 0.9]) dot(c, w * f, y, 4, blue);
  box(c, x - 19, y - 18, 38, 16, blue, 4);
  for (const d of [-12, 10]) dot(c, x + d, y - 2, 4, "#142130");
  for (let j = -1; j <= 1; j++) box(c, x + j * 10 - 3, y - 15, 7, 6, "#0c3144", 1);
  const y2 = h * 0.69;
  const track = (u) => [w * (0.09 + 0.82 * u), y2 - 12 + 36 * u * (1 - u)];
  line(
    c,
    Array.from({ length: 41 }, (_, i) => track(i / 40)),
    mint,
    2,
  );
  for (const u of [0, 1]) line(c, [track(u), [track(u)[0], y2 + 19]], dim, 3);
  for (let k = 0; k < 3; k++) {
    const [px, py] = track((t * 0.15 + k / 3) % 1);
    line(
      c,
      [
        [px, py],
        [px, py + 7],
      ],
      mint,
      2,
    );
    box(c, px - 7, py + 5, 14, 10, gold, 3);
  }
  text(c, "Shared shuttle", w / 2, 16, 12, blue);
  text(c, "Cable delivery", w / 2, h * 0.48, 12, mint);
  text(
    c,
    "Payload share  ·  " + ((100 * load) / (load + 0.185)).toFixed(1) + "% by pod",
    w / 2,
    h - 13,
    12,
    ink,
    w - 16,
  );
}
function information(c, w, h, t, blocked) {
  const pts = [
    [0.09, 0.5],
    [0.34, 0.26],
    [0.64, 0.26],
    [0.9, 0.5],
    [0.65, 0.73],
    [0.36, 0.73],
  ].map(([x, y]) => [w * x, h * y]);
  line(c, [...pts, pts[0]], mint + "ab", 2);
  line(c, [pts[0], pts[3]], blocked ? red + "90" : blue, 2, blocked ? [4, 5] : []);
  pts.forEach(([x, y], i) => {
    dot(c, x, y, 7, "#0a1f35");
    dot(c, x, y, 5, i === 0 || i === 3 ? gold : mint);
  });
  const route = blocked ? [0, 5, 4, 3] : [0, 3];
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.25 + i / 3) % 1) * (route.length - 1),
      k = Math.floor(u);
    const p = pts[route[k]].map((x, j) => lerp(x, pts[route[k + 1]][j], u - k));
    dot(c, ...p, 4, gold);
  }
  if (blocked) text(c, "×", w / 2, h / 2, 24, red);
  text(c, "Community network", w / 2, 17, 13, ink);
  text(
    c,
    blocked ? "Message takes a longer path" : "Direct link available",
    w / 2,
    h - 16,
    12,
    blocked ? gold : mint,
    w - 12,
  );
}
function food(c, w, h, t, index) {
  const y = h * 0.5;
  for (let i = 0; i < 3; i++) {
    const x = w * (0.17 + i * 0.33);
    if (i < 2) {
      line(
        c,
        [
          [x + 20, y],
          [x + w * 0.33 - 20, y],
        ],
        dim,
        1.6,
      );
      const progress = (((t * 0.32 - i * 0.5) % 1) + 1) % 1;
      dot(c, lerp(x + 20, x + w * 0.33 - 20, progress), y, 4, i ? gold : mint);
    }
    text(c, ["Farm", "Kitchen", "Homes"][i], x, 22, 12, [mint, gold, blue][i]);
    if (!i) {
      for (let k = -2; k <= 2; k++) {
        const xx = x + k * 8;
        line(
          c,
          [
            [xx, y + 16],
            [xx, y - 7],
          ],
          mint,
          2,
        );
        dot(c, xx + 2, y - 8 + Math.sin(t + k) * 3, 4, mint);
      }
    } else if (i === 1) {
      box(c, x - 20, y - 3, 40, 20, gold, 6);
      line(
        c,
        [
          [x - 23, y - 7],
          [x + 23, y - 7],
        ],
        gold,
        3,
      );
      for (let j = -1; j < 2; j++) dot(c, x + 11 * j, y - 15 - 5 * Math.sin(t * 3 + j), 3, ink);
    } else {
      box(c, x - 15, y - 4, 30, 22, blue, 2);
      polygon(
        c,
        [
          [x - 20, y - 4],
          [x, y - 24],
          [x + 20, y - 4],
        ],
        red,
      );
      box(c, x - 4, y + 4, 8, 14, "#173447", 1);
    }
  }
  const homes = [10, 25, 50][index];
  text(c, homes + " homes × 4 meals = " + homes * 4 + " portions", w / 2, h - 18, 13, ink, w - 20);
}
function voting(c, w, h, t, index) {
  const votes = index + 1;
  const size = Math.min(18, w * 0.055),
    left = w * 0.27;
  for (let i = 0; i < 25; i++) {
    const on = i % 5 < votes && Math.floor(i / 5) < votes;
    const x = left + ((i % 5) - 2) * size,
      y = h * 0.51 + (Math.floor(i / 5) - 2) * size;
    box(c, x - size * 0.4, y - size * 0.4, size * 0.8, size * 0.8, on ? gold : "#34445d", 3);
    if (on && i % 5 === Math.floor(t * 2) % votes) dot(c, x, y, 2, ink);
  }
  text(c, "Voice credits", left, 17, 12, dim);
  text(c, votes + " × " + votes, w * 0.73, h * 0.32, 22, gold);
  text(c, votes ** 2 + " credits", w * 0.73, h * 0.57, 16, ink);
  text(c, 25 - votes ** 2 + " of 25 remaining", w / 2, h - 16, 12, mint);
}
function mechanism(c, w, h, t, index) {
  const val = [50000, 100000, 200000][index];
  text(c, "Declared value   ₹" + fmt(val), w / 2, 20, 13, ink);
  for (const [i, rate] of [0.005, 0.04].entries()) {
    const y = h * (0.31 + i * 0.265);
    text(c, i ? "Vacant · 4%" : "Cultivated · 0.5%", 14, y, 12, dim, w * 0.6, "left");
    text(c, "₹" + fmt(val * rate), w - 14, y, 14, gold, w * 0.28, "right");
    const length = ((w - 28) * val * rate) / 8000;
    box(c, 14, y + 13, w - 28, 7, "#2a4056");
    box(c, 14, y + 13, length, 7, gold);
    dot(c, 14 + length * ((t * 0.26) % 1), y + 17, 2, ink);
  }
  text(c, "2× buyout   ₹" + fmt(2 * val), w / 2, h - 16, 13, mint);
}
function decisions(c, w, h, t, index) {
  const reached = [2, 5, 9][index];
  text(c, "10 proposals", w * 0.27, 20, 13, ink);
  text(c, reached + " adopted", w * 0.73, 20, 13, mint);
  for (let i = 0; i < 10; i++) {
    const x = w * (0.19 + (i % 2) * 0.13),
      y = h * (0.27 + Math.floor(i / 2) * 0.112);
    const col = i < reached ? mint : "#4b6478";
    line(
      c,
      [
        [x, y],
        [x + w * 0.48, y],
      ],
      col + "47",
      1,
    );
    dot(c, x, y, 5, gold);
    dot(c, x + w * 0.48, y, 5, col);
    if (i < reached) dot(c, x + w * 0.48 * ((t * 0.3 + i * 0.12) % 1), y, 2.8, ink);
  }
  text(c, "Decision transmission   " + reached * 10 + "%", w / 2, h - 17, 13, blue, w - 18);
}

const examples = {
  preamble: [preamble, ["Knowledge", "+ Technology", "+ Organisation"], 2],
  ertm: [movement, ["1 kg", "2 kg", "5 kg"], 1],
  erti: [information, ["Connect", "Cut one link"], 1],
  ertf: [food, ["10 homes", "25 homes", "50 homes"], 1],
  ertv: [voting, ["1", "2", "3", "4", "5"], 2],
  mechanism: [mechanism, ["₹50,000", "₹1 lakh", "₹2 lakh"], 1],
  "feminist-dpi": [decisions, ["2 of 10", "5 of 10", "9 of 10"], 2],
};
export const LIVING_RIGHTS_ANIM_IDS = Object.keys(examples);

export function renderLivingRightsFrame(id, ctx, w, h, t = 2.4, choice = examples[id]?.[2]) {
  if (!Object.hasOwn(examples, id)) return false;
  ctx.save();
  scene(ctx, w, h);
  examples[id][0](ctx, w, h, t, choice);
  ctx.restore();
  return true;
}

function animate(canvas, button, draw) {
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
  canvas.onclick = () => {
    t += 1.1;
    paint();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }).observe(canvas);
  document.fonts.ready.then(paint);
  sync();
  return paint;
}
export function initHeroCanvas() {
  animate(document.getElementById("hero-canvas"), document.getElementById("hero-play"), (c, w, h, t) => {
    scene(c, w, h);
    hero(c, w, h, t);
  });
}
export function initLivingRightsAnimations() {
  for (const canvas of document.querySelectorAll("[data-rights-anim]")) {
    const id = canvas.dataset.rightsAnim;
    const [, options, initial] = examples[id];
    let choice = initial;
    const controls = document.createElement("div");
    controls.className = "mini-controls";
    const play = document.createElement("button");
    play.className = "motion-btn";
    play.type = "button";
    const paint = animate(canvas, play, (c, w, h, t) => renderLivingRightsFrame(id, c, w, h, t, choice));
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
