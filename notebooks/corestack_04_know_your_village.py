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
    return PolyCollection, json, mo, np, pd, plt, requests, urljoin


@app.cell
def _(mo):
    mo.md(r"""
    # CoRE Stack 04 — Know Your Village

    Interactive browser app edition of `04_know_your_village.ipynb`.
    Explore a village's **Mission Antyodaya 2020 survey indicators**, **distance to nearest schools, health centres, and banks**, **20th Livestock Census herds**, and **downloadable village boundary map** live from CoRE Stack.
    *Running as an interactive app — want to edit the Python code directly? [Open editable Python code ↗](./corestack_04_know_your_village_code.html).*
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
    mo.hstack([tehsil_pick, custom_tehsil_v], gap=1)
    return custom_tehsil_v, tehsil_pick


@app.cell
def _(custom_tehsil_v, pd, requests, tehsil_pick, urljoin):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    c_parts = [p.strip().lower().replace(" ", "_") for p in custom_tehsil_v.value.split("/") if p.strip()]
    st_s, dt_s, th_s = tuple(c_parts[:3]) if len(c_parts) == 3 else tehsil_pick.value
    prefix = f"{st_s}_{dt_s}_{th_s}"
    col_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/")

    def _wfs(suffix: str, limit: int = 80):
        item_name = f"{prefix}_{suffix}"
        meta = requests.get(urljoin(col_url, f"{item_name}/{item_name}.json"), timeout=20).json()
        href = meta["assets"]["data"]["href"]
        sep = "&" if "?" in href else "?"
        return requests.get(f"{href}{sep}maxFeatures={limit}", timeout=30).json()

    ant_feats = []
    fac_rows = []
    live_rows = []
    data_status = "Offline Fallback Snapshot"

    try:
        ant_gj = _wfs("antyodaya_2020_vector", 80)
        ant_feats = ant_gj.get("features", [])
        fac_gj = _wfs("facilities_proximity_vector", 80)
        fac_rows = [f.get("properties", {}) for f in fac_gj.get("features", [])]
        liv_gj = _wfs("livestocks_vector", 80)
        live_rows = [f.get("properties", {}) for f in liv_gj.get("features", [])]
        if ant_feats:
            data_status = f"Live CoRE Stack STAC + WFS ({st_s}/{dt_s}/{th_s} · {len(ant_feats)} villages)"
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

    villages_by_key = {}
    for idx, feat_item in enumerate(ant_feats):
        p = feat_item.get("properties", {})
        v_id_s = str(p.get("village_id") or idx)
        vname = str(p.get("village_name") or f"Village {v_id_s}")
        label = f"{vname} ({v_id_s})"
        villages_by_key[label] = (v_id_s, feat_item)

    fac_df = pd.DataFrame(fac_rows)
    live_df = pd.DataFrame(live_rows)
    return ant_feats, data_status, fac_df, live_df, villages_by_key


@app.cell
def _(mo, villages_by_key):
    v_labels = sorted(villages_by_key.keys())
    village_picker = mo.ui.dropdown(options=v_labels, value=v_labels[0], label="Choose Village")
    village_picker
    return (village_picker,)


@app.cell
def _(
    PolyCollection,
    ant_feats,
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
    vid, v_feat = villages_by_key[village_picker.value]
    v_props = v_feat.get("properties", {})

    # 1. Mission Antyodaya thematic clusters
    cluster_rows = [
        {"Thematic Dimension": k.replace("_cat_cluster", "").replace("_", " ").title(), "Tier / Value": str(v)}
        for k, v in v_props.items()
        if k.endswith("_cat_cluster") and v is not None
    ]
    cluster_df = pd.DataFrame(cluster_rows)

    # 2. Facilities proximity distances
    f_match = fac_df[fac_df["village_id"].astype(str) == vid] if (not fac_df.empty and "village_id" in fac_df.columns) else pd.DataFrame()
    dist_items = []
    if not f_match.empty:
        fr = f_match.iloc[0]
        for k, v in fr.items():
            if k.endswith("_distance_km"):
                val = pd.to_numeric(v, errors="coerce")
                if pd.notna(val):
                    dist_items.append((k.replace("l2_", "").replace("_distance_km", "").replace("_", " ").title(), float(val)))
    dist_items.sort(key=lambda x: x[1])

    # 3. Livestock composition
    l_match = live_df[live_df["village_id"].astype(str) == vid] if (not live_df.empty and "village_id" in live_df.columns) else pd.DataFrame()
    liv_items = []
    if not l_match.empty:
        lr = l_match.iloc[0]
        for k, v in lr.items():
            if k.endswith("_total") and k != "all_livestock_total":
                val = pd.to_numeric(v, errors="coerce")
                if pd.notna(val) and float(val) > 0:
                    liv_items.append((k.replace("_total", "").replace("_", " ").title(), float(val)))
    liv_items.sort(key=lambda x: -x[1])

    fig_prof, (axf, axl) = plt.subplots(1, 2, figsize=(10.5, 3.8))
    if dist_items:
        axf.barh([x[0] for x in dist_items[:10]], [x[1] for x in dist_items[:10]], color="#0ea5e9")
        axf.set_xlabel("Distance to nearest facility (km)")
        axf.set_title("Public Facility Proximity")
    else:
        axf.text(0.5, 0.5, "No facility distance rows matched", ha="center", va="center")
        axf.set_axis_off()

    if liv_items:
        axl.barh([x[0] for x in liv_items[:8]], [x[1] for x in liv_items[:8]], color="#10b981")
        axl.set_xlabel("Recorded headcount (20th Livestock Census)")
        axl.set_title("Village Livestock Composition")
    else:
        axl.text(0.5, 0.5, "No livestock rows matched", ha="center", va="center")
        axl.set_axis_off()
    fig_prof.tight_layout()

    # 4. Village boundary context map
    def _rings(geom):
        if not geom:
            return []
        if geom.get("type") == "Polygon":
            return [geom["coordinates"][0]]
        if geom.get("type") == "MultiPolygon":
            return [p[0] for p in geom["coordinates"] if p]
        return []

    polys, fcols, ecols = [], [], []
    xs_all, ys_all = [], []
    for f in ant_feats:
        is_sel = str(f.get("properties", {}).get("village_id", "")) == vid
        for r in _rings(f.get("geometry")):
            if len(r) >= 3:
                arr = np.asarray(r, dtype=float)[:, :2]
                polys.append(arr)
                fcols.append("#f59e0b" if is_sel else "#e2e8f0")
                ecols.append("#0f172a" if is_sel else "#94a3b8")
                xs_all.extend(arr[:, 0])
                ys_all.extend(arr[:, 1])

    fig_vmap, axm = plt.subplots(figsize=(7.5, 4.6))
    if polys:
        axm.add_collection(PolyCollection(polys, facecolors=fcols, edgecolors=ecols, linewidths=0.75, alpha=0.88))
        axm.set_xlim(min(xs_all), max(xs_all))
        axm.set_ylim(min(ys_all), max(ys_all))
        axm.set_aspect("equal")
    axm.set_title(f"Village Boundary Context · {village_picker.value}")
    axm.set_axis_off()
    fig_vmap.tight_layout()

    geojson_bytes = json.dumps({"type": "FeatureCollection", "features": [v_feat]}, indent=2).encode("utf-8")

    mo.vstack(
        [
            mo.callout(
                mo.md(
                    f"**Source:** {data_status}\n\n"
                    f"**Selected Village:** `{village_picker.value}` · Mission Antyodaya dimensions loaded: `{len(cluster_df)}` · "
                    f"Facility access metrics: `{len(dist_items)}`"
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
                            mo.ui.table(cluster_df, selection=None) if not cluster_df.empty else mo.md("No thematic tiers present."),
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
            ),
        ],
        gap=0.9,
    )


if __name__ == "__main__":
    app.run()
