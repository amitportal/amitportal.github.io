#!/usr/bin/env python3
"""Compile compact verified 36-state map bundles for amitportal.github.io.

Reads verified open GeoJSON and JSON releases for all 36 Indian States and
Union Territories from the sibling India Open Delimitation checkout and writes:
  - data/india_outline.json          (all 36 states clickable map)
  - data/india-states/<slug>.json    (lazy-loaded per-state districts, ACs, PCs,
                                      ESRE 4-gate audit, reservations, and rivers)

Uses Python 3.12 standard library only.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT.parent / "india-open-delimitation" / "web" / "data"
OUTLINE_PATH = ROOT / "data" / "india_outline.json"
STATES_DIR = ROOT / "data" / "india-states"

MULTI_ISLAND_SLUGS = {"andaman-nicobar", "lakshadweep", "dnhdd", "puducherry", "west-bengal", "gujarat"}


def _dist_pt_seg(p: list[float], a: list[float], b: list[float]) -> float:
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    if dx == 0.0 and dy == 0.0:
        return math.hypot(p[0] - a[0], p[1] - a[1])
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    return math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))


def _rdp(pts: list[list[float]], eps: float) -> list[list[float]]:
    if len(pts) <= 4:
        return pts
    max_d = -1.0
    idx = 0
    a, b = pts[0], pts[-1]
    for i in range(1, len(pts) - 1):
        d = _dist_pt_seg(pts[i], a, b)
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = _rdp(pts[: idx + 1], eps)
        right = _rdp(pts[idx:], eps)
        return left[:-1] + right
    return [a, b]


def _ring_area(ring: list[list[float]]) -> float:
    area = 0.0
    for i in range(len(ring) - 1):
        area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return abs(area) * 0.5


def _ring_centroid(ring: list[list[float]], dec: int = 3) -> list[float]:
    if not ring:
        return [0.0, 0.0]
    pts = ring[:-1] if len(ring) > 1 and ring[0] == ring[-1] else ring
    n = max(1, len(pts))
    return [round(sum(p[0] for p in pts) / n, dec), round(sum(p[1] for p in pts) / n, dec)]


def _simplify_ring(ring: list[list[float]], eps: float, dec: int) -> list[list[float]]:
    if len(ring) <= 5:
        return [[round(c[0], dec), round(c[1], dec)] for c in ring]
    closed = ring[0] == ring[-1]
    pts = ring[:-1] if closed else ring
    simp = _rdp(pts, eps)
    if len(simp) < 3:
        step = max(1, len(pts) // 4)
        simp = pts[::step]
    rounded = [[round(c[0], dec), round(c[1], dec)] for c in simp]
    if closed and rounded and rounded[0] != rounded[-1]:
        rounded.append(rounded[0])
    return rounded


def _simplify_polygons(geom: dict, eps: float, dec: int, max_rings: int = 1) -> list[list[list[float]]]:
    rings: list[list[list[float]]] = []
    gt = geom.get("type")
    coords = geom.get("coordinates", [])
    if gt == "Polygon" and coords:
        rings.append(coords[0])
    elif gt == "MultiPolygon":
        for poly in coords:
            if poly and poly[0]:
                rings.append(poly[0])
    rings.sort(key=_ring_area, reverse=True)
    out: list[list[list[float]]] = []
    for r in rings[:max_rings]:
        sr = _simplify_ring(r, eps, dec)
        if len(sr) >= 3:
            out.append(sr)
    return out


def _simplify_lines(geom: dict, eps: float, dec: int) -> list[list[list[float]]]:
    lines: list[list[list[float]]] = []
    gt = geom.get("type")
    coords = geom.get("coordinates", [])
    raw = [coords] if gt == "LineString" else (coords if gt == "MultiLineString" else [])
    for seg in raw:
        if len(seg) < 2:
            continue
        simp = _rdp(seg, eps)
        if len(simp) >= 2:
            lines.append([[round(c[0], dec), round(c[1], dec)] for c in simp])
    return lines


def _bbox_of_rings(ring_lists: list[list[list[list[float]]]], dec: int) -> list[float]:
    xs: list[float] = []
    ys: list[float] = []
    for rings in ring_lists:
        for r in rings:
            for pt in r:
                xs.append(pt[0])
                ys.append(pt[1])
    if not xs:
        return [68.0, 6.0, 97.5, 37.2]
    return [round(min(xs), dec), round(min(ys), dec), round(max(xs), dec), round(max(ys), dec)]


def build_all(source: Path) -> None:
    summary = json.loads((source / "india" / "summary.json").read_text(encoding="utf-8"))
    states_geo = json.loads((source / "india" / "states.geojson").read_text(encoding="utf-8"))
    summary_by_slug = {s["slug"]: s for s in summary["states"]}

    # 1. Build all-India 36-state clickable outline
    outline_states = []
    for feat in states_geo["features"]:
        props = feat["properties"]
        slug = props["slug"]
        s = summary_by_slug[slug]
        max_r = 5 if slug in MULTI_ISLAND_SLUGS else 2
        eps = 0.015 if slug in {"goa", "delhi", "chandigarh", "sikkim", "dnhdd", "puducherry", "lakshadweep"} else 0.045
        rings = _simplify_polygons(feat["geometry"], eps=eps, dec=2, max_rings=max_r)
        outline_states.append(
            {
                "slug": slug,
                "name": s["name"],
                "pop_2011": s["pop_2011"],
                "pop_2026": s["pop_2026"],
                "proposed_ac_2011": s["proposed_ac_2011"],
                "proposed_pc_2011": s["proposed_pc_2011"],
                "approx_ac_2026": s["approx_ac_2026"],
                "approx_pc_2026": s["approx_pc_2026"],
                "esre_seats": s["esre_seats"],
                "mean_district_iou": round(float(s["mean_district_iou"]), 1),
                "max_ac_dev_pct": round(float(s["max_ac_dev_pct"]), 2),
                "max_pc_dev_pct": round(float(s["max_pc_dev_pct"]), 2),
                "districts": s["districts"],
                "sha256": str(s.get("frozen_sha256", ""))[:16],
                "centroid": [round(float(s["centroid"][0]), 2), round(float(s["centroid"][1]), 2)],
                "rings": rings,
            }
        )
    outline_states.sort(key=lambda item: item["name"])
    india_bbox = _bbox_of_rings([st["rings"] for st in outline_states], dec=2)
    outline_payload = {
        "bbox": india_bbox,
        "total_states_uts": summary["total_states_uts"],
        "india_pop_2011": summary["india_pop_2011"],
        "india_pop_2026": summary["india_pop_2026"],
        "states": outline_states,
    }
    OUTLINE_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTLINE_PATH.write_text(
        json.dumps(outline_payload, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    # 2. Build compact per-state bundles for all 36 States & Union Territories
    STATES_DIR.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    for s in summary["states"]:
        slug = s["slug"]
        sdir = source / slug
        dist_fc = json.loads((sdir / "districts.geojson").read_text(encoding="utf-8"))
        ac_fc = json.loads((sdir / "assembly.geojson").read_text(encoding="utf-8"))
        pc_fc = json.loads((sdir / "parliament.geojson").read_text(encoding="utf-8"))
        rep = json.loads((sdir / "report.json").read_text(encoding="utf-8"))
        esre_raw = json.loads((sdir / "esre_audit.json").read_text(encoding="utf-8"))

        # Determine scale-adaptive simplification tolerance
        raw_rings = [_simplify_polygons(f["geometry"], eps=0.0005, dec=4, max_rings=1) for f in pc_fc["features"]]
        rough_bbox = _bbox_of_rings(raw_rings, dec=4)
        span = max(rough_bbox[2] - rough_bbox[0], rough_bbox[3] - rough_bbox[1], 0.04)
        ac_n = len(ac_fc["features"])
        large = ac_n > 150
        eps_dist = span * (0.0082 if large else 0.0052)
        eps_ac = span * (0.0078 if large else 0.0048)
        eps_pc = span * (0.0085 if large else 0.0055)
        dec = 4 if span < 0.8 else 3
        max_multi = 3 if slug in MULTI_ISLAND_SLUGS else 1

        districts = []
        for feat in dist_fc["features"]:
            p = feat["properties"]
            rings = _simplify_polygons(feat["geometry"], eps=eps_dist, dec=dec, max_rings=max_multi)
            if not rings:
                continue
            districts.append(
                {
                    "code": p["district_code"],
                    "name": p["district_name"],
                    "is_esre": bool(p.get("is_esre", False)),
                    "ac_seats": int(p.get("ac_seats", 0)),
                    "pop": int(p.get("proposed_population", 0)),
                    "iou": round(float(p.get("area_iou", 0)) * 100, 1),
                    "centroid": _ring_centroid(rings[0], dec=dec),
                    "rings": rings,
                }
            )

        assembly = []
        for feat in ac_fc["features"]:
            p = feat["properties"]
            rings = _simplify_polygons(feat["geometry"], eps=eps_ac, dec=dec, max_rings=1)
            if not rings:
                continue
            assembly.append(
                {
                    "id": p["id"],
                    "name": p["name"],
                    "district": p.get("district_name", ""),
                    "pc_id": p.get("pc_id", ""),
                    "is_esre": bool(p.get("is_esre", False)),
                    "pop": int(p.get("population", 0)),
                    "dev_pct": round(float(p.get("deviation_pct", 0)), 2),
                    "category": p.get("category", "GEN"),
                    "women": bool(p.get("women_reserved", False)),
                    "centroid": _ring_centroid(rings[0], dec=dec),
                    "rings": rings,
                }
            )

        parliament = []
        for feat in pc_fc["features"]:
            p = feat["properties"]
            rings = _simplify_polygons(feat["geometry"], eps=eps_pc, dec=dec, max_rings=max_multi)
            if not rings:
                continue
            parliament.append(
                {
                    "id": p["id"],
                    "name": p["name"],
                    "ac_count": int(p.get("ac_count", 0)),
                    "pop": int(p.get("population", 0)),
                    "dev_pct": round(float(p.get("deviation_pct", 0)), 2),
                    "category": p.get("category", "GEN"),
                    "women": bool(p.get("women_reserved", False)),
                    "centroid": _ring_centroid(rings[0], dec=dec),
                    "rings": rings,
                }
            )

        esre_audit = [
            {
                "id": r["region_id"],
                "name": r["region_name"],
                "pop": int(r["population"]),
                "density": round(float(r["density_per_km2"]), 2),
                "frontier_pct": round(float(r["frontier_lulc_share"]) * 100, 1),
                "travel_min": round(float(r["worst_season_travel_minutes"]), 1),
                "corridors": int(r["all_weather_corridors"]),
                "barrier_pct": round(float(r["boundary_barrier_share"]) * 100, 1),
                "domination_pct": round(float(r["external_domination_share"]) * 100, 1),
                "gates": [
                    bool(r["passes_sparsity"]),
                    bool(r["passes_reachability"]),
                    bool(r["passes_barrier"]),
                    bool(r["passes_domination"]),
                ],
                "certified": bool(r["certified"]),
            }
            for r in esre_raw
        ]

        # Optional compact CWC rivers (keep top longest strokes so maps stay crisp & light)
        rivers: list[list[list[float]]] = []
        ctx_path = sdir / "context_layers.geojson"
        if ctx_path.exists():
            ctx_fc = json.loads(ctx_path.read_text(encoding="utf-8"))
            raw_rivers = []
            for feat in ctx_fc.get("features", []):
                if feat.get("properties", {}).get("layer") != "major_river":
                    continue
                for line in _simplify_lines(feat["geometry"], eps=span * 0.012, dec=dec):
                    length = sum(
                        math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])
                        for i in range(len(line) - 1)
                    )
                    if length >= span * 0.03:
                        raw_rivers.append((length, line))
            raw_rivers.sort(key=lambda pair: pair[0], reverse=True)
            rivers = [line for _, line in raw_rivers[:28]]

        bbox = _bbox_of_rings(
            [d["rings"] for d in districts] + [p["rings"] for p in parliament],
            dec=dec,
        )

        # Verify population and seat counts match release report
        assert len(assembly) == rep["assembly_seats"], f"AC count mismatch for {slug}"
        assert len(parliament) == rep["parliament_seats"], f"PC count mismatch for {slug}"
        assert sum(pc["pop"] for pc in parliament) == rep["population"], f"Population mismatch for {slug}"

        bundle = {
            "slug": slug,
            "name": rep.get("state_name", s["name"]),
            "bbox": bbox,
            "population": rep["population"],
            "pop_2026": s["pop_2026"],
            "atom_count": rep.get("atom_count", 0),
            "district_count": rep.get("district_count", len(districts)),
            "assembly_seats": rep["assembly_seats"],
            "parliament_seats": rep["parliament_seats"],
            "approx_ac_2026": s["approx_ac_2026"],
            "approx_pc_2026": s["approx_pc_2026"],
            "mean_district_iou": round(float(rep.get("mean_district_area_iou", 0)) * 100, 1),
            "max_ac_dev_pct": round(float(rep.get("max_non_esre_ac_deviation_pct", 0)), 2),
            "max_pc_dev_pct": round(float(rep.get("max_pc_deviation_pct", 0)), 2),
            "frozen_sha256": rep["frozen_assignments_sha256"],
            "reservations": rep.get("reservations_summary", {}),
            "districts": districts,
            "assembly": assembly,
            "parliament": parliament,
            "esre_audit": esre_audit,
            "rivers": rivers,
        }
        out_path = STATES_DIR / f"{slug}.json"
        text = json.dumps(bundle, separators=(",", ":"), ensure_ascii=False) + "\n"
        out_path.write_text(text, encoding="utf-8")
        total_bytes += len(text.encode("utf-8"))

    outline_kb = OUTLINE_PATH.stat().st_size / 1024
    print(f"Wrote {OUTLINE_PATH.relative_to(ROOT)} ({outline_kb:.1f} KB, {len(outline_states)} states)")
    print(f"Wrote 36 state bundles in {STATES_DIR.relative_to(ROOT)}/ ({total_bytes / 1024:.1f} KB total)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    args = parser.parse_args()
    build_all(args.source)


if __name__ == "__main__":
    main()
