/**
 * Shared Three.js WebGL + Software3D Fallback Compositor & 3D GIS Engine.
 *
 * Uses ONE offscreen THREE.WebGLRenderer across the entire site (preventing
 * browser WebGL context exhaustion) and blits synchronously onto each target
 * 2D canvas, returning exact world-to-screen project(x, y, z) coordinates for
 * crisp Retina 2D typography and callouts on top.
 *
 * When WebGL is unavailable (--no-webgl or headless JSDOM), renders the exact
 * same 3D scene via a depth-sorted shaded Software3D painter with identical
 * camera math and GIS click-picking.
 */

const TAU = Math.PI * 2;
const READY_LISTENERS = new Set();

let threeMod = null;
let loadStarted = false;
let webglDisabled = false;
let glCanvas = null;
let glRenderer = null;
let glScene = null;
let glCamera = null;
let glOrthoCam = null;

// Pooled primitive meshes for zero per-frame geometry allocation in WebGL
let unitBoxGeo = null;
let unitCylGeo = null;
let unitSphereGeo = null;
let unitPlaneGeo = null;

const boxPool = [];
const cylPool = [];
const spherePool = [];
const sheetPool = [];
const dynamicMeshes = [];

// Persistent cached groups for GIS ExtrudeGeometry and elevation terrains
const gisCache = new Map();
const terrainCache = new Map();

// Last-frame screen-projected hit polygons per GIS cacheKey (shared by WebGL + Software3D)
const lastGisHits = new Map();

/* ==================== THREE.JS SINGLETON LOADER ==================== */

function initWebGLCore(T) {
  if (typeof document === "undefined") return false;
  glCanvas = document.createElement("canvas");
  let ctxOk = null;
  try {
    ctxOk =
      glCanvas.getContext("webgl2", { alpha: true, antialias: true }) ||
      glCanvas.getContext("webgl", { alpha: true, antialias: true });
  } catch (_err) {
    ctxOk = null;
  }
  if (!ctxOk) {
    webglDisabled = true;
    return false;
  }
  glCanvas.addEventListener("webglcontextlost", () => {
    webglDisabled = true;
    glRenderer = null;
  });
  glRenderer = new T.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  glRenderer.setClearColor(0x000000, 0);
  glScene = new T.Scene();
  glCamera = new T.PerspectiveCamera(36, 1.6, 0.1, 200);
  glOrthoCam = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 200);

  const keyLight = new T.DirectionalLight(0xfff5e4, 1.9);
  keyLight.position.set(10, 18, 12);
  const rimLight = new T.DirectionalLight(0x7dd8ff, 0.72);
  rimLight.position.set(-12, 8, -10);
  const hemi = new T.HemisphereLight(0xeef8ff, 0x162a42, 1.35);
  glScene.add(keyLight, rimLight, hemi);

  unitBoxGeo = new T.BoxGeometry(1, 1, 1);
  unitCylGeo = new T.CylinderGeometry(1, 1, 1, 22);
  unitSphereGeo = new T.SphereGeometry(1, 16, 12);
  unitPlaneGeo = new T.PlaneGeometry(1, 1);
  return true;
}

export function preloadPortfolio3D() {
  if (loadStarted || webglDisabled) return;
  if (typeof window === "undefined" || typeof document === "undefined") {
    webglDisabled = true;
    return;
  }
  loadStarted = true;
  import("../assets/vendor/three.module.min.js")
    .then((T) => {
      threeMod = T;
      if (initWebGLCore(T)) {
        READY_LISTENERS.forEach((cb) => {
          try {
            cb();
          } catch (_err) {
            // Keep other listeners running
          }
        });
      }
    })
    .catch(() => {
      webglDisabled = true;
    });
}

export function onPortfolio3DReady(cb) {
  if (typeof cb !== "function") return () => {};
  READY_LISTENERS.add(cb);
  if (glRenderer && !webglDisabled) {
    try {
      cb();
    } catch (_err) {
      // ignore initial callback errors
    }
  } else {
    preloadPortfolio3D();
  }
  return () => READY_LISTENERS.delete(cb);
}

export function isWebGLReady() {
  return Boolean(glRenderer && threeMod && !webglDisabled);
}

/* ==================== ORBIT CAMERA & POINTER DRAG ==================== */

