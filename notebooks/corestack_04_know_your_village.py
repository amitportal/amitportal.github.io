# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "marimo",
#     "numpy",
#     "pandas",
#     "matplotlib",
#     "requests",
#     "pyodide-http",
# ]
# ///

import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="CoRE Stack 04 — Know Your Village")


@app.cell
def _():
    import json
    import re
    import sys
    from urllib.parse import urljoin

    import marimo as mo
    import matplotlib.pyplot as plt
    import numpy as np
    import pandas as pd
    import requests
    from matplotlib.collections import PolyCollection

    try:
        import pyodide_http

        pyodide_http.patch_all()
    except ImportError:
        pass

    plt.rcParams.update({"axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 110})
    return PolyCollection, json, mo, np, pd, plt, re, requests, sys, urljoin


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./corestack_04_know_your_village.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./corestack_04_know_your_village_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — public STAC and GeoServer layers load with zero API key.</em>"

    mo.md(f"""
    # CoRE Stack 04 — Know Your Village

    Interactive browser app edition of `04_know_your_village.ipynb`.
    Explore a village's **Mission Antyodaya 2020 survey indicators**, **distance to nearest schools, health centres, and banks**, **20th Livestock Census herds**, and **downloadable village boundary map** live from CoRE Stack.
    {mode_hint}
    """)


@app.cell
def _(mo):
    TEHSIL_OPTS = {
        "Bihar · Jamui · Jamui (default)": ("bihar", "jamui", "jamui"),
        "Bihar · Banka · Banka": ("bihar", "banka", "banka"),
        "Bihar · Nalanda · Hilsa": ("bihar", "nalanda", "hilsa"),
        "Jharkhand · Dumka · Masalia": ("jharkhand", "dumka", "masalia"),
    }
    tehsil_pick = mo.ui.dropdown(options=TEHSIL_OPTS, value="Bihar · Jamui · Jamui (default)", label="Tehsil")
    custom_tehsil_v = mo.ui.text(value="", placeholder="e.g. bihar/nalanda/hilsa", label="Or type state/district/tehsil")
    mo.hstack([tehsil_pick, custom_tehsil_v], justify="start", wrap=True, gap=1)
    return custom_tehsil_v, tehsil_pick


@app.cell
def _(custom_tehsil_v, pd, re, requests, tehsil_pick, urljoin):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    raw_custom = custom_tehsil_v.value.strip()
    custom_warn = None
    if raw_custom:
        c_parts = [p.strip().lower().replace(" ", "_") for p in raw_custom.split("/") if p.strip()]
        if len(c_parts) == 3 and all(re.fullmatch(r"[a-z0-9_-]+", p) for p in c_parts):
            st_s, dt_s, th_s = tuple(c_parts)
        else:
            st_s, dt_s, th_s = tehsil_pick.value
            custom_warn = (
                f"Ignored custom path `{raw_custom}` — expected `state/district/tehsil` "
                "(e.g. `bihar/nalanda/hilsa`). Showing selected dropdown tehsil."
            )
    else:
        st_s, dt_s, th_s = tehsil_pick.value

    prefix = f"{st_s}_{dt_s}_{th_s}"
    col_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/")

    def _wfs(suffix: str, limit: int = 500):
        item_name = f"{prefix}_{suffix}"
        r_meta = requests.get(urljoin(col_url, f"{item_name}/{item_name}.json"), timeout=20)
        r_meta.raise_for_status()
        href = (r_meta.json().get("assets") or {}).get("data", {}).get("href", "")
        if not href:
            return {"features": []}
        sep = "&" if "?" in href else "?"
        wfs_url = href if "maxFeatures=" in href else f"{href}{sep}maxFeatures={limit}"
        r_wfs = requests.get(wfs_url, timeout=30)
        r_wfs.raise_for_status()
        return r_wfs.json()

    ant_feats = []
    fac_rows = []
    live_rows = []
    missing_layers = []
    data_status = "Offline Fallback Snapshot"

    try:
        ant_gj = _wfs("antyodaya_2020_vector", 500)
        ant_feats = [f for f in ant_gj.get("features", []) if isinstance(f, dict) and isinstance(f.get("properties"), dict)]
        if ant_feats:
            for suf, bucket in [("facilities_proximity_vector", fac_rows), ("livestocks_vector", live_rows)]:
                try:
                    gj_s = _wfs(suf, 500)
                    bucket.extend(
                        (f.get("properties") or {})
                        for f in gj_s.get("features", [])
                        if isinstance(f, dict) and isinstance(f.get("properties"), dict)
                    )
                except Exception:
                    missing_layers.append(suf)
            miss_note = f" · optional layers unavailable: {', '.join(missing_layers)}" if missing_layers else ""
            data_status = f"Live CoRE Stack STAC + WFS ({st_s}/{dt_s}/{th_s} · {len(ant_feats)} village polygons{miss_note})"
    except Exception as exc:
        data_status = f"Offline Fallback Snapshot ({exc})"

    if not ant_feats:
        sample_villages = [
            ("258101", "Kalyanpur", 86.21, 24.91, "High", "Medium", "Low", "Medium", 1.1, 4.8, 2.3, 6.2, 412, 168, 95, 149),
            ("258102", "Bautha", 86.24, 24.92, "Medium", "Medium", "Medium", "Low", 1.8, 7.2, 3.1, 8.9, 530, 215, 112, 203),
            ("258103", "Tilakpur", 86.27, 24.90, "Low", "Low", "Medium", "Medium", 2.4, 9.5, 4.4, 11.2, 289, 110, 64, 115),
        ]
        for v_code, vname, x0, y0, c1, c2, c3, c4, d_ed, d_hl, d_fn, d_ag, all_l, cat_t, buf_t, goa_t in sample_villages:
            ant_feats.append(
                {
                    "type": "Feature",
                    "properties": {
                        "village_id": v_code,
                        "village_name": vname,
                        "institutionalization_cat_cluster": c1,
                        "social_protection_cat_cluster": c2,
                        "civic_infrastructure_cat_cluster": c3,
                        "financial_inclusion_cat_cluster": c4,
                        "water_sanitation_cat_cluster": "Medium",
                        "agriculture_livelihoods_cat_cluster": "High",
                    },
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [[[x0, y0], [x0 + 0.025, y0], [x0 + 0.025, y0 + 0.022], [x0, y0 + 0.022], [x0, y0]]],
                    },
                }
            )
            fac_rows.append(
                {
                    "village_id": v_code,
                    "village_name": vname,
                    "l2_essential_education_distance_km": d_ed,
                    "l2_primary_health_distance_km": d_hl,
                    "l2_banking_access_distance_km": d_fn,
                    "l2_agri_market_distance_km": d_ag,
                }
            )
            live_rows.append(
                {
                    "village_id": v_code,
                    "village_name": vname,
                    "all_livestock_total": all_l,
                    "cattle_total": cat_t,
                    "buffalo_total": buf_t,
                    "goat_total": goa_t,
                }
            )

    fac_df = pd.DataFrame(fac_rows)
    live_df = pd.DataFrame(live_rows)
    fac_vids = set(fac_df["village_id"].dropna().astype(str)) if (not fac_df.empty and "village_id" in fac_df.columns) else set()

    villages_by_key = {}
    populated_labels = []
    uncoded_labels = []
    for idx, feat_item in enumerate(ant_feats):
        p = feat_item.get("properties") or {}
        raw_vid = p.get("village_id")
        has_vid = raw_vid is not None and str(raw_vid).strip() != "" and str(raw_vid).strip().lower() != "none"
        v_id_s = str(raw_vid).strip() if has_vid else f"idx_{idx}"
        vname = str(p.get("village_name") or f"Village {v_id_s}").strip()
        n_tiers = sum(1 for k, v in p.items() if k.endswith("_cat_cluster") and v is not None and str(v).strip() != "")
        has_rich_data = has_vid and (n_tiers > 0 or v_id_s in fac_vids)
        base_label = f"{vname} ({v_id_s})" if has_vid else f"{vname} [uncoded polygon #{idx}]"
        label = base_label
        if label in villages_by_key:
            label = f"{base_label} · #{idx}"
        villages_by_key[label] = (v_id_s, feat_item, idx)
        if has_rich_data:
            populated_labels.append(label)
        else:
            uncoded_labels.append(label)

    ordered_labels = sorted(populated_labels) + sorted(uncoded_labels)
    return ant_feats, custom_warn, data_status, fac_df, live_df, ordered_labels, villages_by_key


@app.cell
def _(mo, ordered_labels):
    village_picker = mo.ui.dropdown(
        options=ordered_labels,
        value=ordered_labels[0],
        label="Choose Village (Census-coded villages with survey & facility data listed first)",
    )
    village_picker
    return (village_picker,)


@app.cell
def _(
    PolyCollection,
    ant_feats,
    custom_warn,
    data_status,
    fac_df,
    json,
    live_df,
    mo,
    np,
    pd,
    plt,
    village_picker,
    villages_by_key,
):
    plt.close("all")

    sel_label = village_picker.value
    vid, v_feat, v_feat_idx = villages_by_key.get(sel_label) or next(iter(villages_by_key.values()))
    v_props = v_feat.get("properties") or {}

    # 1. Mission Antyodaya thematic clusters
    cluster_rows = [
        {"Thematic Dimension": k.replace("_cat_cluster", "").replace("_", " ").title(), "Tier / Value": str(v)}
        for k, v in v_props.items()
        if k.endswith("_cat_cluster") and v is not None and str(v).strip() != ""
    ]
    cluster_df = pd.DataFrame(cluster_rows)

    def _match_village(df):
        if df.empty:
            return pd.DataFrame()
        if "village_id" in df.columns and not vid.startswith("idx_"):
            m = df[df["village_id"].astype(str) == vid]
            if not m.empty:
                return m
        if "index" in df.columns and v_props.get("index") is not None:
            m = df[df["index"] == v_props.get("index")]
            if not m.empty:
                return m
        return pd.DataFrame()

    # 2. Facilities proximity distances (prefer L2 summary categories, fall back to L3 if needed)
    f_match = _match_village(fac_df)
    dist_items = []
    if not f_match.empty:
        fr = f_match.iloc[0]
        l2_items = []
        l3_items = []
        for k, v in fr.items():
            if k.endswith("_distance_km"):
                val = pd.to_numeric(v, errors="coerce")
                if pd.notna(val) and np.isfinite(float(val)):
                    lbl = k.replace("l2_", "").replace("l3_", "").replace("_distance_km", "").replace("_", " ").title()
                    if k.startswith("l2_"):
                        l2_items.append((lbl, float(val)))
                    else:
                        l3_items.append((lbl, float(val)))
        dist_items = sorted(l2_items or l3_items, key=lambda x: x[1])

    # 3. Livestock composition
    l_match = _match_village(live_df)
    liv_items = []
    if not l_match.empty:
        lr = l_match.iloc[0]
        for k, v in lr.items():
            if k.endswith("_total") and k not in ("all_livestock_total", "large_animals_total", "small_animals_total"):
                val = pd.to_numeric(v, errors="coerce")
                if pd.notna(val) and np.isfinite(float(val)) and float(val) > 0:
                    liv_items.append((k.replace("_total", "").replace("_", " ").title(), float(val)))
    liv_items.sort(key=lambda x: -x[1])

    fig_prof, (axf, axl) = plt.subplots(1, 2, figsize=(10.5, 3.8))
    if dist_items:
        axf.barh([x[0] for x in dist_items[:10]], [x[1] for x in dist_items[:10]], color="#0ea5e9")
        axf.set_xlabel("Distance to nearest facility (km)")
        axf.set_title("Public Facility Proximity")
    else:
        axf.text(0.5, 0.5, "No facility distance rows matched for this polygon", ha="center", va="center")
        axf.set_axis_off()

    if liv_items:
        axl.barh([x[0] for x in liv_items[:8]], [x[1] for x in liv_items[:8]], color="#10b981")
        axl.set_xlabel("Recorded headcount (20th Livestock Census)")
        axl.set_title("Village Livestock Composition")
    else:
        axl.text(0.5, 0.5, "No livestock rows matched for this polygon", ha="center", va="center")
        axl.set_axis_off()
    fig_prof.tight_layout()

    # 4. Village boundary context map
    def _rings(geom):
        if not geom:
            return []
        coords = geom.get("coordinates") or []
        if geom.get("type") == "Polygon":
            return [coords[0]] if coords else []
        if geom.get("type") == "MultiPolygon":
            return [p[0] for p in coords if p]
        return []

    polys, fcols, ecols = [], [], []
    xs_all, ys_all = [], []
    for idx_f, f in enumerate(ant_feats):
        fp = f.get("properties") or {}
        is_sel = (idx_f == v_feat_idx) or (not vid.startswith("idx_") and str(fp.get("village_id", "")) == vid)
        for r in _rings(f.get("geometry")):
            if len(r) >= 3:
                arr = np.asarray(r, dtype=float)[:, :2]
                polys.append(arr)
                fcols.append("#f59e0b" if is_sel else "#e2e8f0")
                ecols.append("#0f172a" if is_sel else "#94a3b8")
                xs_all.extend(arr[:, 0])
                ys_all.extend(arr[:, 1])

    fig_vmap, axm = plt.subplots(figsize=(7.5, 4.6))
    if polys and xs_all and ys_all:
        axm.add_collection(PolyCollection(polys, facecolors=fcols, edgecolors=ecols, linewidths=0.75, alpha=0.88))
        axm.set_xlim(min(xs_all), max(xs_all))
        axm.set_ylim(min(ys_all), max(ys_all))
        axm.set_aspect("equal")
    axm.set_title(f"Village Boundary Context · {sel_label}")
    axm.set_axis_off()
    fig_vmap.tight_layout()

    geojson_bytes = json.dumps({"type": "FeatureCollection", "features": [v_feat]}, indent=2).encode("utf-8")

    blocks = []
    if custom_warn:
        blocks.append(mo.callout(mo.md(custom_warn), kind="warn"))
    blocks.extend(
        [
            mo.callout(
                mo.md(
                    f"**Source:** {data_status}\n\n"
                    f"**Selected Village:** `{sel_label}` · Mission Antyodaya dimensions loaded: `{len(cluster_df)}` · "
                    f"Facility access metrics: `{len(dist_items)}` · Livestock groups: `{len(liv_items)}`"
                ),
                kind="success" if data_status.startswith("Live") else "warn",
            ),
            fig_prof,
            mo.hstack(
                [
                    fig_vmap,
                    mo.vstack(
                        [
                            mo.md("### Mission Antyodaya 2020 Thematic Tiers"),
                            mo.ui.table(cluster_df, selection=None) if not cluster_df.empty else mo.md("No thematic tiers recorded for this polygon."),
                            mo.download(
                                data=geojson_bytes,
                                filename=f"village_{vid}_boundary.geojson",
                                mimetype="application/geo+json",
                                label="Download Village Boundary (.geojson)",
                            ),
                        ]
                    ),
                ],
                widths=[1.1, 1.0],
                gap=1,
                wrap=True,
            ),
        ]
    )
    mo.vstack(blocks, gap=0.9)


if __name__ == "__main__":
    app.run()
