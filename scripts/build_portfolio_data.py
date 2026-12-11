#!/usr/bin/env python3
"""Compile compact public benchmark data for amitportal.github.io.

Reads verified open artifacts from local public sibling repositories and writes
data/portfolio_benchmarks.json using Python 3.12 standard library only.
"""

from __future__ import annotations

import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = ROOT.parent

DELIM_WEB = HOME / "india-open-delimitation" / "web" / "data"
DISCOURSE_ROOT = HOME / "india-delimitation-discourse-audit"
UNROLL_EVAL = HOME / "india-erolls-unroll" / "evaluations"
OUT_PATH = ROOT / "data" / "portfolio_benchmarks.json"


def _dist_point_segment(p: list[float], a: list[float], b: list[float]) -> float:
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    if dx == 0.0 and dy == 0.0:
        return math.hypot(p[0] - a[0], p[1] - a[1])
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    return math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))


def _rdp(pts: list[list[float]], eps: float) -> list[list[float]]:
    if len(pts) <= 3:
        return pts
    max_d = -1.0
    idx = 0
    a, b = pts[0], pts[-1]
    for i in range(1, len(pts) - 1):
        d = _dist_point_segment(pts[i], a, b)
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = _rdp(pts[: idx + 1], eps)
        right = _rdp(pts[idx:], eps)
        return left[:-1] + right
    return [a, b]