export function createOrbitState(defaults = {}) {
  const baseYaw = defaults.yaw ?? -0.42;
  const basePitch = defaults.pitch ?? 0.54;
  const baseDist = defaults.dist ?? 15.5;
  return {
    yaw: baseYaw,
    pitch: basePitch,
    dist: baseDist,
    overhead: Boolean(defaults.overhead),
    baseYaw,
    basePitch,
    baseDist,
    minPitch: defaults.minPitch ?? 0.22,
    maxPitch: defaults.maxPitch ?? 1.46,
    minYaw: defaults.minYaw ?? -Math.PI,
    maxYaw: defaults.maxYaw ?? Math.PI,
    dragging: false,
    moved: false,
    reset() {
      this.yaw = this.baseYaw;
      this.pitch = this.basePitch;
      this.dist = this.baseDist;
      this.overhead = false;
    },
  };
}

export function bindOrbitDrag(el, orbit, onChange) {
  if (!el || !orbit) return () => {};
  let start = null;
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    orbit.moved = false;
    orbit.dragging = true;
    start = [e.clientX, e.clientY, orbit.yaw, orbit.pitch];
    if (typeof el.setPointerCapture === "function" && e.pointerId !== undefined) {
      try {
        el.setPointerCapture(e.pointerId);
      } catch (_err) {
        // ignore synthetic events
      }
    }
  };
  const onMove = (e) => {
    if (!start) return;
    const dx = e.clientX - start[0];
    const dy = e.clientY - start[1];
    if (Math.hypot(dx, dy) > 4) {
      orbit.moved = true;
      orbit.overhead = false;
    }
    if (!orbit.moved) return;
    orbit.yaw = Math.max(orbit.minYaw, Math.min(orbit.maxYaw, start[2] - dx * 0.0072));
    orbit.pitch = Math.max(orbit.minPitch, Math.min(orbit.maxPitch, start[3] + dy * 0.0064));
    if (typeof onChange === "function") onChange();
  };
  const onUp = () => {
    start = null;
    orbit.dragging = false;
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  el.addEventListener("lostpointercapture", onUp);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    el.removeEventListener("lostpointercapture", onUp);
  };
}

/* ==================== COLOR & MATH HELPERS ==================== */

function parseHexColor(col) {
  let s = String(col || "#78daff").trim();
  if (s.startsWith("#")) s = s.slice(1);
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  let alpha = 1;
  if (s.length === 8) {
    alpha = parseInt(s.slice(6, 8), 16) / 255;
    s = s.slice(0, 6);
  }
  const num = parseInt(s.slice(0, 6), 16);
  if (Number.isNaN(num)) return { hex: 0x78daff, r: 120, g: 218, b: 255, a: 1 };
  return {
    hex: num,
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    a: alpha,
  };
}

function shadeRgb(rgb, factor, alphaOverride) {
  const r = Math.max(0, Math.min(255, Math.round(rgb.r * factor)));
  const g = Math.max(0, Math.min(255, Math.round(rgb.g * factor)));
  const b = Math.max(0, Math.min(255, Math.round(rgb.b * factor)));
  const a = alphaOverride !== undefined ? alphaOverride : rgb.a;
  return a < 0.99 ? `rgba(${r},${g},${b},${a.toFixed(3)})` : `rgb(${r},${g},${b})`;
}

function normalize3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function makeCameraBasis(opts, w, h) {
  const yaw = opts.overhead ? 0 : (opts.yaw ?? -0.42);
  const pitch = opts.overhead ? 1.52 : (opts.pitch ?? 0.54);
  const dist = opts.dist ?? 15.5;
  const target = opts.target || [0, 0, 0];
  const fovDeg = opts.fov ?? 36;
  const orthoSpan = opts.orthoSpan || 0;

  const eye = [
    target[0] + dist * Math.cos(pitch) * Math.sin(yaw),
    target[1] + dist * Math.sin(pitch),
    target[2] + dist * Math.cos(pitch) * Math.cos(yaw),
  ];
  const forward = normalize3(sub3(target, eye));
  const worldUp = Math.abs(forward[1]) > 0.995 ? [0, 0, -1] : [0, 1, 0];
  const right = normalize3(cross3(forward, worldUp));
  const up = cross3(right, forward);
  const f = (h * 0.5) / Math.tan(((fovDeg * Math.PI) / 180) * 0.5);

  function project(x, y, z) {
    const dx = x - eye[0];
    const dy = y - eye[1];
    const dz = z - eye[2];
    const vx = dx * right[0] + dy * right[1] + dz * right[2];
    const vy = dx * up[0] + dy * up[1] + dz * up[2];
    const vz = dx * forward[0] + dy * forward[1] + dz * forward[2];
    if (orthoSpan > 0) {
      const spanX = orthoSpan * Math.max(1, w / Math.max(1, h));
      const scale = w / spanX;
      return [w * 0.5 + vx * scale, h * 0.5 - vy * scale, vz];
    }
    const safeZ = Math.max(0.25, vz);
    return [w * 0.5 + (vx * f) / safeZ, h * 0.5 - (vy * f) / safeZ, vz];
  }

  return { eye, target, forward, right, up, fovDeg, orthoSpan, project };
}

