/**
 * Shared 3Blue1Brown-style Retina HTML5 Canvas animation & timeline engine.
 * Provides Manim easing functions, vector drawing primitives, KaTeX formula
 * rendering with fallback, and viewport-aware multi-act playback.
 */

export const PALETTE = {
  bg: "#050811",
  grid: "rgba(148, 163, 184, 0.08)",
  gridStrong: "rgba(148, 163, 184, 0.16)",
  ink: "#f1f5f9",
  muted: "#94a3b8",
  cyan: "#58C4DD",
  cyanFill: "rgba(88, 196, 221, 0.18)",
  gold: "#F4C430",
  goldFill: "rgba(244, 196, 48, 0.18)",
  emerald: "#5CD68D",
  emeraldFill: "rgba(92, 214, 141, 0.18)",
  coral: "#FF6B6B",
  coralFill: "rgba(255, 107, 107, 0.18)",
  violet: "#A78BFA",
  violetFill: "rgba(167, 139, 250, 0.18)",
  slate: "#1e293b",
};

export function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smooth(t) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function rushInto(t) {
  const x = clamp01(t);
  return x * x * x;
}

export function rushFrom(t) {
  const x = 1 - clamp01(t);
  return 1 - x * x * x;
}

export function thereAndBack(t) {
  const x = clamp01(t);
  return x < 0.5 ? smooth(x * 2) : smooth((1 - x) * 2);
}

export function laggedStart(t, index, count, lagRatio = 0.55) {
  if (count <= 1) return smooth(t);
  const span = 1 / (1 + (count - 1) * lagRatio);
  const start = index * lagRatio * span;
  return smooth((t - start) / span);
}

export function drawGrid(ctx, w, h, step = 36) {
  ctx.save();
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawRoundRect(ctx, x, y, w, h, r = 8) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawPill(ctx, text, x, y, color = PALETTE.cyan, align = "left") {
  ctx.save();
  ctx.font = '600 11px "JetBrains Mono", "Noto Indic", ui-monospace, monospace';
  const tw = ctx.measureText(text).width;
  const padX = 9;
  const bw = tw + padX * 2;
  const bh = 22;
  const bx = align === "center" ? x - bw / 2 : align === "right" ? x - bw : x;
  const by = y - bh / 2;
  drawRoundRect(ctx, bx, by, bw, bh, 11);
  ctx.fillStyle = "rgba(8, 14, 28, 0.88)";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + padX, y + 0.5);
  ctx.restore();
}

