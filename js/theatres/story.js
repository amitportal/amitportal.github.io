// Shared chapter controls and drawing tools for the portfolio explainers.
import { drawRoundRect, smooth } from "../stage-engine.js";

export const ink = "#f3f7ff";
export const dim = "#b1cadd";
export const mint = "#6ee8bc";
export const gold = "#ffce72";
export const red = "#ff927c";
export const blue = "#78daff";
export const purple = "#c3a1ff";
export const fmt = (n) => n.toLocaleString("en-IN");

export function box(c, x, y, w, h, color, r = 8) {
  if (w <= 0 || h <= 0) return;
  drawRoundRect(c, x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
export function text(c, value, x, y, size = 14, color = ink, max = 1000, align = "center", font = "sans") {
  c.fillStyle = color;
  c.font =
    "600 " +
    size +
    "px " +
    (font === "serif"
      ? '"Newsreader",Georgia,serif'
      : font === "mono"
        ? '"JetBrains Mono","Noto Indic",monospace'
        : '"Plus Jakarta Sans","Noto Indic",system-ui,sans-serif');
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(String(value), x, y, max);
}
export function dot(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}
export function line(c, points, color, width = 2, dash = []) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.setLineDash(dash);
  c.stroke();
  c.setLineDash([]);
}
export function chapter(name, title, narration, experiment, note, controls, render) {
  return { name, title, narration, experiment, note, controls, render };
}

// Controls change only the current example. Holding the scene keeps an input
// from disappearing underneath the visitor during autoplay.
export function story({ chapters, ...meta }) {
  let panel,
    api,
    manual = false;
  const acts = chapters.map((ch, i) => ({
    ...ch,
    shortLabel: i + 1 + " " + ch.name,
    formulaFallback: "Chapter 0" + (i + 1) + " / 0" + chapters.length,
    durationSec: 16,
  }));
  function onAct(i) {
    const ch = acts[i];
    meta.enter?.(i);
    manual = false;
    panel.innerHTML =
      '<div class="experiment"><h4></h4><div class="options"></div><div class="outcome" role="status"></div></div><p class="story-note"></p>';
    panel.querySelector("h4").textContent = ch.experiment;
    panel.querySelector(".story-note").textContent = ch.note;
    const input = panel.querySelector(".options");
    const result = panel.querySelector(".outcome");
    function change(fn) {
      api.pause();
      manual = true;
      fn();
      api.redraw();
    }
    function buttons(labels, current, fn) {
      const group = document.createElement("div");
      group.className = "choices";
      input.append(group);
      const select = (index) =>
        Array.from(group.children).forEach((b, k) => b.setAttribute("aria-pressed", k === index));
      labels.forEach((label, j) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.onclick = () =>
          change(() => {
            select(j);
            fn(j);
          });
        group.append(b);
      });
      select(current);
      return select;
    }
    function select(label, labels, current, fn) {
      const sel = document.createElement("select");
      sel.className = "sandbox-select";
      sel.setAttribute("aria-label", label);
      labels.forEach((s, j) => sel.add(new Option(s, j, false, j === current)));
      sel.onfocus = api.pause;
      sel.onchange = () => change(() => fn(sel.selectedIndex));
      input.append(sel);
      return sel;
    }
    function slider(label, min, max, current, fn, suffix = "") {
      const l = document.createElement("label");
      l.className = "story-slider";
      const el = document.createElement("input");
      el.type = "range";
      el.min = min;
      el.max = max;
      el.value = current;
      const out = document.createElement("b");
      const update = () => (out.textContent = el.value + suffix);
      update();
      el.oninput = () =>
        change(() => {
          update();
          fn(+el.value);
        });
      l.append(label, out, el);
      input.append(l);
      return el;
    }
    function say(head, explanation, warning = false) {
      const strong = document.createElement("strong");
      strong.textContent = head;
      if (warning) strong.style.color = "var(--coral)";
      result.replaceChildren(strong, explanation);
    }
    function detail(title, body) {
      const d = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = title;
      d.append(summary, body);
      d.ontoggle = () => {
        if (d.open) api.pause();
      };
      result.after(d);
    }
    ch.controls({ buttons, select, slider, say, detail, input, change, api });
  }
  return {
    ...meta,
    acts,
    responsive: true,
    preview: meta.preview ?? 0.75,
    buildSandbox(el, controls) {
      panel = el;
      api = controls;
      meta.mount?.(api);
    },
    onAct,
    onSeek() {
      manual = false;
    },
    render(ctx, frame) {
      const { w, h, t, actIndex } = frame;
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      acts[actIndex].render(ctx, { ...frame, small: w < 530, manual, p: manual ? 1 : smooth(t * 2.2) });
    },
  };
}