function pointInPoly2D(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/* ==================== GIS POLYGON NORMALIZER & CACHE ==================== */

function extractNormalizedRings(item, bbox, span) {
  const [minX, minY, maxX, maxY] = bbox;
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;
  const cosLat = Math.cos((midY * Math.PI) / 180);
  const rawW = Math.max(1e-6, (maxX - minX) * cosLat);
  const rawH = Math.max(1e-6, maxY - minY);
  const scale = span / Math.max(rawW, rawH);

  const toXZ = ([lon, lat]) => [(lon - midX) * cosLat * scale, -(lat - midY) * scale];

  const cleanRing = (r) => {
    if (!Array.isArray(r) || r.length < 3) return null;
    const pts = [];
    for (let i = 0; i < r.length; i++) {
      const p = toXZ(r[i]);
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-4) {
        pts.push(p);
      }
    }
    if (pts.length > 2) {
      const first = pts[0];
      const last = pts[pts.length - 1];
      if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-4) pts.pop();
    }
    return pts.length >= 3 ? pts : null;
  };

  // Preserve watertight shared boundary vertices and GeoJSON interior holes
  const outPolys = [];
  if (item.rings) {
    for (const r of item.rings) {
      const outer = cleanRing(r);
      if (outer) outPolys.push({ outer, holes: [] });
    }
  } else if (item.geometry) {
    const g = item.geometry;
    if (g.type === "Polygon" && Array.isArray(g.coordinates) && g.coordinates[0]) {
      const outer = cleanRing(g.coordinates[0]);
      const holes = g.coordinates.slice(1).map(cleanRing).filter(Boolean);
      if (outer) outPolys.push({ outer, holes });
    } else if (g.type === "MultiPolygon" && Array.isArray(g.coordinates)) {
      for (const poly of g.coordinates) {
        if (!Array.isArray(poly) || !poly[0]) continue;
        const outer = cleanRing(poly[0]);
        const holes = poly.slice(1).map(cleanRing).filter(Boolean);
        if (outer) outPolys.push({ outer, holes });
      }
    }
  }

  // Fallback tiny-ring octagonal pad so tiny islands/slivers never vanish
  if (!outPolys.length && item.centroid) {
    const [cx, cz] = toXZ(item.centroid);
    const pad = 0.12;
    const oct = [];
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8;
      oct.push([cx + Math.cos(a) * pad, cz + Math.sin(a) * pad]);
    }
    outPolys.push({ outer: oct, holes: [] });
  }

  const outRings = outPolys.map((p) => p.outer);

  // Compute centroid
  let cx = 0;
  let cz = 0;
  let cnt = 0;
  if (item.centroid) {
    [cx, cz] = toXZ(item.centroid);
  } else {
    const primary = outRings[0] || [];
    for (const p of primary) {
      cx += p[0];
      cz += p[1];
      cnt++;
    }
    if (cnt) {
      cx /= cnt;
      cz /= cnt;
    }
  }
  return { rings: outRings, polys: outPolys, cx, cz };
}

function getOrBuildGisEntry(cacheKey, items, bbox, span) {
  if (gisCache.has(cacheKey)) return gisCache.get(cacheKey);
  const parsed = items.map((item, idx) => {
    const id = item.properties?.uid ?? item.properties?.id ?? item.properties?.name ?? item.id ?? item.code ?? String(idx);
    const norm = extractNormalizedRings(item, bbox, span);
    return { id, item, rings: norm.rings, polys: norm.polys, cx: norm.cx, cz: norm.cz, glMeshes: null };
  });
  const entry = { parsed, glGroup: null };
  gisCache.set(cacheKey, entry);
  return entry;
}