def simplify_ring(ring: list[list[float]], eps: float = 0.018) -> list[list[float]]:
    if len(ring) <= 5:
        return [[round(c[0], 3), round(c[1], 3)] for c in ring]
    closed = ring[0] == ring[-1]
    pts = ring[:-1] if closed else ring
    simp = _rdp(pts, eps)
    if len(simp) < 3:
        step = max(1, len(pts) // 4)
        simp = pts[::step]
    rounded = [[round(c[0], 3), round(c[1], 3)] for c in simp]
    if closed and rounded[0] != rounded[-1]:
        rounded.append(rounded[0])
    return rounded


def ring_area(ring: list[list[float]]) -> float:
    area = 0.0
    for i in range(len(ring) - 1):
        area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return abs(area) * 0.5


def simplify_geometry(geom: dict, eps: float = 0.018) -> list[list[list[float]]]:
    """Return simplified outer polygon rings sorted by descending area."""
    rings: list[list[list[float]]] = []
    gtype = geom.get("type")
    coords = geom.get("coordinates", [])
    if gtype == "Polygon" and coords:
        rings.append(coords[0])
    elif gtype == "MultiPolygon":
        for poly in coords:
            if poly:
                rings.append(poly[0])
    rings.sort(key=ring_area, reverse=True)
    kept = rings[:1] if rings else []
    return [simplify_ring(r, eps=eps) for r in kept]


def ring_centroid(ring: list[list[float]]) -> list[float]:
    if not ring:
        return [0.0, 0.0]
    pts = ring[:-1] if len(ring) > 1 and ring[0] == ring[-1] else ring
    x = sum(p[0] for p in pts) / len(pts)
    y = sum(p[1] for p in pts) / len(pts)
    return [round(x, 3), round(y, 3)]


def build_delimitation_section() -> dict:
    summary = json.loads((DELIM_WEB / "india" / "summary.json").read_text(encoding="utf-8"))
    hp_report = json.loads((DELIM_WEB / "himachal" / "report.json").read_text(encoding="utf-8"))
    hp_esre = json.loads((DELIM_WEB / "himachal" / "esre_audit.json").read_text(encoding="utf-8"))
    hp_districts_geo = json.loads((DELIM_WEB / "himachal" / "districts.geojson").read_text(encoding="utf-8"))
    hp_ac_geo = json.loads((DELIM_WEB / "himachal" / "assembly.geojson").read_text(encoding="utf-8"))
    hp_pc_geo = json.loads((DELIM_WEB / "himachal" / "parliament.geojson").read_text(encoding="utf-8"))

    states = []
    for s in summary["states"]:
        states.append(
            {
                "slug": s["slug"],
                "name": s["name"],
                "pop_2011": s["pop_2011"],
                "pop_2026": s["pop_2026"],
                "current_ac": s["current_ac_seats"],
                "current_pc": s["current_pc_seats"],
                "proposed_ac_2011": s["proposed_ac_2011"],
                "proposed_pc_2011": s["proposed_pc_2011"],
                "approx_ac_2026": s["approx_ac_2026"],
                "approx_pc_2026": s["approx_pc_2026"],
                "esre_seats": s["esre_seats"],
                "mean_district_iou": round(float(s["mean_district_iou"]), 2),
                "max_ac_dev_pct": round(float(s["max_ac_dev_pct"]), 2),
                "max_pc_dev_pct": round(float(s["max_pc_dev_pct"]), 2),
                "districts": s["districts"],
                "sha256": str(s.get("frozen_sha256", ""))[:12],
                "centroid": [round(float(s["centroid"][0]), 2), round(float(s["centroid"][1]), 2)],
            }
        )

    all_pts: list[list[float]] = []

    def extract_features(fc: dict, mode: str, eps: float) -> list[dict]:
        out = []
        for feat in fc["features"]:
            props = feat["properties"]
            rings = simplify_geometry(feat["geometry"], eps=eps)
            if not rings:
                continue
            for pt in rings[0]:
                all_pts.append(pt)
            item = {"rings": rings, "centroid": ring_centroid(rings[0])}
            if mode == "district":
                item.update(
                    {
                        "code": props["district_code"],
                        "name": props["district_name"],
                        "is_esre": bool(props["is_esre"]),
                        "ac_seats": int(props["ac_seats"]),
                        "pop": int(props["proposed_population"]),
                        "iou": round(float(props["area_iou"]), 4),
                    }
                )
            elif mode == "ac":
                item.update(
                    {
                        "id": props["id"],
                        "name": props["name"],
                        "district": props["district_name"],
                        "pc_id": props["pc_id"],
                        "is_esre": bool(props["is_esre"]),
                        "pop": int(props["population"]),
                        "dev_pct": round(float(props["deviation_pct"]), 2),
                        "category": props["category"],
                        "women": bool(props["women_reserved"]),
                    }
                )
            elif mode == "pc":
                item.update(
                    {
                        "id": props["id"],
                        "name": props["name"],
                        "ac_count": int(props["ac_count"]),
                        "pop": int(props["population"]),
                        "dev_pct": round(float(props["deviation_pct"]), 2),
                        "category": props["category"],
                        "women": bool(props["women_reserved"]),
                    }
                )
            out.append(item)
        return out

    hp_districts = extract_features(hp_districts_geo, "district", eps=0.022)
    hp_acs = extract_features(hp_ac_geo, "ac", eps=0.018)
    hp_pcs = extract_features(hp_pc_geo, "pc", eps=0.022)

    xs = [p[0] for p in all_pts]
    ys = [p[1] for p in all_pts]
    bbox = [round(min(xs), 3), round(min(ys), 3), round(max(xs), 3), round(max(ys), 3)]

    esre_audit = []
    for row in hp_esre:
        esre_audit.append(
            {
                "id": row["region_id"],
                "name": row["region_name"],
                "pop": int(row["population"]),
                "density": round(float(row["density_per_km2"]), 2),
                "frontier_pct": round(float(row["frontier_lulc_share"]) * 100, 1),
                "travel_min": round(float(row["worst_season_travel_minutes"]), 1),
                "corridors": int(row["all_weather_corridors"]),
                "barrier_pct": round(float(row["boundary_barrier_share"]) * 100, 1),
                "domination_pct": round(float(row["external_domination_share"]) * 100, 1),
                "gates": [
                    bool(row["passes_sparsity"]),
                    bool(row["passes_reachability"]),
                    bool(row["passes_barrier"]),
                    bool(row["passes_domination"]),
                ],
                "certified": bool(row["certified"]),
            }
        )

    return {
        "totals": {
            "states_uts": summary["total_states_uts"],
            "pop_2011": summary["india_pop_2011"],
            "pop_2026": summary["india_pop_2026"],
            "units_total": 673820,
            "hubs_total": 224429,
            "proposed_ac_2011": summary["approx_total_ac_2011"],
            "proposed_pc_2011": summary["approx_total_pc_2011"],
            "esre_seats_national": 8,
            "adjacent_sc_pcs_national": 0,
        },
        "states": states,
        "himachal": {
            "bbox": bbox,
            "population": hp_report["population"],
            "atom_count": hp_report["atom_count"],
            "edge_count": hp_report["datapack_manifest"]["edge_count"],
            "mean_district_iou": round(float(hp_report["mean_district_area_iou"]) * 100, 2),
            "max_ac_dev_pct": round(float(hp_report["max_non_esre_ac_deviation_pct"]), 2),
            "max_pc_dev_pct": round(float(hp_report["max_pc_deviation_pct"]), 2),
            "frozen_sha256": hp_report["frozen_assignments_sha256"][:16],
            "reservations": hp_report["reservations_summary"],
            "districts": hp_districts,
            "assembly": hp_acs,
            "parliament": hp_pcs,
            "esre_audit": esre_audit,
        },
    }


def build_discourse_section() -> dict:
    meta = json.loads((DISCOURSE_ROOT / "data" / "audit_metadata.json").read_text(encoding="utf-8"))
    weights = json.loads((DISCOURSE_ROOT / "model" / "portable_linear_weights.json").read_text(encoding="utf-8"))

    # Extract top discriminative terms from the real distilled linear model
    vocab: dict[str, int] = weights["vocabulary"]
    idf: list[float] = weights["idf"]
    ciis_coef: list[float] = weights["ciis_score"]["coef"]
    bridge_coef: list[float] = weights["bridges_delimitation_and_language"]["coef"]
    scope_classes: list[str] = weights["discourse_scope"]["classes"]
    scope_coef: list[list[float]] = weights["discourse_scope"]["coef"]

    scored_terms: list[tuple[float, str, int]] = []
    for term, idx in vocab.items():
        if len(term) < 3 or term.isdigit():
            continue
        mag = (
            abs(ciis_coef[idx])
            + abs(bridge_coef[idx])
            + max(abs(scope_coef[c][idx]) for c in range(len(scope_classes)))
        )
        scored_terms.append((mag, term, idx))
    scored_terms.sort(reverse=True)
    top_terms = scored_terms[:180]

    compact_model = {
        "ciis_intercept": round(float(weights["ciis_score"]["intercept"]), 4),
        "bridge_intercept": round(float(weights["bridges_delimitation_and_language"]["intercept"]), 4),
        "scope_classes": scope_classes,
        "scope_intercept": [round(float(x), 4) for x in weights["discourse_scope"]["intercept"]],
        "terms": {
            term: {
                "idf": round(float(idf[idx]), 3),
                "ciis": round(float(ciis_coef[idx]), 3),
                "bridge": round(float(bridge_coef[idx]), 3),
                "scope": [round(float(scope_coef[c][idx]), 3) for c in range(len(scope_classes))],
            }
            for _, term, idx in top_terms
        },
    }

    malapportionment = []
    with (DISCOURSE_ROOT / "data" / "india_36_state_malapportionment_1971_2051.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            malapportionment.append(
                {
                    "slug": row["slug"],
                    "name": row["state_name"],
                    "pop_1971": int(float(row["pop_1971"])),
                    "pop_2011": int(float(row["pop_2011"])),
                    "pop_2026": int(float(row["pop_2026_proj"])),
                    "pop_2051": int(float(row["pop_2051_proj"])),
                    "pc_543": int(float(row["current_pc_543"])),
                    "pc_824": int(float(row["bill2026_pc_824"])),
                    "pc_equal_2026": int(float(row["equal_vote_pc_2026"])),
                    "worth_1971": round(float(row["vote_worth_1971"]), 3),
                    "worth_2011": round(float(row["vote_worth_2011"]), 3),
                    "worth_2026": round(float(row["vote_worth_2026"]), 3),
                    "worth_2051": round(float(row["vote_worth_2051"]), 3),
                    "vs_kerala_1971": round(float(row["vote_worth_vs_kerala_1971"]), 3),
                    "vs_kerala_2026": round(float(row["vote_worth_vs_kerala_2026"]), 3),
                    "vs_kerala_2051": round(float(row["vote_worth_vs_kerala_2051"]), 3),
                }
            )

    polities = []
    with (DISCOURSE_ROOT / "data" / "global_16_polities_benchmark.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            keys = list(row.keys())
            polities.append(
                {
                    "name": row[keys[0]],
                    "pop_m": round(float(row[keys[2]]), 1),
                    "lower_seats": int(float(row[keys[3]])),
                    "pop_per_mp": int(float(row[keys[4]])),
                    "ratio_note": row[keys[6]],
                    "upper_house": row[keys[7]],
                }
            )

    archives = [
        {"name": "Lok Sabha Q&As", "scanned": 150808, "docs": 404, "delim": 99, "lang": 305, "both": 0, "pct": 0.0, "ciis": 1.23},
        {"name": "Rajya Sabha Q&As", "scanned": 306400, "docs": 643, "delim": 174, "lang": 467, "both": 2, "pct": 0.31, "ciis": 0.93},
        {"name": "Constituent Assembly (1946–50)", "scanned": 762, "docs": 233, "delim": 84, "lang": 120, "both": 29, "pct": 12.45, "ciis": 1.99},
        {"name": "AI4Bharat Sangraha (8 langs)", "scanned": 1331871, "docs": 1060, "delim": 494, "lang": 562, "both": 4, "pct": 0.38, "ciis": 0.95},
        {"name": "WMT News-Crawl (6 langs)", "scanned": 1486908, "docs": 241, "delim": 124, "lang": 117, "both": 0, "pct": 0.0, "ciis": 1.10},
        {"name": "Common Crawl 2026 Press", "scanned": 750, "docs": 2, "delim": 0, "lang": 2, "both": 0, "pct": 0.0, "ciis": 1.84},
    ]

    timeline = [
        {
            "year": t["year"],
            "india_pop": t["india_pop"],
            "bihar_vs_kerala": t["bihar_vs_kerala_vote_worth"],
            "up_vs_kerala": t["up_vs_kerala_vote_worth"],
            "lh_543": t["loosemore_hanby_543_pct"],
            "lh_824": t["loosemore_hanby_824_pct"],
        }
        for t in meta["national_timeline_1971_2051"]
    ]

    return {
        "total_scanned": meta["total_archive_rows_scanned"],
        "total_docs": meta["total_verbatim_docs"],
        "cross_silo_collapse_x": 65,
        "irr": {"cohen_kappa": 0.8184, "qwk_ciis": 0.8926, "spearman_rho": 0.8687, "within_1_pct": 100.0},
        "rajbhasha_qa_count": 256,
        "delimitation_qa_count": 262,
        "archives": archives,
        "timeline": timeline,
        "malapportionment": malapportionment,
        "polities": polities,
        "model": compact_model,
    }


def build_unroll_section() -> dict:
    s48 = json.loads((UNROLL_EVAL / "gujarat_48k_summary.json").read_text(encoding="utf-8"))
    pilot = json.loads((UNROLL_EVAL / "cover_pilot_39.json").read_text(encoding="utf-8"))
    delhi = json.loads((UNROLL_EVAL / "delhi_electors_16705.json").read_text(encoding="utf-8"))
    ner = json.loads((UNROLL_EVAL / "naamapadam_ner.json").read_text(encoding="utf-8"))
    return {
        "gujarat_48k": {
            "covers": s48["total_cached_covers"],
            "assemblies": s48["assemblies"],
            "layout_recall_pct": s48["post_elastic_fixes"]["layout_recall_pct"],
            "eleven_rule_recovered": s48["post_elastic_fixes"]["eleven_rule_recovered"],
            "shifted_geo_recovered": s48["post_elastic_fixes"]["shifted_geography_all5_recovered"],
            "elector_total_exact": s48["initial_run"]["elector_total_exact_match"],
            "elector_total_checked": s48["initial_run"]["counts_located"],
            "elector_total_pct": round(s48["initial_run"]["elector_total_exact_pct"], 2),
            "layout_ms": s48["initial_run"]["layout_ms_median"],
            "read_ms": s48["initial_run"]["read_ms_median"],
            "rescues": s48["initial_run"]["boundary_rescues"],
        },
        "pilot_languages": pilot["languages"],
        "delhi_electors": {
            "crops": 16705,
            "edit_reduction_pct": 42.1,
            "exact_match_pct": 96.28,
            "roll_86p_sec": 24.78,
            "backbone_mb": 0.85,
            "total_mb": 1.09,
        },
        "ner_per_f1": {
            "hi": 78.36,
            "gu": 77.71,
            "raw_keys": list(ner.keys()),
        },
        "scripts": ["EN", "HI", "GU", "TA", "ML", "TE", "PA", "BN", "OR"],
    }


def build_static_verified_sections() -> dict:
    return {
        "form20": {
            "pages_audited": 6238,
            "elections_count": 30,
            "booths_unlocked": 413295,
            "vote_rows_unlocked": 4111573,
            "post_2008_pct": 99.17,
            "pre_2008_pct": 81.60,
            "models": [
                {"name": "Form20VisualCellNetV2", "params": "4.39M", "size_mb": 8.39, "metric": "100% blank P/R · 98.45% 4-way"},
                {"name": "Form20AxialFormer-Base", "params": "22.85M", "size_mb": 43.60, "metric": "99.89% col · 99.90% row · 0.9747 F1"},
                {"name": "Form20AxialFormer-Nano", "params": "3.99M", "size_mb": 7.03, "metric": "99.87% col · 99.93% row · 60.25 ms CPU"},
            ],
            "conformal": {
                "clean_median": 0.0399,
                "corrupt_min": 0.9953,
                "threshold": 0.35,
                "silent_false_accepts": 0,
                "corrupt_tested": 97,
                "clean_accept_pct": 94.72,
            },
            "abdasa_2007_row": {
                "station": "Booth 1 · Cher Nani (2007 AC 1 Abdasa)",
                "candidates": ["Cand A", "Cand B", "Cand C", "Cand D", "Cand E", "Cand F"],
                "votes": [35, 17, 79, 247, 93, 32],
                "true_sum": 503,
                "printed_total": 131,
                "defect": "RO Excel =SUM() stopped at Candidate C (35 + 17 + 79 = 131)",
            },
            "sample_table": [
                {"booth": "101", "votes": [312, 248, 19, 8, 14], "nota": 11, "total": 612},
                {"booth": "102", "votes": [184, 405, 31, 0, 9], "nota": 15, "total": 644},
                {"booth": "103", "votes": [275, 290, 42, 12, 18], "nota": 9, "total": 646},
                {"booth": "104", "votes": [410, 198, 15, 6, 11], "nota": 14, "total": 654},
            ],
        },
        "corestack": {
            "villages_antyodaya": 631249,
            "facilities_points": 4209378,
            "facilities_memberships": 5001364,
            "livestock_villages": 513599,
            "livestock_match_pct": 86.81,
            "livestock_national_m": 536.76,
            "admin_standard_villages": 630898,
            "cravis_districts": 734,
            "geolibre_layers": 85,
            "geolibre_rasters": 41,
            "geolibre_vectors": 44,
            "geolibre_prs": [2611, 2713, 2714],
            "facility_needs_11": [
                {"name": "Essential Education Access", "domain": "Education", "rollup": "max", "rule": "Farthest required tier: Primary, Upper-Primary, and Secondary school."},
                {"name": "Higher Education Access", "domain": "Education", "rollup": "min", "rule": "Nearest gateway: Higher-Secondary school, college, or university."},
                {"name": "Essential Health Access", "domain": "Health", "rollup": "max", "rule": "Farthest required basic tier: Sub-Centre and PHC."},
                {"name": "Advanced Health Access", "domain": "Health", "rollup": "min", "rule": "Nearest emergency gateway: CHC, District, or Tertiary hospital."},
                {"name": "Essential Food / PDS Access", "domain": "Food Security", "rollup": "direct", "rule": "Nearest Public Distribution System fair price shop."},
                {"name": "Financial Inclusion Access", "domain": "Finance", "rollup": "max", "rule": "Farthest required member: CSC, Bank Mitra, Branch, and ATM."},
                {"name": "APMC & Market Access", "domain": "Agriculture", "rollup": "min", "rule": "Nearest APMC mandi or regulated agricultural market."},
                {"name": "Post-Harvest Infrastructure", "domain": "Agriculture", "rollup": "min", "rule": "Nearest storage, cold chain, warehousing, or processing unit."},
                {"name": "Cooperative Access", "domain": "Agriculture", "rollup": "direct", "rule": "Nearest agricultural cooperative or producer society."},
                {"name": "Livestock & Dairy Support", "domain": "Agriculture", "rollup": "direct", "rule": "Nearest dairy or animal husbandry support facility."},
                {"name": "Agriculture Support Infra", "domain": "Agriculture", "rollup": "direct", "rule": "Nearest agriculture support infrastructure point."},
            ],
            "antyodaya_21_categories": [
                {"name": "Institutionalization", "low_pct": 45.7, "med_pct": 36.4, "high_pct": 17.9},
                {"name": "Social Protection", "low_pct": 34.3, "med_pct": 41.6, "high_pct": 24.0},
                {"name": "Civic Infrastructure", "low_pct": 45.1, "med_pct": 38.6, "high_pct": 16.3},
                {"name": "Financial Inclusion", "low_pct": 63.5, "med_pct": 23.7, "high_pct": 12.8},
                {"name": "Energy Access", "low_pct": 40.5, "med_pct": 23.8, "high_pct": 35.6},
                {"name": "Road Connectivity", "low_pct": 14.3, "med_pct": 43.7, "high_pct": 42.0},
                {"name": "Housing Quality", "low_pct": 35.7, "med_pct": 45.4, "high_pct": 18.9},
                {"name": "Maternal & Child Health", "low_pct": 16.5, "med_pct": 33.8, "high_pct": 49.8},
                {"name": "Water & Sanitation", "low_pct": 41.7, "med_pct": 38.4, "high_pct": 19.9},
                {"name": "Cottage & Trad. Industry", "low_pct": 93.1, "med_pct": 0.0, "high_pct": 6.9},
                {"name": "Farm Employment", "low_pct": 23.0, "med_pct": 31.3, "high_pct": 45.7},
                {"name": "Forest Resources", "low_pct": 91.1, "med_pct": 0.0, "high_pct": 8.9},
                {"name": "Common Pastures & Resources", "low_pct": 77.3, "med_pct": 0.0, "high_pct": 22.7},
                {"name": "Alternative Farming", "low_pct": 95.3, "med_pct": 0.0, "high_pct": 4.7},
                {"name": "Fisheries", "low_pct": 79.0, "med_pct": 11.3, "high_pct": 9.7},
                {"name": "Livestock & Veterinary", "low_pct": 59.0, "med_pct": 26.7, "high_pct": 14.3},
                {"name": "Land Cultivation", "low_pct": 6.2, "med_pct": 53.8, "high_pct": 40.1},
                {"name": "Irrigation & Watershed", "low_pct": 41.8, "med_pct": 27.8, "high_pct": 30.4},
                {"name": "Organic Farming", "low_pct": 85.7, "med_pct": 9.0, "high_pct": 5.3},
                {"name": "Agriculture Support Services", "low_pct": 47.7, "med_pct": 26.6, "high_pct": 25.7},
                {"name": "Agricultural Markets", "low_pct": 71.2, "med_pct": 13.4, "high_pct": 15.4},
            ],
            "antyodaya_profiles": [
                {"id": "water", "title": "Water-Security Risk", "villages": 111658, "pct": 17.7, "rule": "High Farm Employment + Active Cultivation + Low Irrigation & Watershed"},
                {"id": "unprotected", "title": "Farm Dependence Without Support", "villages": 84118, "pct": 13.3, "rule": "High Farm Employment + Low Support Services, Markets, & Finance"},
                {"id": "shg", "title": "Collective Capacity Without Credit", "villages": 42744, "pct": 6.8, "rule": "High SHG Federation + Low SHG Credit, FPO/PACS, & Markets"},
                {"id": "connectivity", "title": "Roads Without Local Enterprise", "villages": 34931, "pct": 5.5, "rule": "High Roads & Energy + Low Finance, Markets, & Cottage Industry"},
            ],
            "livestock_species": [
                {"name": "Cattle", "group": "Large (Dairy & Draught)", "millions": 193.46, "share_pct": 36.0},
                {"name": "Buffalo", "group": "Large (Dairy & Draught)", "millions": 109.85, "share_pct": 20.5},
                {"name": "Goat", "group": "Small (Landless Resilience)", "millions": 148.88, "share_pct": 27.7},
                {"name": "Sheep", "group": "Small (Landless Resilience)", "millions": 74.26, "share_pct": 13.8},
                {"name": "Pig", "group": "Small (Landless Resilience)", "millions": 9.06, "share_pct": 1.7},
            ],
            "tehsil_validation": [
                {"pipeline": "Facilities Proximity (4.21M pts -> 11 needs)", "scopes": "440/440", "mean_s": 52.18, "median_s": 43.86, "p95_s": 101.02},
                {"pipeline": "Mission Antyodaya (631K villages -> 21 indices)", "scopes": "440/440", "mean_s": 42.93, "median_s": 43.03, "p95_s": 51.96},
                {"pipeline": "20th Livestock Census (514K villages)", "scopes": "440/440", "mean_s": 8.54, "median_s": 7.52, "p95_s": 13.34},
            ],
        },
    }


def main() -> None:
    payload = {
        "delimitation": build_delimitation_section(),
        "discourse": build_discourse_section(),
        "unroll": build_unroll_section(),
        **build_static_verified_sections(),
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"Wrote {OUT_PATH} ({size_kb:.1f} KB)")
    print(f"  States: {len(payload['delimitation']['states'])}, HP districts: {len(payload['delimitation']['himachal']['districts'])}, HP ACs: {len(payload['delimitation']['himachal']['assembly'])}, HP PCs: {len(payload['delimitation']['himachal']['parliament'])}")
    print(f"  Discourse malapportionment states: {len(payload['discourse']['malapportionment'])}, Polities: {len(payload['discourse']['polities'])}, Model terms: {len(payload['discourse']['model']['terms'])}")


if __name__ == "__main__":
    main()