export function drawArrow(ctx, x1, y1, x2, y2, color = PALETTE.cyan, progress = 1, lineWidth = 2) {
  const p = clamp01(progress);
  if (p <= 0.01) return;
  const cx = lerp(x1, x2, p);
  const cy = lerp(y1, y2, p);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  if (p > 0.2) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = 8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - head * Math.cos(angle - 0.42), cy - head * Math.sin(angle - 0.42));
    ctx.lineTo(cx - head * Math.cos(angle + 0.42), cy - head * Math.sin(angle + 0.42));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawGlowCircle(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPolygon(ctx, pts, fill, stroke, lineWidth = 1.3, progress = 1) {
  if (!pts || pts.length < 3 || progress <= 0.01) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const maxIdx = Math.max(2, Math.floor(pts.length * clamp01(progress)));
  for (let i = 1; i < maxIdx; i += 1) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  if (progress >= 0.98) ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

export function renderMathInto(el, latex, fallback) {
  if (!el) return;
  if (window.katex && latex) {
    try {
      window.katex.render(latex, el, { throwOnError: false, displayMode: false });
      return;
    } catch {
      // Fall through to plain fallback
    }
  }
  el.textContent = fallback || latex || "";
}

export class StageController {
  constructor(dom) {
    this.canvas = dom.canvas;
    this.wrap = this.canvas.parentElement;
    this.zoom = this.wrap.querySelector(".diagram-size");
    this.zoom.addEventListener("click", () => {
      const large = this.wrap.classList.toggle("enlarged");
      this.zoom.textContent = large ? "Fit" : "Enlarge";
      this.zoom.setAttribute("aria-pressed", String(large));
    });
    this.ctx = dom.canvas.getContext("2d");
    this.actBadgeEl = dom.actBadge;
    this.formulaEl = dom.formula;
    this.narrationEl = dom.narration;
    this.scrubberEl = dom.scrubber;
    this.playBtnEl = dom.playBtn;
    this.speedBtnEl = dom.speedBtn;
    this.actPillsEl = dom.actPills;
    this.sandboxEl = dom.sandbox;
    this.titleEl = dom.title;
    this.subtitleEl = dom.subtitle;
    this.linksEl = dom.links;
    this.evidenceEl = dom.evidence || null;

    this.width = 640;
    this.height = 440;
    this.theatre = null;
    this.actIndex = 0;
    this.actProgress = 0;
    this.elapsed = 0;
    this.speed = 1;
    this.isPlaying = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.inViewport = !("IntersectionObserver" in window);
    this.rafId = 0;
    this.lastTs = 0;

    this._bindTransport();
    this._bindResize();
    this._bindVisibility();
    this._loop(performance.now());
  }

  _bindTransport() {
    this.playBtnEl.addEventListener("click", () => {
      this.setPlaying(!this.isPlaying);
    });

    this.scrubberEl.addEventListener("input", () => {
      this.setPlaying(false);
      const val = Number(this.scrubberEl.value);
      this.actProgress = clamp01(val / 100);
      this.theatre?.onSeek?.();
      this.renderFrame();
    });

    this.speedBtnEl.textContent = `Speed: ${this.speed}x`;
    this.speedBtnEl.addEventListener("click", () => {
      const speeds = [0.5, 0.75, 1, 1.5];
      const next = speeds[(speeds.indexOf(this.speed) + 1) % speeds.length];
      this.speed = next;
      this.speedBtnEl.textContent = `Speed: ${next}x`;
    });
  }

  _bindResize() {
    const updateSize = () => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.renderFrame();
    };
    this.updateSize = updateSize;
    this._resizeObserver = new ResizeObserver(updateSize);
    this._resizeObserver.observe(this.canvas);
    updateSize();
  }

  _bindVisibility() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        this.inViewport = entries.some((e) => e.intersectionRatio >= 0.35);
        if (this.inViewport) this.renderFrame();
      },
      { threshold: 0.35 }
    );
    io.observe(this.canvas.parentElement);
  }

  setPlaying(on) {
    this.isPlaying = on;
    this._syncPlayButton();
  }

  _syncPlayButton() {
    this.playBtnEl.textContent = this.isPlaying ? "Pause" : "Play";
    this.playBtnEl.setAttribute("aria-pressed", String(this.isPlaying));
  }

  mount(theatre) {
    if (this.theatre && typeof this.theatre.unmount === "function") {
      this.theatre.unmount();
    }
    this.theatre = theatre;
    this.canvas.closest(".theatre-shell").dataset.lab = theatre.id;
    this.wrap.classList.remove("enlarged");
    this.zoom.textContent = "Enlarge";
    this.zoom.setAttribute("aria-pressed", "false");
    this.wrap.scrollLeft = 0;
    this.actIndex = 0;
    this.actProgress = this.isPlaying ? 0 : (theatre.preview ?? 0.9);
    this.scrubberEl.value = String(this.actProgress * 100);
    this.elapsed = 0;

    this.titleEl.textContent = theatre.title;
    this.subtitleEl.textContent = theatre.subtitle;
    this.linksEl.innerHTML = "";
    for (const link of theatre.links || []) {
      const a = document.createElement("a");
      a.className = "mini-link";
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = link.label;
      this.linksEl.appendChild(a);
    }

    this.actPillsEl.innerHTML = "";
    theatre.acts.forEach((act, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "act-pill" + (idx === 0 ? " active" : "");
      btn.textContent = `${act.shortLabel}`;
      btn.title = `${act.shortLabel}: ${act.title}`;
      btn.addEventListener("click", () => this.goToAct(idx));
      this.actPillsEl.appendChild(btn);
    });

    this.sandboxEl.innerHTML = "";
    if (typeof theatre.buildSandbox === "function") {
      theatre.buildSandbox(this.sandboxEl, {
        goToAct: (idx) => this.goToAct(idx),
        redraw: () => { if (this.theatre === theatre) this.renderFrame(); },
        pause: () => this.setPlaying(false),
        wrap: this.wrap,
      });
    }

    if (this.evidenceEl) {
      this.evidenceEl.innerHTML = "";
      if (typeof theatre.buildEvidence === "function") {
        theatre.buildEvidence(this.evidenceEl);
        this.evidenceEl.hidden = false;
      } else {
        this.evidenceEl.hidden = true;
      }
    }

    this._syncActMeta();
    this._syncPlayButton();
    this.updateSize();
  }

  goToAct(idx, progress = this.isPlaying ? 0 : (this.theatre?.preview ?? 0.9)) {
    if (!this.theatre) return;
    const maxIdx = this.theatre.acts.length - 1;
    this.actIndex = Math.max(0, Math.min(maxIdx, idx));
    this.actProgress = clamp01(progress);
    this.scrubberEl.value = String(Math.round(this.actProgress * 100));
    this._syncActMeta();
    this.renderFrame();
  }

  stepAct(delta) {
    if (!this.theatre) return;
    const len = this.theatre.acts.length;
    this.goToAct((this.actIndex + delta + len) % len);
  }

  _syncActMeta() {
    if (!this.theatre) return;
    const act = this.theatre.acts[this.actIndex];
    this.theatre.onAct?.(this.actIndex);
    this.canvas.setAttribute("aria-label", act.title);
    this.actBadgeEl.textContent = this.theatre.onAct ? act.title : `${act.shortLabel} / ${this.theatre.acts.length} · ${act.title}`;
    renderMathInto(this.formulaEl, act.latex, act.formulaFallback);
    this.narrationEl.textContent = act.narration;

    const pills = this.actPillsEl.querySelectorAll(".act-pill");
    pills.forEach((p, i) => {
      p.classList.toggle("active", i === this.actIndex);
      p.setAttribute("aria-pressed", String(i === this.actIndex));
    });
  }

  renderFrame() {
    if (!this.theatre || !this.ctx) return;
    this.ctx.save();
    // Older diagrams have two fixed columns and a 455px drawing height.
    const scale = this.theatre.responsive ? 1 : Math.min(1, this.width / 760, this.height / 455);
    this.ctx.scale(scale, scale);
    const w = this.width / scale;
    const h = this.height / scale;
    if (!this.theatre.responsive) drawGrid(this.ctx, w, h, 34);
    this.theatre.render(this.ctx, {
      w, h,
      visible: this.inViewport,
      actIndex: this.actIndex,
      t: this.actProgress,
      elapsed: this.elapsed,
    });
    this.ctx.restore();
  }

  _loop(ts) {
    const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 0.08) : 0.016;
    this.lastTs = ts;
    if (this.theatre && this.inViewport && this.isPlaying && !document.hidden) {
      this.elapsed += dt * this.speed;
      const act = this.theatre.acts[this.actIndex];
      const duration = (act && act.durationSec) || 13.5;
      this.actProgress += (dt * this.speed) / duration;
      if (this.actProgress >= 1) {
        this.actIndex = (this.actIndex + 1) % this.theatre.acts.length;
        this.actProgress = 0;
        this._syncActMeta();
      }
      this.scrubberEl.value = String(Math.round(this.actProgress * 100));
      this.renderFrame();
    }
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}