function ensureGisGlMeshes(entry) {
  if (!threeMod || entry.glGroup) return entry.glGroup;
  const T = threeMod;
  const group = new T.Group();
  for (const feat of entry.parsed) {
    feat.glMeshes = [];
    for (const poly of feat.polys) {
      const ring = poly.outer;
      try {
        const shape = new T.Shape();
        ring.forEach(([x, z], i) => {
          // Shape lies in XY; after rotateX(-PI/2) and extrude along +Z -> becomes +Y height!
          if (i === 0) shape.moveTo(x, -z);
          else shape.lineTo(x, -z);
        });
        shape.closePath();
        for (const hole of poly.holes) {
          const hPath = new T.Path();
          hole.forEach(([hx, hz], hi) => {
            if (hi === 0) hPath.moveTo(hx, -hz);
            else hPath.lineTo(hx, -hz);
          });
          hPath.closePath();
          shape.holes.push(hPath);
        }
        const geo = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 1 });
        geo.rotateX(-Math.PI / 2);
        const mat = new T.MeshStandardMaterial({
          color: 0x3a7ca5,
          roughness: 0.58,
          metalness: 0.08,
          flatShading: true,
        });
        const mesh = new T.Mesh(geo, mat);
        const edgeGeo = new T.EdgesGeometry(geo, 32);
        const edgeMat = new T.LineBasicMaterial({ color: 0x0c2136, transparent: true, opacity: 0.55 });
        const edges = new T.LineSegments(edgeGeo, edgeMat);
        mesh.add(edges);
        mesh.userData = { edgeMat };
        group.add(mesh);
        feat.glMeshes.push(mesh);
      } catch (_err) {
        // Fallback small column if a degenerate ring fails triangulation
        const mat = new T.MeshStandardMaterial({ color: 0x3a7ca5, roughness: 0.6, flatShading: true });
        const mesh = new T.Mesh(unitBoxGeo, mat);
        mesh.position.set(feat.cx, 0.5, feat.cz);
        mesh.scale.set(0.18, 1, 0.18);
        group.add(mesh);
        feat.glMeshes.push(mesh);
      }
    }
  }
  entry.glGroup = group;
  return group;
}

/* ==================== POOLED WEBGL MESH ACQUISITION ==================== */

function acquirePooled(pool, geo, color, opts = {}) {
  const T = threeMod;
  let mesh = pool[pool._used];
  if (!mesh) {
    const mat = new T.MeshStandardMaterial({ roughness: 0.52, metalness: 0.1, flatShading: true });
    mesh = new T.Mesh(geo, mat);
    pool.push(mesh);
    glScene.add(mesh);
  }
  pool._used += 1;
  mesh.visible = true;
  const c = parseHexColor(color);
  const opacity = opts.opacity !== undefined ? opts.opacity : c.a;
  mesh.material.color.setHex(c.hex);
  mesh.material.transparent = opacity < 0.99;
  mesh.material.opacity = opacity;
  mesh.material.emissive.setHex(opts.emissive ? parseHexColor(opts.emissive).hex : 0x000000);
  mesh.material.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
  mesh.material.side = opts.doubleSide ? T.DoubleSide : T.FrontSide;
  mesh.rotation.set(opts.rotX || 0, opts.rotY || 0, opts.rotZ || 0);
  return mesh;
}

/* ==================== MAIN STAGE3D BUILDER ==================== */

