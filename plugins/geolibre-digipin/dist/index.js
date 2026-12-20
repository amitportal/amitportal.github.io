var Je = Object.defineProperty;
var Ye = (n, e, t) => e in n ? Je(n, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : n[e] = t;
var G = (n, e, t) => Ye(n, typeof e != "symbol" ? e + "" : e, t);
const Ve = {
  minLat: 2.5,
  maxLat: 38.5,
  minLon: 63.5,
  maxLon: 99.5
}, He = {
  minLat: -90,
  maxLat: 90,
  minLon: -180,
  maxLon: 180
}, Oe = [
  ["F", "C", "9", "8"],
  ["J", "3", "2", "7"],
  ["K", "4", "5", "6"],
  ["L", "M", "P", "T"]
], F = 10, we = 2e4, Be = new Map(
  Oe.flatMap((n, e) => n.map((t, o) => [t, [e, o]]))
), ke = [
  2406,
  2534,
  2662,
  2790,
  2918,
  3046,
  3174,
  3302,
  3430
];
function De(n) {
  let e = "";
  for (let t = 0; t < n.length; t += 1) {
    const o = n.charCodeAt(t);
    let i = !1;
    for (let s = 0; s < ke.length; s += 1) {
      const l = ke[s];
      if (o >= l && o <= l + 9) {
        e += String(o - l), i = !0;
        break;
      }
    }
    i || (e += n[t]);
  }
  return e;
}
function J(n) {
  return n === "global" ? He : Ve;
}
function Y(n, e = "india") {
  if (typeof n != "string") return null;
  let t = De(n).trim().replace(/\./g, "-");
  if (!t) return null;
  let o = e, i = !1;
  if (/^digipin\s*:\s*/i.test(t) && (t = t.replace(/^digipin\s*:\s*/i, "").trim(), i = !0), /^(?:g|global)\s*[-:]\s*/i.test(t) && (t = t.replace(/^(?:g|global)\s*[-:]\s*/i, "").trim(), o = "global", i = !0), !t || /^-|-$|--/.test(t) || !/^[23456789CFJKLMPT\s-]+$/i.test(t)) return null;
  const s = t.replace(/[\s-]+/g, "").toUpperCase();
  if (s.length < 1 || s.length > F) return null;
  for (let l = 0; l < s.length; l += 1)
    if (!Be.has(s[l])) return null;
  return { code: s, boundsMode: o, explicitPrefix: i };
}
function ut(n) {
  var e;
  return ((e = Y(n, "india")) == null ? void 0 : e.code) ?? null;
}
function gt(n, e = "india") {
  return Y(n, e) !== null;
}
function qe(n, e = "india") {
  const t = Y(n, e);
  if (!t)
    throw new Error(`Invalid DIGIPIN code: ${n}`);
  const { code: o } = t;
  let i;
  return o.length <= 3 ? i = o : o.length <= 7 ? i = `${o.slice(0, 3)}-${o.slice(3)}` : i = `${o.slice(0, 3)}-${o.slice(3, 7)}-${o.slice(7)}`, t.boundsMode === "global" ? `G-${i}` : i;
}
function fe(n, e, t = F, o = "india") {
  if (!Number.isFinite(n) || !Number.isFinite(e))
    throw new Error("encodeDigipin: latitude and longitude must be finite numbers");
  const i = J(o);
  if (n < i.minLat || n > i.maxLat || e < i.minLon || e > i.maxLon)
    throw new Error(
      `encodeDigipin: coordinates (${n}, ${e}) fall outside ${o} DIGIPIN bounds [${i.minLat}..${i.maxLat}, ${i.minLon}..${i.maxLon}]`
    );
  if (!Number.isInteger(t) || t < 1 || t > F)
    throw new Error(`encodeDigipin: level must be an integer between 1 and ${F}`);
  let s = i.minLat, l = i.maxLat, r = i.minLon, d = i.maxLon, u = "";
  for (let c = 1; c <= t; c += 1) {
    const a = (l - s) / 4, g = (d - r) / 4;
    let m = 3, I = l, L = l - a;
    for (let C = 0; C < 4; C += 1) {
      if (n >= L && n <= I) {
        m = C;
        break;
      }
      I = L, L = I - a;
    }
    m === 3 && L < s && (L = s);
    let x = 3, b = r, y = r + g;
    for (let C = 0; C < 4; C += 1) {
      if (e >= b && e <= y) {
        x = C;
        break;
      }
      b = y, y = b + g;
    }
    x === 3 && y > d && (y = d), u += Oe[m][x], s = L, l = I, r = b, d = y;
  }
  return u;
}
function _(n, e = "india") {
  const t = Y(n, e);
  if (!t)
    throw new Error(`Invalid DIGIPIN code: ${n}`);
  const o = J(t.boundsMode);
  let i = o.minLat, s = o.maxLat, l = o.minLon, r = o.maxLon;
  for (let d = 0; d < t.code.length; d += 1) {
    const [u, c] = Be.get(t.code[d]), a = (s - i) / 4, g = (r - l) / 4, m = s - u * a, I = m - a, L = l + c * g, x = L + g;
    i = I, s = m, l = L, r = x;
  }
  return {
    code: t.code,
    displayCode: qe(t.code, t.boundsMode),
    boundsMode: t.boundsMode,
    level: t.code.length,
    lat: (i + s) / 2,
    lon: (l + r) / 2,
    south: i,
    north: s,
    west: l,
    east: r,
    bbox: [l, i, r, s]
  };
}
function ze(n, e = "india") {
  const t = Y(n, e);
  if (!t || t.code.length <= 1) return null;
  const o = t.code.slice(0, -1);
  return t.boundsMode === "global" ? `G-${o}` : o;
}
function Ue(n, e = "india") {
  const t = _(n, e), o = J(t.boundsMode), i = t.north - t.south, s = t.east - t.west, l = /* @__PURE__ */ new Set();
  for (const [r, d] of [
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1]
  ]) {
    const u = t.lat + r * i;
    let c = t.lon + d * s;
    if (u < o.minLat || u > o.maxLat) continue;
    if (t.boundsMode === "global")
      c < -180 && (c += 360), c > 180 && (c -= 360);
    else if (c < o.minLon || c > o.maxLon)
      continue;
    const a = fe(u, c, t.level, t.boundsMode);
    a !== t.code && l.add(t.boundsMode === "global" ? `G-${a}` : a);
  }
  return [...l];
}
function We(n) {
  const t = (n.north - n.south) * 111320;
  return { widthM: (n.east - n.west) * 111320 * Math.max(0.01, Math.cos(n.lat * Math.PI / 180)), heightM: t };
}
function Ke(n, e = "india") {
  const o = n - (e === "global" ? 2 : 0);
  return o < 4.5 ? 1 : o < 6.5 ? 2 : o < 8.5 ? 3 : o < 10.5 ? 4 : o < 12.5 ? 5 : o < 14.5 ? 6 : o < 16.5 ? 7 : o < 18.5 ? 8 : o < 20.5 ? 9 : 10;
}
function Fe(n, e = "india") {
  const t = Math.max(1, Math.min(F, Math.round(n))), o = e === "global" ? 1 : 0;
  return Math.max(2, (t - 1) * 2 + 2 + o);
}
function he(n) {
  const { widthM: e, heightM: t } = We(n);
  return {
    type: "Feature",
    id: n.displayCode,
    properties: {
      digipin: n.displayCode,
      code: n.code,
      level: n.level,
      domain: n.boundsMode,
      center_lat: Number(n.lat.toFixed(7)),
      center_lon: Number(n.lon.toFixed(7)),
      width_m: Number(e.toFixed(2)),
      height_m: Number(t.toFixed(2))
    },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [n.west, n.south],
          [n.east, n.south],
          [n.east, n.north],
          [n.west, n.north],
          [n.west, n.south]
        ]
      ]
    }
  };
}
function Xe(n, e, t = we, o = "india") {
  const i = J(o), s = Math.max(1, Math.min(F, Math.round(e))), l = Math.max(i.minLon, n[0]), r = Math.max(i.minLat, n[1]), d = Math.min(i.maxLon, n[2]), u = Math.min(i.maxLat, n[3]);
  if (l >= d || r >= u)
    return { type: "FeatureCollection", features: [] };
  const c = 4 ** s, a = (i.maxLat - i.minLat) / c, g = (i.maxLon - i.minLon) / c, m = Math.max(0, Math.floor((l - i.minLon) / g)), I = Math.min(c - 1, Math.floor((d - i.minLon - 1e-12) / g)), L = Math.max(0, Math.floor((r - i.minLat) / a)), x = Math.min(c - 1, Math.floor((u - i.minLat - 1e-12) / a)), b = I - m + 1, y = x - L + 1;
  if (b <= 0 || y <= 0)
    return { type: "FeatureCollection", features: [] };
  if (b * y > t)
    throw new RangeError(`DIGIPIN cell limit exceeded (${b * y} > ${t})`);
  const C = [];
  for (let p = m; p <= I; p += 1) {
    const S = i.minLon + (p + 0.5) * g;
    for (let D = L; D <= x; D += 1) {
      const P = i.minLat + (D + 0.5) * a, R = fe(P, S, s, o);
      C.push(he(_(R, o)));
    }
  }
  return { type: "FeatureCollection", features: C };
}
const Qe = /^([+-]?\d+(?:\.\d+)?)\s*°(?:\s*(\d+(?:\.\d+)?)\s*['′’])?(?:\s*(\d+(?:\.\d+)?)\s*(?:"|″|”|''))?\s*([NSEW])?$/i;
function Ae(n) {
  var d;
  const e = Qe.exec(n.trim());
  if (!e) return null;
  const t = Number(e[1]), o = e[2] !== void 0 ? Number(e[2]) : 0, i = e[3] !== void 0 ? Number(e[3]) : 0;
  if (!Number.isFinite(t) || !Number.isFinite(o) || !Number.isFinite(i) || o < 0 || o >= 60 || i < 0 || i >= 60) return null;
  let l = (t < 0 ? -1 : 1) * (Math.abs(t) + o / 60 + i / 3600);
  const r = (d = e[4]) == null ? void 0 : d.toUpperCase();
  return (r === "S" || r === "W") && (l = -Math.abs(l)), { value: l, hemi: r };
}
function et(n) {
  var s, l, r;
  const e = De(n).trim();
  if (!e) return null;
  const t = e.includes(",") ? e.split(",").map((d) => d.trim()) : ((s = e.match(/[+-]?\d+(?:\.\d+)?\s*°[^NSEW°]*[NSEW]?/gi)) == null ? void 0 : s.map((d) => d.trim())) ?? null;
  if (t && t.length === 2 && e.includes("°")) {
    const d = Ae(t[0]), u = Ae(t[1]);
    if (d && u) {
      let c = d.value, a = u.value;
      if ((d.hemi === "E" || d.hemi === "W") && (u.hemi === "N" || u.hemi === "S") && (c = u.value, a = d.value), Math.abs(c) <= 90 && Math.abs(a) <= 180)
        return { lat: c, lon: a };
    }
  }
  const i = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*([NS])?\s*(?:,|;|\s+)\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*([EW])?$/i.exec(e);
  if (i) {
    let d = Number(i[1]), u = Number(i[3]);
    if (((l = i[2]) == null ? void 0 : l.toUpperCase()) === "S" && (d = -Math.abs(d)), ((r = i[4]) == null ? void 0 : r.toUpperCase()) === "W" && (u = -Math.abs(u)), Number.isFinite(d) && Number.isFinite(u) && Math.abs(d) <= 90 && Math.abs(u) <= 180)
      return { lat: d, lon: u };
  }
  return null;
}
function Ze(n, e = "india") {
  const t = typeof n == "string" ? De(n).trim() : "";
  if (!t) return null;
  if (!/^(?:digipin\s*:|(?:g|global)\s*[-:])/i.test(t)) {
    const s = et(t);
    if (s) {
      const l = J(e), d = s.lat >= l.minLat && s.lat <= l.maxLat && s.lon >= l.minLon && s.lon <= l.maxLon ? _(fe(s.lat, s.lon, F, e), e) : null;
      return { kind: "coordinate", lat: s.lat, lon: s.lon, area: d };
    }
  }
  const i = Y(t, e);
  return i ? { kind: "digipin", area: _(i.code, i.boundsMode) } : null;
}
function Me(n) {
  const { widthM: e, heightM: t } = We(n), o = (i) => i >= 1e3 ? `${(i / 1e3).toFixed(i >= 1e4 ? 0 : 1)} km` : `${i.toFixed(1)} m`;
  return `${o(e)} × ${o(t)}`;
}
function tt(n) {
  const e = "digipin,code,level,domain,center_lat,center_lon,width_m,height_m", t = n.features.map((o) => {
    const i = o.properties;
    return [
      i.digipin,
      i.code,
      i.level,
      i.domain,
      i.center_lat,
      i.center_lon,
      i.width_m,
      i.height_m
    ].map((s) => String(s ?? "")).join(",");
  });
  return [e, ...t].join(`
`);
}
function nt(n) {
  var e, t, o, i;
  return n ? ((e = n.getMap) == null ? void 0 : e.call(n)) ?? ((t = n.getMapboxMap) == null ? void 0 : t.call(n)) ?? ((o = n.getArcgisControlMap) == null ? void 0 : o.call(n)) ?? ((i = n.getCesiumControlMap) == null ? void 0 : i.call(n)) ?? null : null;
}
const w = {
  showGrid: !0,
  boundsMode: "india",
  autoResolution: !0,
  resolution: 3,
  fillColor: "#0f766e",
  fillOpacity: 0.08,
  lineColor: "#0f766e",
  lineWidth: 1,
  showLabels: !0,
  includeParent: !1,
  includeNeighbors: !1
}, $ = "geolibre-digipin-grid-source", ue = "geolibre-digipin-grid-fill", ge = "geolibre-digipin-grid-line", z = "geolibre-digipin-grid-label", U = "geolibre-digipin-neighbors-source", Ne = "geolibre-digipin-neighbors-fill", Se = "geolibre-digipin-neighbors-line", Z = "geolibre-digipin-parent-source", Ee = "geolibre-digipin-parent-line", j = "geolibre-digipin-selected-source", pe = "geolibre-digipin-selected-fill", Pe = "geolibre-digipin-selected-line", it = [
  Pe,
  pe,
  Ee,
  Se,
  Ne,
  z,
  ge,
  ue
], ot = [j, Z, U, $], N = {
  type: "FeatureCollection",
  features: []
};
function Ge(n) {
  if (!n || typeof n != "object" || Array.isArray(n))
    return { ...w };
  const e = n, t = (o, i, s, l) => typeof o == "number" && Number.isFinite(o) ? Math.min(s, Math.max(i, o)) : l;
  return {
    showGrid: typeof e.showGrid == "boolean" ? e.showGrid : w.showGrid,
    boundsMode: e.boundsMode === "global" ? "global" : "india",
    autoResolution: typeof e.autoResolution == "boolean" ? e.autoResolution : w.autoResolution,
    resolution: Math.round(t(e.resolution, 1, F, w.resolution)),
    fillColor: typeof e.fillColor == "string" && e.fillColor.trim() ? e.fillColor : w.fillColor,
    fillOpacity: t(e.fillOpacity, 0, 1, w.fillOpacity),
    lineColor: typeof e.lineColor == "string" && e.lineColor.trim() ? e.lineColor : w.lineColor,
    lineWidth: t(e.lineWidth, 0.5, 6, w.lineWidth),
    showLabels: typeof e.showLabels == "boolean" ? e.showLabels : w.showLabels,
    includeParent: typeof e.includeParent == "boolean" ? e.includeParent : w.includeParent,
    includeNeighbors: typeof e.includeNeighbors == "boolean" ? e.includeNeighbors : w.includeNeighbors
  };
}
class st {
  constructor(e, t) {
    G(this, "app");
    G(this, "settings");
    G(this, "selected", null);
    G(this, "currentGrid", N);
    G(this, "stats", {
      activeLevel: w.resolution,
      cellCount: 0,
      limitExceeded: !1,
      outsideDomain: !1
    });
    G(this, "map", null);
    G(this, "appliedLabelMinZoom", null);
    G(this, "unsubBasemap", null);
    G(this, "listeners", /* @__PURE__ */ new Set());
    G(this, "onMoveEnd", () => {
      this.refreshGrid();
    });
    G(this, "onStyleLoad", () => {
      this.syncOverlay();
    });
    G(this, "onMapClick", (e) => {
      var r, d;
      if (!(e != null && e.lngLat) || (d = (r = this.app).getActiveMapTool) != null && d.call(r)) return;
      const { lng: t, lat: o } = e.lngLat, i = J(this.settings.boundsMode);
      if (o < i.minLat || o > i.maxLat || t < i.minLon || t > i.maxLon)
        return;
      const s = this.computeActiveLevel(), l = fe(o, t, s, this.settings.boundsMode);
      this.selectCell(_(l, this.settings.boundsMode), !1);
    });
    this.app = e, this.settings = Ge({ ...w, ...t });
  }
  subscribe(e) {
    return this.listeners.add(e), () => {
      this.listeners.delete(e);
    };
  }
  notify() {
    for (const e of this.listeners) e();
  }
  getSettings() {
    return { ...this.settings };
  }
  getSelected() {
    return this.selected;
  }
  getStats() {
    return { ...this.stats };
  }
  getCurrentGrid() {
    return this.currentGrid;
  }
  mount() {
    var e, t;
    this.attachToCurrentMap(), this.unsubBasemap = ((t = (e = this.app).onBasemapChange) == null ? void 0 : t.call(e, () => {
      this.syncOverlay();
    })) ?? null;
  }
  unmount() {
    var e;
    (e = this.unsubBasemap) == null || e.call(this), this.unsubBasemap = null, this.detachFromMap();
  }
  attachToCurrentMap() {
    var t, o, i, s, l, r;
    const e = nt(this.app);
    e !== this.map && (this.detachFromMap(), this.map = e, this.map && ((o = (t = this.map).on) == null || o.call(t, "moveend", this.onMoveEnd), (s = (i = this.map).on) == null || s.call(i, "style.load", this.onStyleLoad), (r = (l = this.map).on) == null || r.call(l, "click", this.onMapClick), this.syncOverlay()));
  }
  detachFromMap() {
    var e, t, o, i, s, l;
    this.map && ((t = (e = this.map).off) == null || t.call(e, "moveend", this.onMoveEnd), (i = (o = this.map).off) == null || i.call(o, "style.load", this.onStyleLoad), (l = (s = this.map).off) == null || l.call(s, "click", this.onMapClick), this.removeLayers(this.map), this.map = null);
  }
  removeLayers(e) {
    var t, o, i, s;
    for (const l of it)
      try {
        (t = e.getLayer) != null && t.call(e, l) && ((o = e.removeLayer) == null || o.call(e, l));
      } catch {
      }
    for (const l of ot)
      try {
        (i = e.getSource) != null && i.call(e, l) && ((s = e.removeSource) == null || s.call(e, l));
      } catch {
      }
    this.appliedLabelMinZoom = null;
  }
  ensureLayers(e) {
    var t, o, i, s, l, r, d, u, c, a, g, m, I, L, x, b, y, C, p, S, D, P, R, A;
    if (e.isStyleLoaded && !e.isStyleLoaded()) return !1;
    try {
      if ((t = e.getSource) != null && t.call(e, $) || (o = e.addSource) == null || o.call(e, $, { type: "geojson", data: N }), (i = e.getLayer) != null && i.call(e, ue) || (s = e.addLayer) == null || s.call(e, {
        id: ue,
        type: "fill",
        source: $,
        paint: {
          "fill-color": this.settings.fillColor,
          "fill-opacity": this.settings.fillOpacity
        }
      }), (l = e.getLayer) != null && l.call(e, ge) || (r = e.addLayer) == null || r.call(e, {
        id: ge,
        type: "line",
        source: $,
        paint: {
          "line-color": this.settings.lineColor,
          "line-width": this.settings.lineWidth
        }
      }), !((d = e.getLayer) != null && d.call(e, z))) {
        const k = Fe(this.stats.activeLevel, this.settings.boundsMode);
        (u = e.addLayer) == null || u.call(e, {
          id: z,
          type: "symbol",
          source: $,
          minzoom: k,
          layout: {
            "text-field": ["get", "digipin"],
            "text-size": 11,
            "text-allow-overlap": !1,
            visibility: this.settings.showGrid && this.settings.showLabels ? "visible" : "none"
          },
          paint: {
            "text-color": this.settings.lineColor,
            "text-halo-color": "#ffffff",
            "text-halo-width": 1.2
          }
        }), this.appliedLabelMinZoom = k;
      }
      return (c = e.getSource) != null && c.call(e, U) || (a = e.addSource) == null || a.call(e, U, { type: "geojson", data: N }), (g = e.getLayer) != null && g.call(e, Ne) || (m = e.addLayer) == null || m.call(e, {
        id: Ne,
        type: "fill",
        source: U,
        paint: { "fill-color": "#f59e0b", "fill-opacity": 0.14 }
      }), (I = e.getLayer) != null && I.call(e, Se) || (L = e.addLayer) == null || L.call(e, {
        id: Se,
        type: "line",
        source: U,
        paint: { "line-color": "#d97706", "line-width": 1.8 }
      }), (x = e.getSource) != null && x.call(e, Z) || (b = e.addSource) == null || b.call(e, Z, { type: "geojson", data: N }), (y = e.getLayer) != null && y.call(e, Ee) || (C = e.addLayer) == null || C.call(e, {
        id: Ee,
        type: "line",
        source: Z,
        paint: {
          "line-color": "#7c3aed",
          "line-width": 2.4,
          "line-dasharray": [3, 2]
        }
      }), (p = e.getSource) != null && p.call(e, j) || (S = e.addSource) == null || S.call(e, j, { type: "geojson", data: N }), (D = e.getLayer) != null && D.call(e, pe) || (P = e.addLayer) == null || P.call(e, {
        id: pe,
        type: "fill",
        source: j,
        paint: { "fill-color": "#e11d48", "fill-opacity": 0.18 }
      }), (R = e.getLayer) != null && R.call(e, Pe) || (A = e.addLayer) == null || A.call(e, {
        id: Pe,
        type: "line",
        source: j,
        paint: { "line-color": "#e11d48", "line-width": 3 }
      }), !0;
    } catch {
      return !1;
    }
  }
  applyPaint(e) {
    var t, o, i, s, l, r;
    try {
      (t = e.setPaintProperty) == null || t.call(e, ue, "fill-color", this.settings.fillColor), (o = e.setPaintProperty) == null || o.call(e, ue, "fill-opacity", this.settings.fillOpacity), (i = e.setPaintProperty) == null || i.call(e, ge, "line-color", this.settings.lineColor), (s = e.setPaintProperty) == null || s.call(e, ge, "line-width", this.settings.lineWidth), (l = e.setPaintProperty) == null || l.call(e, z, "text-color", this.settings.lineColor), (r = e.setLayoutProperty) == null || r.call(
        e,
        z,
        "visibility",
        this.settings.showGrid && this.settings.showLabels ? "visible" : "none"
      );
    } catch {
    }
  }
  computeActiveLevel() {
    var t, o;
    if (!this.settings.autoResolution) return this.settings.resolution;
    const e = (o = (t = this.map) == null ? void 0 : t.getZoom) == null ? void 0 : o.call(t);
    return typeof e == "number" && Number.isFinite(e) ? Ke(e, this.settings.boundsMode) : this.settings.resolution;
  }
  readViewportBounds() {
    var o, i, s, l;
    const e = (i = (o = this.app).getViewBounds) == null ? void 0 : i.call(o);
    if (e && e.length === 4 && e.every(Number.isFinite))
      return e;
    const t = (l = (s = this.map) == null ? void 0 : s.getBounds) == null ? void 0 : l.call(s);
    return t ? [t.getWest(), t.getSouth(), t.getEast(), t.getNorth()] : null;
  }
  updateSettings(e) {
    const t = this.settings.boundsMode;
    this.settings = Ge({ ...this.settings, ...e }), this.selected && t !== this.settings.boundsMode && (this.selected = null), this.syncOverlay(), this.notify();
  }
  selectCell(e, t = !1) {
    var o, i, s, l, r, d;
    this.selected = e, e && e.boundsMode !== this.settings.boundsMode && (this.settings = { ...this.settings, boundsMode: e.boundsMode }), e ? ((i = (o = this.app).setUrlParameters) == null || i.call(o, new URLSearchParams({ digipin: e.displayCode })), t && ((l = (s = this.app).fitBounds) == null || l.call(s, e.bbox))) : (d = (r = this.app).setUrlParameters) == null || d.call(r, new URLSearchParams()), this.syncOverlay(), this.notify();
  }
  syncLabelMinZoom(e, t) {
    var i, s;
    const o = Fe(t, this.settings.boundsMode);
    if (this.appliedLabelMinZoom !== o)
      try {
        typeof e.setLayerZoomRange == "function" ? (e.setLayerZoomRange(z, o, 24), this.appliedLabelMinZoom = o) : (i = e.getLayer) != null && i.call(e, z) && ((s = e.removeLayer) == null || s.call(e, z), this.appliedLabelMinZoom = null, this.stats = { ...this.stats, activeLevel: t }, this.ensureLayers(e), this.applyPaint(e));
      } catch {
      }
  }
  syncOverlay() {
    this.attachToCurrentMap();
    const e = this.map;
    if (!e) {
      this.notify();
      return;
    }
    this.stats = { ...this.stats, activeLevel: this.computeActiveLevel() }, this.ensureLayers(e) && (this.applyPaint(e), this.refreshGrid(), this.refreshSelection(e));
  }
  refreshGrid() {
    var l, r, d, u, c, a, g, m, I, L, x, b, y, C, p;
    const e = this.map, t = this.computeActiveLevel();
    if (e && this.syncLabelMinZoom(e, t), !this.settings.showGrid) {
      this.currentGrid = N, this.stats = { activeLevel: t, cellCount: 0, limitExceeded: !1, outsideDomain: !1 }, (d = (r = (l = e == null ? void 0 : e.getSource) == null ? void 0 : l.call(e, $)) == null ? void 0 : r.setData) == null || d.call(r, N), this.notify();
      return;
    }
    const o = this.readViewportBounds();
    if (!o) {
      this.currentGrid = N, this.stats = { activeLevel: t, cellCount: 0, limitExceeded: !1, outsideDomain: !1 }, (a = (c = (u = e == null ? void 0 : e.getSource) == null ? void 0 : u.call(e, $)) == null ? void 0 : c.setData) == null || a.call(c, N), this.notify();
      return;
    }
    const i = J(this.settings.boundsMode);
    if (!(o[0] < i.maxLon && o[2] > i.minLon && o[1] < i.maxLat && o[3] > i.minLat)) {
      this.currentGrid = N, this.stats = { activeLevel: t, cellCount: 0, limitExceeded: !1, outsideDomain: !0 }, (I = (m = (g = e == null ? void 0 : e.getSource) == null ? void 0 : g.call(e, $)) == null ? void 0 : m.setData) == null || I.call(m, N), this.notify();
      return;
    }
    try {
      const S = Xe(
        o,
        t,
        we,
        this.settings.boundsMode
      );
      this.currentGrid = S, this.stats = {
        activeLevel: t,
        cellCount: S.features.length,
        limitExceeded: !1,
        outsideDomain: !1
      }, (b = (x = (L = e == null ? void 0 : e.getSource) == null ? void 0 : L.call(e, $)) == null ? void 0 : x.setData) == null || b.call(x, S);
    } catch {
      this.currentGrid = N, this.stats = { activeLevel: t, cellCount: 0, limitExceeded: !0, outsideDomain: !1 }, (p = (C = (y = e == null ? void 0 : e.getSource) == null ? void 0 : y.call(e, $)) == null ? void 0 : C.setData) == null || p.call(C, N);
    }
    this.notify();
  }
  refreshSelection(e) {
    var t, o, i, s, l, r, d, u, c, a, g, m, I, L, x, b, y, C, p, S, D, P, R, A;
    if (!this.selected) {
      (i = (o = (t = e.getSource) == null ? void 0 : t.call(e, j)) == null ? void 0 : o.setData) == null || i.call(o, N), (r = (l = (s = e.getSource) == null ? void 0 : s.call(e, Z)) == null ? void 0 : l.setData) == null || r.call(l, N), (c = (u = (d = e.getSource) == null ? void 0 : d.call(e, U)) == null ? void 0 : u.setData) == null || c.call(u, N);
      return;
    }
    if ((m = (g = (a = e.getSource) == null ? void 0 : a.call(e, j)) == null ? void 0 : g.setData) == null || m.call(g, {
      type: "FeatureCollection",
      features: [he(this.selected)]
    }), this.settings.includeParent) {
      const k = ze(this.selected.displayCode, this.selected.boundsMode), W = k ? [he(_(k, this.selected.boundsMode))] : [];
      (x = (L = (I = e.getSource) == null ? void 0 : I.call(e, Z)) == null ? void 0 : L.setData) == null || x.call(L, {
        type: "FeatureCollection",
        features: W
      });
    } else
      (C = (y = (b = e.getSource) == null ? void 0 : b.call(e, Z)) == null ? void 0 : y.setData) == null || C.call(y, N);
    if (this.settings.includeNeighbors) {
      const k = Ue(this.selected.displayCode, this.selected.boundsMode).map(
        (W) => he(_(W, this.selected.boundsMode))
      );
      (D = (S = (p = e.getSource) == null ? void 0 : p.call(e, U)) == null ? void 0 : S.setData) == null || D.call(S, {
        type: "FeatureCollection",
        features: k
      });
    } else
      (A = (R = (P = e.getSource) == null ? void 0 : P.call(e, U)) == null ? void 0 : R.setData) == null || A.call(R, N);
  }
}
function Te(n) {
  var e;
  return typeof navigator < "u" && ((e = navigator.clipboard) != null && e.writeText) ? navigator.clipboard.writeText(n).then(
    () => !0,
    () => !1
  ) : Promise.resolve(!1);
}
function lt(n) {
  if (typeof window > "u") return `?digipin=${encodeURIComponent(n)}&plugin=geolibre-digipin`;
  const e = new URL(window.location.href);
  return e.searchParams.set("digipin", n), e.searchParams.set("plugin", "geolibre-digipin"), e.toString();
}
function rt(n, e, t) {
  const o = document.createElement("div");
  o.className = "gl-digipin-panel";
  const i = document.createElement("section");
  i.className = "gl-digipin-card";
  const s = document.createElement("h3");
  s.className = "gl-digipin-heading", s.textContent = "Search DIGIPIN or Coordinates";
  const l = document.createElement("form");
  l.className = "gl-digipin-search-row";
  const r = document.createElement("input");
  r.type = "text", r.className = "gl-digipin-input", r.placeholder = "39J-49LL-8T4, DIGIPIN: 39J-49, or lat, lon…", r.setAttribute("aria-label", "DIGIPIN or coordinates");
  const d = document.createElement("button");
  d.type = "submit", d.className = "gl-digipin-btn gl-digipin-btn-primary", d.textContent = "Go";
  const u = document.createElement("button");
  u.type = "button", u.className = "gl-digipin-btn", u.textContent = "Clear", l.append(r, d, u);
  const c = document.createElement("div");
  c.className = "gl-digipin-feedback";
  const a = document.createElement("div");
  a.className = "gl-digipin-selected", i.append(s, l, c, a);
  const g = document.createElement("section");
  g.className = "gl-digipin-card";
  const m = document.createElement("h3");
  m.className = "gl-digipin-heading", m.textContent = "DIGIPIN Grid Overlay";
  const I = de("Enable live grid overlay", (f) => {
    t.updateSettings({ showGrid: f });
  }), L = document.createElement("label");
  L.className = "gl-digipin-field";
  const x = document.createElement("span");
  x.textContent = "Grid domain";
  const b = document.createElement("select");
  b.className = "gl-digipin-select";
  const y = document.createElement("option");
  y.value = "india", y.textContent = "India Post Official (2.5°–38.5°N, 63.5°–99.5°E)";
  const C = document.createElement("option");
  C.value = "global", C.textContent = "Planetary 4×4 Extension (-90°–90°, -180°–180°)", b.append(y, C), b.onchange = () => {
    t.updateSettings({ boundsMode: b.value });
  }, L.append(x, b);
  const p = de("Automatic level from zoom", (f) => {
    t.updateSettings({ autoResolution: f });
  }), S = document.createElement("label");
  S.className = "gl-digipin-field";
  const D = document.createElement("span");
  D.textContent = "Level (1–10)";
  const P = document.createElement("select");
  P.className = "gl-digipin-select";
  for (let f = 1; f <= F; f += 1) {
    const M = document.createElement("option");
    M.value = String(f), M.textContent = `Level ${f}`, P.appendChild(M);
  }
  P.onchange = () => {
    t.updateSettings({ autoResolution: !1, resolution: Number(P.value) });
  }, S.append(D, P);
  const R = de("Show cell IDs", (f) => {
    t.updateSettings({ showLabels: f });
  }), A = de("Outline selected cell parent", (f) => {
    t.updateSettings({ includeParent: f });
  }), k = de("Highlight selected cell neighbors", (f) => {
    t.updateSettings({ includeNeighbors: f });
  }), W = document.createElement("div");
  W.className = "gl-digipin-inline";
  const be = document.createElement("label");
  be.className = "gl-digipin-mini-field", be.textContent = "Color";
  const V = document.createElement("input");
  V.type = "color", V.oninput = () => {
    t.updateSettings({ fillColor: V.value, lineColor: V.value });
  }, be.appendChild(V);
  const Le = document.createElement("label");
  Le.className = "gl-digipin-mini-field", Le.textContent = "Fill opacity";
  const T = document.createElement("input");
  T.type = "range", T.min = "0", T.max = "0.6", T.step = "0.02", T.oninput = () => {
    t.updateSettings({ fillOpacity: Number(T.value) });
  }, Le.appendChild(T), W.append(be, Le);
  const H = document.createElement("div");
  H.className = "gl-digipin-stats";
  const ye = document.createElement("div");
  ye.className = "gl-digipin-actions";
  const ee = document.createElement("button");
  ee.type = "button", ee.className = "gl-digipin-btn", ee.textContent = "Add Grid as Layer", ee.onclick = () => {
    const f = t.getCurrentGrid();
    if (!f.features.length) {
      c.textContent = "No grid cells currently in view to add as a layer.";
      return;
    }
    const { activeLevel: M } = t.getStats();
    e.addGeoJsonLayer(`DIGIPIN L${M} Grid`, f), c.textContent = `Added ${f.features.length} DIGIPIN L${M} cells as a GeoJSON layer.`;
  };
  const te = document.createElement("button");
  te.type = "button", te.className = "gl-digipin-btn", te.textContent = "Export GeoJSON", te.onclick = () => {
    var h;
    const f = t.getCurrentGrid();
    if (!f.features.length) return;
    const { activeLevel: M } = t.getStats();
    (h = e.exportTextFile) == null || h.call(e, `digipin-L${M}.geojson`, JSON.stringify(f, null, 2), {
      description: "GeoJSON",
      extensions: ["geojson"],
      mimeType: "application/geo+json"
    });
  };
  const ne = document.createElement("button");
  ne.type = "button", ne.className = "gl-digipin-btn", ne.textContent = "Export CSV", ne.onclick = () => {
    var h;
    const f = t.getCurrentGrid();
    if (!f.features.length) return;
    const { activeLevel: M } = t.getStats();
    (h = e.exportTextFile) == null || h.call(e, `digipin-L${M}.csv`, tt(f), {
      description: "CSV",
      extensions: ["csv"],
      mimeType: "text/csv"
    });
  }, ye.append(ee, te, ne), g.append(
    m,
    I.label,
    L,
    p.label,
    S,
    R.label,
    A.label,
    k.label,
    W,
    H,
    ye
  ), o.append(i, g), n.appendChild(o), l.onsubmit = (f) => {
    var q;
    f.preventDefault();
    const M = r.value.trim();
    if (!M) return;
    const h = Ze(M, t.getSettings().boundsMode);
    if (!h) {
      c.textContent = "Enter a valid DIGIPIN (e.g. 39J-49LL-8T4) or lat, lon coordinate.";
      return;
    }
    if (h.kind === "digipin") {
      c.textContent = `Resolved ${h.area.displayCode} (Level ${h.area.level}).`, t.selectCell(h.area, !0);
      return;
    }
    h.area ? (c.textContent = `Encoded (${h.lat.toFixed(5)}, ${h.lon.toFixed(5)}) → ${h.area.displayCode}.`, t.selectCell(h.area, !0)) : (c.textContent = `Coordinate (${h.lat.toFixed(5)}, ${h.lon.toFixed(5)}) is outside India Post DIGIPIN bounds (switch domain to Planetary 4×4 to encode globally).`, (q = e.fitBounds) == null || q.call(e, [h.lon - 0.01, h.lat - 0.01, h.lon + 0.01, h.lat + 0.01]));
  }, u.onclick = () => {
    r.value = "", c.textContent = "", t.selectCell(null, !1);
  };
  const Re = () => {
    const f = t.getSettings(), M = t.getStats(), h = t.getSelected();
    if (I.input.checked = f.showGrid, b.value = f.boundsMode, p.input.checked = f.autoResolution, P.value = String(f.autoResolution ? M.activeLevel : f.resolution), P.disabled = f.autoResolution, R.input.checked = f.showLabels, A.input.checked = f.includeParent, k.input.checked = f.includeNeighbors, V.value = f.lineColor, T.value = String(f.fillOpacity), f.showGrid ? M.outsideDomain ? H.textContent = "Current map view is outside India Post DIGIPIN bounds (2.5°–38.5°N, 63.5°–99.5°E)." : M.limitExceeded ? H.textContent = `View exceeds the ${we.toLocaleString()} cell cap for L${M.activeLevel}. Zoom in or choose a coarser level.` : H.textContent = `Level L${M.activeLevel} · ${M.cellCount.toLocaleString()} cells in view. Click any cell on the map to inspect.` : H.textContent = "Grid overlay paused (click map or search a DIGIPIN anytime).", a.replaceChildren(), !h) {
      const E = document.createElement("p");
      E.className = "gl-digipin-hint", E.textContent = "Click the map or search above to inspect a DIGIPIN cell.", a.appendChild(E);
      return;
    }
    const q = document.createElement("div");
    q.className = "gl-digipin-code-banner";
    const _e = document.createElement("code");
    _e.textContent = h.displayCode;
    const Ce = document.createElement("span");
    Ce.className = "gl-digipin-badge", Ce.textContent = `L${h.level} · ${Me(h)}`, q.append(_e, Ce);
    const xe = document.createElement("div");
    xe.className = "gl-digipin-meta", xe.textContent = `Center: ${h.lat.toFixed(6)}, ${h.lon.toFixed(6)}`;
    const Ie = document.createElement("div");
    Ie.className = "gl-digipin-actions";
    const ie = document.createElement("button");
    ie.type = "button", ie.className = "gl-digipin-btn", ie.textContent = "Copy DIGIPIN", ie.onclick = () => {
      Te(h.displayCode).then((E) => {
        c.textContent = E ? `Copied ${h.displayCode}.` : h.displayCode;
      });
    };
    const oe = document.createElement("button");
    oe.type = "button", oe.className = "gl-digipin-btn", oe.textContent = "Copy Link", oe.onclick = () => {
      const E = lt(h.displayCode);
      Te(E).then((K) => {
        c.textContent = K ? "Copied shareable ?digipin= link." : E;
      });
    };
    const se = document.createElement("button");
    se.type = "button", se.className = "gl-digipin-btn", se.textContent = "Zoom", se.onclick = () => {
      var E;
      return (E = e.fitBounds) == null ? void 0 : E.call(e, h.bbox);
    };
    const le = document.createElement("button");
    le.type = "button", le.className = "gl-digipin-btn", le.textContent = "Add Layer", le.onclick = () => {
      e.addGeoJsonLayer(`DIGIPIN ${h.displayCode}`, {
        type: "FeatureCollection",
        features: [he(h)]
      }), c.textContent = `Added ${h.displayCode} as a GeoJSON layer.`;
    }, Ie.append(ie, oe, se, le), a.append(q, xe, Ie);
    const ve = ze(h.displayCode, h.boundsMode), $e = Ue(h.displayCode, h.boundsMode);
    if (ve || $e.length > 0) {
      const E = document.createElement("div");
      if (E.className = "gl-digipin-chips", ve) {
        const K = _(ve, h.boundsMode), O = document.createElement("button");
        O.type = "button", O.className = "gl-digipin-chip", O.textContent = `Parent: ${K.displayCode}`, O.onclick = () => t.selectCell(K, !0), E.appendChild(O);
      }
      for (const K of $e) {
        const O = _(K, h.boundsMode), re = document.createElement("button");
        re.type = "button", re.className = "gl-digipin-chip", re.textContent = O.displayCode, re.onclick = () => t.selectCell(O, !0), E.appendChild(re);
      }
      a.appendChild(E);
    }
  };
  Re();
  const je = t.subscribe(Re);
  return () => {
    je(), o.remove();
  };
}
function de(n, e) {
  const t = document.createElement("label");
  t.className = "gl-digipin-check";
  const o = document.createElement("input");
  o.type = "checkbox", o.onchange = () => e(o.checked);
  const i = document.createElement("span");
  return i.textContent = n, t.append(o, i), { label: t, input: o };
}
const Q = "geolibre-digipin", ce = "geolibre-digipin-panel";
let v = null, ae = null, B = null, me = "top-right", X = [];
function dt(n) {
  let e = null;
  return {
    onAdd() {
      e = document.createElement("div"), e.className = "maplibregl-ctrl maplibregl-ctrl-group";
      const t = document.createElement("button");
      return t.type = "button", t.className = "gl-digipin-fallback-btn", t.textContent = "DIGIPIN", t.title = "Toggle DIGIPIN Grid Overlay", t.onclick = () => {
        const o = n.getSettings();
        n.updateSettings({ showGrid: !o.showGrid });
      }, e.appendChild(t), e;
    },
    onRemove() {
      e == null || e.remove(), e = null;
    }
  };
}
function ct(n, e) {
  var r, d, u, c;
  const t = [], o = (r = n.registerAssistantToolSpec) == null ? void 0 : r.call(
    n,
    {
      name: "digipin_encode",
      description: "Encode a WGS84 latitude/longitude into an official India Post DIGIPIN (Levels 1-10) or experimental global G-DIGIPIN.",
      inputSchema: {
        type: "object",
        properties: {
          lat: { type: "number", description: "Latitude in decimal degrees" },
          lon: { type: "number", description: "Longitude in decimal degrees" },
          level: { type: "integer", minimum: 1, maximum: 10, default: 10 },
          boundsMode: { type: "string", enum: ["india", "global"], default: "india" }
        },
        required: ["lat", "lon"]
      },
      execute: (a) => {
        const g = Number(a.lat), m = Number(a.lon), I = typeof a.level == "number" ? Math.round(a.level) : F, L = a.boundsMode === "global" ? "global" : "india", x = fe(g, m, I, L), b = _(x, L);
        return {
          digipin: b.displayCode,
          code: b.code,
          level: b.level,
          boundsMode: b.boundsMode,
          center: [b.lon, b.lat],
          bbox: b.bbox,
          size: Me(b)
        };
      }
    },
    Q
  );
  o && t.push(o);
  const i = (d = n.registerAssistantToolSpec) == null ? void 0 : d.call(
    n,
    {
      name: "digipin_decode",
      description: "Decode a DIGIPIN code (e.g. 39J-49LL-8T4) into WGS84 center and bounding box.",
      inputSchema: {
        type: "object",
        properties: {
          digipin: { type: "string", description: "DIGIPIN code (Levels 1-10)" }
        },
        required: ["digipin"]
      },
      execute: (a) => {
        const g = _(String(a.digipin ?? ""), e.getSettings().boundsMode);
        return {
          digipin: g.displayCode,
          code: g.code,
          level: g.level,
          boundsMode: g.boundsMode,
          center: [g.lon, g.lat],
          bbox: g.bbox,
          size: Me(g)
        };
      }
    },
    Q
  );
  i && t.push(i);
  const s = (u = n.registerAssistantToolSpec) == null ? void 0 : u.call(
    n,
    {
      name: "digipin_zoom_to",
      description: "Decode, highlight, and zoom the GeoLibre map to a DIGIPIN cell.",
      inputSchema: {
        type: "object",
        properties: {
          digipin: { type: "string", description: "DIGIPIN code (e.g. 39J-49LL-8T4)" }
        },
        required: ["digipin"]
      },
      execute: (a) => {
        const g = Ze(String(a.digipin ?? ""), e.getSettings().boundsMode);
        if (!g || g.kind !== "digipin")
          throw new Error(`Invalid DIGIPIN code: ${String(a.digipin ?? "")}`);
        return e.selectCell(g.area, !0), {
          zoomed: !0,
          digipin: g.area.displayCode,
          center: [g.area.lon, g.area.lat],
          bbox: g.area.bbox
        };
      }
    },
    Q
  );
  s && t.push(s);
  const l = (c = n.registerAssistantGuidance) == null ? void 0 : c.call(
    n,
    "When the user asks to encode, decode, inspect, or zoom to an India Post DIGIPIN code (e.g. 39J-49LL-8T4), prefer the digipin_encode, digipin_decode, and digipin_zoom_to tools.",
    Q
  );
  return l && t.push(l), t;
}
const ht = {
  id: Q,
  name: "DIGIPIN Grid & Search",
  version: "0.1.1",
  engines: ["maplibre", "mapbox", "cesium", "arcgis"],
  urlParameterNames: ["digipin"],
  activate(n) {
    var t, o;
    if (v = new st(n, ae ?? void 0), v.mount(), X = [], n.registerRightPanel) {
      const i = n.registerRightPanel({
        id: ce,
        title: "DIGIPIN Grid & Search",
        defaultWidth: 340,
        render: (s) => rt(s, n, v)
      });
      X.push(i), (t = n.openRightPanel) == null || t.call(n, ce);
    } else
      B = dt(v), n.addMapControl(B, me);
    const e = (o = n.registerMenuContribution) == null ? void 0 : o.call(n, {
      id: `${Q}-controls`,
      menu: "controls",
      items: [
        {
          id: "open-panel",
          label: "Open DIGIPIN Grid & Search",
          onSelect: () => {
            var i;
            return (i = n.openRightPanel) == null ? void 0 : i.call(n, ce);
          }
        },
        {
          id: "toggle-grid",
          label: "Toggle DIGIPIN Grid Overlay",
          onSelect: () => {
            if (!v) return;
            const i = v.getSettings();
            v.updateSettings({ showGrid: !i.showGrid });
          }
        }
      ]
    });
    e && X.push(e), X.push(...ct(n, v));
  },
  handleUrlParameters(n, e) {
    var s, l;
    const t = (s = e.get("digipin")) == null ? void 0 : s.trim();
    if (!t || !v) return;
    const o = Y(t, v.getSettings().boundsMode);
    if (!o) return;
    const i = _(o.code, o.boundsMode);
    v.selectCell(i, !0), (l = n.openRightPanel) == null || l.call(n, ce);
  },
  deactivate(n) {
    var e;
    for (const t of X) t();
    X = [], (e = n.closeRightPanel) == null || e.call(n, ce), B && (n.removeMapControl(B), B = null), v && (ae = v.getSettings(), v.unmount(), v = null);
  },
  getMapControlPosition() {
    return me;
  },
  setMapControlPosition(n, e) {
    me = e, B && (n.removeMapControl(B), n.addMapControl(B, me));
  },
  getProjectState() {
    return (v == null ? void 0 : v.getSettings()) ?? ae ?? void 0;
  },
  applyProjectState(n, e) {
    return !e || typeof e != "object" || Array.isArray(e) ? !1 : (ae = Ge(e), v == null || v.updateSettings(ae), !0);
  }
};
export {
  w as DEFAULT_DIGIPIN_SETTINGS,
  Oe as DIGIPIN_GRID,
  F as DIGIPIN_MAX_LEVEL,
  we as DIGIPIN_VIEWPORT_CELL_LIMIT,
  He as GLOBAL_DIGIPIN_BOUNDS,
  Ve as INDIA_DIGIPIN_BOUNDS,
  _ as decodeDigipin,
  ht as default,
  he as digipinCellFeature,
  We as digipinCellSizeMeters,
  tt as digipinCollectionToCsv,
  Xe as digipinGridForBounds,
  Fe as digipinLabelMinZoom,
  Ue as digipinNeighbors,
  ze as digipinParent,
  Ke as digipinResolutionForZoom,
  J as domainBoundsFor,
  fe as encodeDigipin,
  Me as formatCellSizeLabel,
  qe as formatDigipinDisplay,
  gt as isValidDigipin,
  ut as normalizeDigipin,
  Ge as normalizeDigipinSettings,
  Y as normalizeDigipinToken,
  De as normalizeIndicDigits,
  et as parseCoordinateInput,
  Ze as parseSearchInput,
  ht as plugin
};