export function beginStage3D(ctx2d, w, h, cameraOpts = {}) {
  preloadPortfolio3D();
  const useGL = isWebGLReady();
  const basis = makeCameraBasis(cameraOpts, w, h);
  const lightDir = normalize3([0.45, 0.82, 0.42]);

  // Reset WebGL pools for this render pass
  if (useGL) {
    boxPool._used = 0;
    cylPool._used = 0;
    spherePool._used = 0;
    sheetPool._used = 0;
    for (const m of dynamicMeshes) {
      glScene.remove(m);
      if (m.geometry && m.geometry !== unitBoxGeo && m.geometry !== unitCylGeo && m.geometry !== unitSphereGeo && m.geometry !== unitPlaneGeo) {
        m.geometry.dispose();
      }
      if (m.material) m.material.dispose();
    }
    dynamicMeshes.length = 0;
    gisCache.forEach((entry) => {
      if (entry.glGroup) entry.glGroup.visible = false;
    });
    terrainCache.forEach((mesh) => {
      mesh.visible = false;
    });
  }

  // Software3D painter draw queue (also stores 2D crisp overlay lines)
  const swDrawables = [];
  const overlayLines = [];
  const gisHitsLocal = [];

  function pushFace(verts3D, rgb, alphaOverride, strokeCol) {
    const p2 = verts3D.map((v) => basis.project(v[0], v[1], v[2]));
    let avgZ = 0;
    for (const p of p2) avgZ += p[2];
    avgZ /= p2.length;
    if (avgZ < 0.15) return;
    let factor = 0.86;
    if (verts3D.length >= 3) {
      const n = normalize3(cross3(sub3(verts3D[1], verts3D[0]), sub3(verts3D[2], verts3D[0])));
      const ndl = Math.abs(dot3(n, lightDir));
      factor = 0.56 + 0.52 * ndl;
    }
    swDrawables.push({
      depth: avgZ,
      draw(c) {
        c.beginPath();
        p2.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])));
        c.closePath();
        c.fillStyle = shadeRgb(rgb, factor, alphaOverride);
        c.fill();
        if (strokeCol) {
          c.strokeStyle = strokeCol;
          c.lineWidth = 0.85;
          c.stroke();
        }
      },
    });
  }

  function floorGrid(spanX = 10, spanZ = 8, y = 0, color = "#6fbce8", divs = 8) {
    const halfX = spanX * 0.5;
    const halfZ = spanZ * 0.5;
    for (let i = 0; i <= divs; i++) {
      const u = i / divs;
      const gx = -halfX + u * spanX;
      const gz = -halfZ + u * spanZ;
      overlayLines.push({
        pts: [[gx, y, -halfZ], [gx, y, halfZ]],
        color: color + "26",
        width: 1,
        dash: [],
      });
      overlayLines.push({
        pts: [[-halfX, y, gz], [halfX, y, gz]],
        color: color + "26",
        width: 1,
        dash: [],
      });
    }
    // Subtle plinth baseplate under grid
    box3D(0, y - 0.14, 0, spanX + 0.25, 0.24, spanZ + 0.25, "#0c2034", { opacity: 0.92 });
  }

  function box3D(x, y, z, sx, sy, sz, color, opts = {}) {
    if (sx <= 0 || sy <= 0 || sz <= 0) return;
    if (useGL) {
      const mesh = acquirePooled(boxPool, unitBoxGeo, color, opts);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      return;
    }
    const rgb = parseHexColor(color);
    const alpha = opts.opacity !== undefined ? opts.opacity : rgb.a;
    const hx = sx * 0.5;
    const hy = sy * 0.5;
    const hz = sz * 0.5;
    const ry = opts.rotY || 0;
    const cr = Math.cos(ry);
    const sr = Math.sin(ry);
    const v = (lx, ly, lz) => [x + lx * cr - lz * sr, y + ly, z + lx * sr + lz * cr];
    const c000 = v(-hx, -hy, -hz);
    const c100 = v(hx, -hy, -hz);
    const c110 = v(hx, hy, -hz);
    const c010 = v(-hx, hy, -hz);
    const c001 = v(-hx, -hy, hz);
    const c101 = v(hx, -hy, hz);
    const c111 = v(hx, hy, hz);
    const c011 = v(-hx, hy, hz);
    const edge = opts.edgeColor || "rgba(6,16,30,0.34)";
    pushFace([c010, c110, c111, c011], rgb, alpha, edge); // top
    pushFace([c001, c101, c111, c011], rgb, alpha, edge); // front
    pushFace([c100, c101, c111, c110], rgb, alpha, edge); // right
    pushFace([c000, c001, c011, c010], rgb, alpha, edge); // left
    pushFace([c000, c100, c110, c010], rgb, alpha, edge); // back
  }

  function cylinder3D(x, y, z, rTop, rBot, height, color, opts = {}) {
    if (height <= 0 || (rTop <= 0 && rBot <= 0)) return;
    const thetaStart = opts.thetaStart ?? 0;
    const thetaLength = opts.thetaLength ?? TAU;
    const isSector = thetaLength < TAU - 0.01;
    if (useGL) {
      if (!isSector && Math.abs(rTop - rBot) < 0.001) {
        const mesh = acquirePooled(cylPool, unitCylGeo, color, opts);
        mesh.position.set(x, y, z);
        mesh.scale.set(rTop, height, rTop);
        return;
      }
      const T = threeMod;
      const geo = new T.CylinderGeometry(rTop, rBot, height, isSector ? 20 : 18, 1, false, thetaStart, thetaLength);
      const c = parseHexColor(color);
      const opacity = opts.opacity !== undefined ? opts.opacity : c.a;
      const mat = new T.MeshStandardMaterial({
        color: c.hex,
        roughness: 0.5,
        metalness: 0.1,
        flatShading: true,
        transparent: opacity < 0.99,
        opacity,
        side: T.DoubleSide,
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(opts.rotX || 0, opts.rotY || 0, opts.rotZ || 0);
      glScene.add(mesh);
      dynamicMeshes.push(mesh);
      return;
    }
    const rgb = parseHexColor(color);
    const alpha = opts.opacity !== undefined ? opts.opacity : rgb.a;
    const segs = isSector ? 10 : 12;
    const y0 = y - height * 0.5;
    const y1 = y + height * 0.5;
    const topPts = [];
    for (let i = 0; i < segs; i++) {
      const a0 = thetaStart + (i / segs) * thetaLength;
      const a1 = thetaStart + ((i + 1) / segs) * thetaLength;
      const b0 = [x + Math.sin(a0) * rBot, y0, z + Math.cos(a0) * rBot];
      const b1 = [x + Math.sin(a1) * rBot, y0, z + Math.cos(a1) * rBot];
      const t0 = [x + Math.sin(a0) * rTop, y1, z + Math.cos(a0) * rTop];
      const t1 = [x + Math.sin(a1) * rTop, y1, z + Math.cos(a1) * rTop];
      pushFace([b0, b1, t1, t0], rgb, alpha, null);
      if (i === 0) topPts.push(t0);
      topPts.push(t1);
    }
    if (isSector) topPts.push([x, y1, z]);
    pushFace(topPts, rgb, alpha, "rgba(8,22,38,0.28)");
  }

  function sphere3D(x, y, z, r, color, opts = {}) {
    if (r <= 0) return;
    if (useGL) {
      const mesh = acquirePooled(spherePool, unitSphereGeo, color, opts);
      mesh.position.set(x, y, z);
      mesh.scale.set(r, r, r);
      return;
    }
    const rgb = parseHexColor(color);
    const alpha = opts.opacity !== undefined ? opts.opacity : rgb.a;
    const p = basis.project(x, y, z);
    const pR = basis.project(x + r, y, z);
    const rad = Math.max(2, Math.hypot(pR[0] - p[0], pR[1] - p[1]));
    if (p[2] < 0.2) return;
    swDrawables.push({
      depth: p[2],
      draw(c) {
        c.beginPath();
        c.arc(p[0], p[1], rad, 0, TAU);
        c.fillStyle = shadeRgb(rgb, 1.05, alpha);
        c.fill();
      },
    });
  }

  function sheet3D(x, y, z, sx, sz, color, opts = {}) {
    if (useGL) {
      const mesh = acquirePooled(sheetPool, unitPlaneGeo, color, { ...opts, doubleSide: true });
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sz, 1);
      mesh.rotation.set(-Math.PI / 2 + (opts.rotX || 0), opts.rotY || 0, opts.rotZ || 0);
      return;
    }
    const rgb = parseHexColor(color);
    const alpha = opts.opacity !== undefined ? opts.opacity : rgb.a;
    const hx = sx * 0.5;
    const hz = sz * 0.5;
    pushFace(
      [
        [x - hx, y, z - hz],
        [x + hx, y, z - hz],
        [x + hx, y, z + hz],
        [x - hx, y, z + hz],
      ],
      rgb,
      alpha,
      opts.edgeColor || "rgba(255,255,255,0.18)",
    );
  }

  function tube3D(points3D, radius, color, opts = {}) {
    if (!Array.isArray(points3D) || points3D.length < 2) return;
    if (useGL) {
      const T = threeMod;
      const vecs = points3D.map((p) => new T.Vector3(p[0], p[1], p[2]));
      const curve = new T.CatmullRomCurve3(vecs);
      const geo = new T.TubeGeometry(curve, Math.max(8, points3D.length * 4), radius, 7, false);
      const c = parseHexColor(color);
      const opacity = opts.opacity !== undefined ? opts.opacity : c.a;
      const mat = new T.MeshStandardMaterial({
        color: c.hex,
        roughness: 0.4,
        metalness: 0.15,
        transparent: opacity < 0.99,
        opacity,
      });
      const mesh = new T.Mesh(geo, mat);
      glScene.add(mesh);
      dynamicMeshes.push(mesh);
      return;
    }
    const rgb = parseHexColor(color);
    const alpha = opts.opacity !== undefined ? opts.opacity : rgb.a;
    const proj = points3D.map((p) => basis.project(p[0], p[1], p[2]));
    let avgZ = 0;
    for (const p of proj) avgZ += p[2];
    avgZ /= proj.length;
    swDrawables.push({
      depth: avgZ,
      draw(c) {
        c.beginPath();
        proj.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.strokeStyle = shadeRgb(rgb, 1.05, alpha);
        c.lineWidth = Math.max(1.6, radius * 28);
        c.lineCap = "round";
        c.lineJoin = "round";
        c.stroke();
      },
    });
  }

  function line3D(points3D, color, width = 2, dash = []) {
    if (!Array.isArray(points3D) || points3D.length < 2) return;
    overlayLines.push({ pts: points3D, color, width, dash });
  }

  function terrain3D(cacheKey, spanX, spanZ, segX, segZ, heightFn, colorFn) {
    if (useGL) {
      let mesh = terrainCache.get(cacheKey);
      if (!mesh) {
        const T = threeMod;
        const pos = [];
        const cols = [];
        const col = new T.Color();
        const grid = [];
        for (let j = 0; j <= segZ; j++) {
          const row = [];
          const z = (j / segZ - 0.5) * spanZ;
          for (let i = 0; i <= segX; i++) {
            const x = (i / segX - 0.5) * spanX;
            const y = heightFn(x, z);
            row.push([x, y, z]);
          }
          grid.push(row);
        }
        const pushTri = (a, b, d, cHex) => {
          pos.push(...a, ...b, ...d);
          col.set(cHex);
          for (let k = 0; k < 3; k++) cols.push(col.r, col.g, col.b);
        };
        for (let j = 1; j <= segZ; j++) {
          for (let i = 1; i <= segX; i++) {
            const a = grid[j - 1][i - 1];
            const b = grid[j][i - 1];
            const d = grid[j][i];
            const e = grid[j - 1][i];
            const midY = (a[1] + b[1] + d[1] + e[1]) * 0.25;
            const cHex = colorFn((a[0] + d[0]) * 0.5, midY, (a[2] + d[2]) * 0.5);
            pushTri(a, b, d, cHex);
            pushTri(d, e, a, cHex);
          }
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
        geo.computeVertexNormals();
        const mat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.72, side: T.DoubleSide });
        mesh = new T.Mesh(geo, mat);
        terrainCache.set(cacheKey, mesh);
        glScene.add(mesh);
      }
      mesh.visible = true;
      return;
    }
    // Software3D terrain fallback (coarser grid for speed)
    const sx = Math.min(segX, 14);
    const sz = Math.min(segZ, 10);
    const grid = [];
    for (let j = 0; j <= sz; j++) {
      const row = [];
      const z = (j / sz - 0.5) * spanZ;
      for (let i = 0; i <= sx; i++) {
        const x = (i / sx - 0.5) * spanX;
        row.push([x, heightFn(x, z), z]);
      }
      grid.push(row);
    }
    for (let j = 1; j <= sz; j++) {
      for (let i = 1; i <= sx; i++) {
        const a = grid[j - 1][i - 1];
        const b = grid[j][i - 1];
        const d = grid[j][i];
        const e = grid[j - 1][i];
        const midY = (a[1] + b[1] + d[1] + e[1]) * 0.25;
        const rgb = parseHexColor(colorFn((a[0] + d[0]) * 0.5, midY, (a[2] + d[2]) * 0.5));
        pushFace([a, b, d, e], rgb, 0.96, null);
      }
    }
  }

  function extrudeGIS(cacheKey, items, bbox, styleFn, span = 10.5) {
    const entry = getOrBuildGisEntry(cacheKey, items, bbox, span);
    const glGroup = useGL ? ensureGisGlMeshes(entry) : null;
    if (glGroup) {
      if (!glGroup.parent) glScene.add(glGroup);
      glGroup.visible = true;
    }
    const centers = new Map();
    const hitsForKey = [];

    for (const feat of entry.parsed) {
      const st = styleFn(feat.item, feat.id) || {};
      const height = Math.max(0.06, st.height ?? 0.35);
      const baseY = st.baseY ?? 0;
      const color = st.color || "#3a7ca5";
      const active = Boolean(st.active);
      const opacity = st.opacity ?? 1;
      const topY = baseY + height;
      centers.set(feat.id, [feat.cx, topY, feat.cz]);

      if (useGL && feat.glMeshes) {
        const c = parseHexColor(color);
        for (const m of feat.glMeshes) {
          m.position.y = baseY;
          m.scale.y = height;
          m.material.color.setHex(c.hex);
          m.material.transparent = opacity < 0.99;
          m.material.opacity = opacity;
          m.material.emissive.setHex(active ? 0xffcc55 : 0x000000);
          m.material.emissiveIntensity = active ? 0.35 : 0;
          if (m.userData?.edgeMat) {
            m.userData.edgeMat.color.setHex(active ? 0xfff5c0 : 0x081a2c);
            m.userData.edgeMat.opacity = active ? 0.95 : 0.48;
          }
        }
      } else {
        const rgb = parseHexColor(color);
        for (const ring of feat.rings) {
          // Extruded walls
          const wallStep = ring.length > 24 ? Math.ceil(ring.length / 20) : 1;
          for (let i = 0; i < ring.length; i += wallStep) {
            const p0 = ring[i];
            const p1 = ring[(i + wallStep) % ring.length];
            pushFace(
              [
                [p0[0], baseY, p0[1]],
                [p1[0], baseY, p1[1]],
                [p1[0], topY, p1[1]],
                [p0[0], topY, p0[1]],
              ],
              rgb,
              opacity * 0.9,
              null,
            );
          }
          // Lit top cap
          const topVerts = ring.map(([rx, rz]) => [rx, topY, rz]);
          pushFace(topVerts, rgb, opacity, active ? "#fff6cc" : "rgba(8,24,42,0.55)");
        }
      }

      // Record screen-projected top polygon for fast, deterministic click picking
      for (const ring of feat.rings) {
        const p2 = ring.map(([rx, rz]) => basis.project(rx, topY, rz));
        let avgZ = 0;
        for (const pt of p2) avgZ += pt[2];
        avgZ /= p2.length;
        hitsForKey.push({ id: feat.id, pts: p2, depth: avgZ, active });
      }
    }

    // Sort front-to-back (smallest camera depth first, active boosted)
    hitsForKey.sort((a, b) => (a.active === b.active ? a.depth - b.depth : a.active ? -1 : 1));
    lastGisHits.set(cacheKey, hitsForKey);
    gisHitsLocal.push(...hitsForKey);
    return centers;
  }

  function flush() {
    if (useGL) {
      // Hide unused pooled meshes
      for (const pool of [boxPool, cylPool, spherePool, sheetPool]) {
        for (let i = pool._used || 0; i < pool.length; i++) pool[i].visible = false;
      }
      const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
      const pw = Math.max(2, Math.round(w * dpr));
      const ph = Math.max(2, Math.round(h * dpr));
      if (glCanvas.width !== pw || glCanvas.height !== ph) {
        glRenderer.setSize(pw, ph, false);
      }

      let activeCam = glCamera;
      if (basis.orthoSpan > 0) {
        const spanX = basis.orthoSpan * Math.max(1, w / Math.max(1, h));
        const spanY = (spanX * h) / Math.max(1, w);
        Object.assign(glOrthoCam, { left: -spanX * 0.5, right: spanX * 0.5, top: spanY * 0.5, bottom: -spanY * 0.5 });
        glOrthoCam.position.set(basis.eye[0], basis.eye[1], basis.eye[2]);
        glOrthoCam.lookAt(basis.target[0], basis.target[1], basis.target[2]);
        glOrthoCam.updateProjectionMatrix();
        activeCam = glOrthoCam;
      } else {
        glCamera.fov = basis.fovDeg;
        glCamera.aspect = w / Math.max(1, h);
        glCamera.position.set(basis.eye[0], basis.eye[1], basis.eye[2]);
        glCamera.lookAt(basis.target[0], basis.target[1], basis.target[2]);
        glCamera.updateProjectionMatrix();
      }
      glRenderer.render(glScene, activeCam);
      ctx2d.drawImage(glCanvas, 0, 0, pw, ph, 0, 0, w, h);
    } else {
      // Depth-sorted Software3D painter (back-to-front)
      swDrawables.sort((a, b) => b.depth - a.depth);
      for (const d of swDrawables) d.draw(ctx2d);
    }

    // Draw crisp 3D-projected vector lines / grids / boundaries
    for (const ol of overlayLines) {
      const p2 = ol.pts.map((p) => basis.project(p[0], p[1], p[2]));
      ctx2d.beginPath();
      p2.forEach((pt, i) => (i ? ctx2d.lineTo(pt[0], pt[1]) : ctx2d.moveTo(pt[0], pt[1])));
      ctx2d.strokeStyle = ol.color;
      ctx2d.lineWidth = ol.width;
      ctx2d.setLineDash(ol.dash || []);
      ctx2d.stroke();
      ctx2d.setLineDash([]);
    }

    return {
      project: basis.project,
      isWebGL: useGL,
      pickGIS(px, py) {
        for (const h of gisHitsLocal) {
          if (pointInPoly2D(px, py, h.pts)) return h.id;
        }
        return null;
      },
    };
  }

  return {
    floorGrid,
    box3D,
    cylinder3D,
    sphere3D,
    tube3D,
    line3D,
    sheet3D,
    terrain3D,
    extrudeGIS,
    project: basis.project,
    flush,
  };
}

export function pickCachedGIS(cacheKey, px, py) {
  const hits = lastGisHits.get(cacheKey);
  if (!hits) return null;
  for (const h of hits) {
    if (pointInPoly2D(px, py, h.pts)) return h.id;
  }
  return null;
}
