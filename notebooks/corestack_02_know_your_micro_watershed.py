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
app = marimo.App(
    width="medium",
    app_title="CoRE Stack 02 — Know Your Micro-Watershed",
)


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
    from matplotlib.patches import Patch

    try:
        import pyodide_http

        pyodide_http.patch_all()
    except ImportError:
        pass

    plt.rcParams.update({"axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 110})
    return Patch, PolyCollection, json, mo, np, pd, plt, re, requests, sys, urljoin


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./corestack_02_know_your_micro_watershed.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./corestack_02_know_your_micro_watershed_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — public STAC and GeoServer layers load with zero API key.</em>"

    mo.md(f"""
    # CoRE Stack 02 — Know Your Micro-Watershed

    Interactive browser app edition of `02_know_your_micro_watershed.ipynb`.
    Inspect a micro-watershed's **fortnightly water balance** (rain, evaporation, runoff, and net change), **terrain**, **groundwater extraction stage**, **cropping intensity (2017–2024)**, **land cover**, and **upstream/downstream links** from live public CoRE Stack layers.
    {mode_hint}
    """)


@app.cell
def _(mo):
    TEHSILS = {
        "Bihar · Banka · Banka (default)": ("bihar", "banka", "banka"),
        "Bihar · Jamui · Jamui": ("bihar", "jamui", "jamui"),
        "Bihar · Nalanda · Hilsa": ("bihar", "nalanda", "hilsa"),
        "Jharkhand · Dumka · Masalia": ("jharkhand", "dumka", "masalia"),
    }
    tehsil_picker = mo.ui.dropdown(
        options=TEHSILS,
        value="Bihar · Banka · Banka (default)",
        label="Tehsil",
    )
    custom_tehsil_mws = mo.ui.text(
        value="",
        placeholder="e.g. bihar/nalanda/hilsa",
        label="Or type state/district/tehsil",
    )
    year_slider = mo.ui.slider(start=2017, stop=2024, step=1, value=2023, label="Land-cover year", show_value=True)
    mo.hstack([tehsil_picker, custom_tehsil_mws, year_slider], justify="start", wrap=True, gap=1)
    return custom_tehsil_mws, tehsil_picker, year_slider


@app.cell
def _(custom_tehsil_mws, np, pd, re, requests, tehsil_picker, urljoin):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    raw_custom = custom_tehsil_mws.value.strip()
    custom_warn = None
    if raw_custom:
        c_parts = [p.strip().lower().replace(" ", "_") for p in raw_custom.split("/") if p.strip()]
        if len(c_parts) == 3 and all(re.fullmatch(r"[a-z0-9_-]+", p) for p in c_parts):
            st_s, dt_s, th_s = tuple(c_parts)
        else:
            st_s, dt_s, th_s = tehsil_picker.value
            custom_warn = (
                f"Ignored custom path `{raw_custom}` — expected `state/district/tehsil` "
                "(e.g. `bihar/nalanda/hilsa`). Showing selected dropdown tehsil."
            )
    else:
        st_s, dt_s, th_s = tehsil_picker.value

    prefix = f"{st_s}_{dt_s}_{th_s}"
    col_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/")

    def _fetch_wfs_geojson(suffix: str, max_features: int = 500):
        item_name = f"{prefix}_{suffix}"
        item_url = urljoin(col_url, f"{item_name}/{item_name}.json")
        r_meta = requests.get(item_url, timeout=20)
        r_meta.raise_for_status()
        href = (r_meta.json().get("assets") or {}).get("data", {}).get("href", "")
        if not href:
            return {"features": []}
        sep = "&" if "?" in href else "?"
        wfs_url = href if "maxFeatures=" in href else f"{href}{sep}maxFeatures={max_features}"
        r_wfs = requests.get(wfs_url, timeout=30)
        r_wfs.raise_for_status()
        return r_wfs.json()

    wb_feats = []
    terrain_rows = []
    crop_rows = []
    lulc_rows = []
    soge_rows = []
    conn_rows = []
    missing_aux = []
    mode_msg = "Offline Fallback Snapshot"

    try:
        wb_gj = _fetch_wfs_geojson("water_balance_fortnightly_vector", 500)
        wb_feats = [f for f in wb_gj.get("features", []) if isinstance(f, dict) and isinstance(f.get("properties"), dict)]
        if wb_feats:
            aux_targets = [
                ("terrain_vector", terrain_rows),
                ("cropping_intensity_vector", crop_rows),
                ("land_use_land_cover_vector", lulc_rows),
                ("stage_of_groundwater_extraction_vector", soge_rows),
                ("mws_connectivity_vector", conn_rows),
            ]
            for suf, bucket in aux_targets:
                try:
                    gj_aux = _fetch_wfs_geojson(suf, 500)
                    bucket.extend(
                        (f.get("properties") or {})
                        for f in gj_aux.get("features", [])
                        if isinstance(f, dict) and isinstance(f.get("properties"), dict)
                    )
                except Exception:
                    missing_aux.append(suf)
            aux_note = f" · optional layers unavailable: {', '.join(missing_aux)}" if missing_aux else ""
            mode_msg = f"Live CoRE Stack STAC + WFS ({st_s}/{dt_s}/{th_s} · {len(wb_feats)} micro-watersheds loaded{aux_note})"
    except Exception as exc:
        mode_msg = f"Offline Fallback Snapshot ({exc})"

    if not wb_feats:
        dates = pd.date_range("2017-07-01", "2024-06-15", freq="14D").strftime("%Y-%m-%d").tolist()
        rng = np.random.default_rng(42)
        for idx, uid in enumerate(["12_4801", "12_4802", "12_4803", "12_4804"]):
            fb_props = {"uid": uid, "area_in_ha": 460.0 + idx * 55.0}
            for di, ds in enumerate(dates):
                monsoon = 110.0 * max(0.0, np.sin(2.0 * np.pi * ((di % 26) - 2) / 26.0))
                fb_props[ds] = round(float(monsoon - 42.0 + rng.normal(0, 12.0)), 2)
            x0, y0 = 86.88 + idx * 0.025, 24.85 + (idx % 2) * 0.022
            wb_feats.append(
                {
                    "type": "Feature",
                    "properties": fb_props,
                    "geometry": {
                        "type": "Polygon",
                        "coordinates": [[[x0, y0], [x0 + 0.022, y0], [x0 + 0.022, y0 + 0.02], [x0, y0 + 0.02], [x0, y0]]],
                    },
                }
            )
            terrain_rows.append(
                {"uid": uid, "plain_area": 240.0 + idx * 20, "slopy_area": 120.0, "hill_slopes_area": 45.0, "valley_area": 35.0, "ridge_area": 20.0}
            )
            c_rec = {"uid": uid}
            l_rec = {"uid": uid}
            for yr in range(2017, 2025):
                c_rec[f"single_kharif_cropped_area_{yr}"] = 130.0 + (yr - 2017) * 4
                c_rec[f"doubly_cropped_area_{yr}"] = 95.0 + (yr - 2017) * 5
                c_rec[f"triply_cropped_area_{yr}"] = 18.0 + (yr % 3) * 3
                l_rec[f"cropland_area_{yr}"] = 245.0 + (yr - 2017) * 3
                l_rec[f"tree_forest_area_{yr}"] = 88.0 - (yr - 2017) * 0.5
                l_rec[f"barrenlands_area_{yr}"] = 42.0
                l_rec[f"built-up_area_{yr}"] = 26.0 + (yr - 2017) * 1.1
                l_rec[f"k_water_area_{yr}"] = 19.0
            crop_rows.append(c_rec)
            lulc_rows.append(l_rec)
            soge_rows.append({"uid": uid, "class": "Safe" if idx < 3 else "Semi-Critical", "agwd_tot": 48.2 + idx * 6, "ar_gwr_tot": 91.5})
        conn_rows = [
            {"uid": "12_4801", "upstream": "", "downstream": "12_4802"},
            {"uid": "12_4802", "upstream": "12_4801", "downstream": "12_4803"},
            {"uid": "12_4803", "upstream": "12_4802", "downstream": "12_4804"},
            {"uid": "12_4804", "upstream": "12_4803", "downstream": ""},
        ]

    wb_by_uid = {}
    for _i, _f in enumerate(wb_feats):
        _p = _f.get("properties") or {}
        _u_key = str(_p.get("uid") or _p.get("UID") or _i)
        wb_by_uid[_u_key] = _f

    terrain_df = pd.DataFrame(terrain_rows)
    crop_df = pd.DataFrame(crop_rows)
    lulc_df = pd.DataFrame(lulc_rows)
    soge_df = pd.DataFrame(soge_rows)
    conn_df = pd.DataFrame(conn_rows)
    return (
        conn_df,
        crop_df,
        custom_warn,
        lulc_df,
        mode_msg,
        soge_df,
        terrain_df,
        wb_by_uid,
        wb_feats,
    )


@app.cell
def _(conn_df, mo, wb_by_uid):
    uid_list = sorted(wb_by_uid.keys())
    # Prefer a default micro-watershed that has both upstream and downstream links in this tehsil
    default_uid = uid_list[min(1, len(uid_list) - 1)]
    if not conn_df.empty:
        uid_col_c = next((c for c in conn_df.columns if c.lower() == "uid"), None)
        if uid_col_c:
            for _, crow in conn_df.iterrows():
                _u_conn = str(crow.get(uid_col_c, ""))
                if _u_conn in wb_by_uid:
                    up_s = str(crow.get("upstream", "") or "").replace("[", "").replace("]", "").replace("'", "").strip()
                    dn_s = str(crow.get("downstream", "") or "").replace("[", "").replace("]", "").replace("'", "").strip()
                    if up_s and dn_s:
                        default_uid = _u_conn
                        break
    mws_picker = mo.ui.dropdown(
        options=uid_list,
        value=default_uid,
        label="Choose Micro-Watershed (uid)",
    )
    mws_picker
    return (mws_picker,)


@app.cell
def _(
    Patch,
    PolyCollection,
    conn_df,
    crop_df,
    custom_warn,
    json,
    lulc_df,
    mo,
    mode_msg,
    mws_picker,
    np,
    pd,
    plt,
    soge_df,
    terrain_df,
    wb_by_uid,
    wb_feats,
    year_slider,
):
    plt.close("all")

    def _num(val, default: float = 0.0) -> float:
        v = pd.to_numeric(val, errors="coerce")
        if pd.isna(v) or not np.isfinite(float(v)):
            return default
        return float(v)

    def _lookup_row(df, target_uid: str):
        if df.empty:
            return pd.Series(dtype=object)
        ucol = next((c for c in df.columns if c.lower() == "uid"), None)
        if not ucol:
            return pd.Series(dtype=object)
        m = df[df[ucol].astype(str) == target_uid]
        return m.iloc[0] if not m.empty else pd.Series(dtype=object)

    sel_uid = str(mws_picker.value)
    feat = wb_by_uid.get(sel_uid) or next(iter(wb_by_uid.values()))
    props = feat.get("properties") or {}

    # 1. Fortnightly water balance series (live CoRE Stack stores JSON strings {"Precipitation","RunOff","ET","DeltaG","G"} per ISO date)
    date_keys = sorted(k for k in props.keys() if len(k) == 10 and k[4] == "-" and k[7] == "-")
    dg_map, precip_map, et_map = {}, {}, {}
    for dk in date_keys:
        raw_v = props.get(dk)
        if raw_v is None:
            continue
        if isinstance(raw_v, str) and raw_v.strip().startswith("{"):
            try:
                obj = json.loads(raw_v)
                dg_v = _num(obj.get("DeltaG"), np.nan)
                if np.isfinite(dg_v):
                    dg_map[dk] = dg_v
                p_v = _num(obj.get("Precipitation"), np.nan)
                if np.isfinite(p_v):
                    precip_map[dk] = p_v
                e_v = _num(obj.get("ET"), np.nan)
                if np.isfinite(e_v):
                    et_map[dk] = e_v
            except Exception:
                pass
        elif isinstance(raw_v, dict):
            dg_v = _num(raw_v.get("DeltaG"), np.nan)
            if np.isfinite(dg_v):
                dg_map[dk] = dg_v
        else:
            dg_v = _num(raw_v, np.nan)
            if np.isfinite(dg_v):
                dg_map[dk] = dg_v

    wb_series = pd.Series(dg_map, dtype=float)
    if not wb_series.empty:
        wb_series.index = pd.to_datetime(wb_series.index)
        wb_series = wb_series.sort_index()

    fig_wb, ax_wb = plt.subplots(figsize=(10, 3.6))
    if not wb_series.empty:
        ax_wb.axhline(0, color="#64748b", linewidth=0.9, linestyle="--")
        ax_wb.fill_between(wb_series.index, wb_series.values, 0, where=wb_series.values >= 0, color="#3b82f6", alpha=0.28, label="Surplus (ΔG ≥ 0)")
        ax_wb.fill_between(wb_series.index, wb_series.values, 0, where=wb_series.values < 0, color="#ef4444", alpha=0.25, label="Deficit (ΔG < 0)")
        ax_wb.plot(wb_series.index, wb_series.values, color="#0ea5e9", linewidth=1.4, label="Net Water Balance (ΔG)")
        if precip_map:
            p_ser = pd.Series(precip_map, dtype=float)
            p_ser.index = pd.to_datetime(p_ser.index)
            p_ser = p_ser.sort_index()
            ax_wb.plot(p_ser.index, p_ser.values, color="#10b981", linewidth=0.9, alpha=0.65, label="Rainfall (P)")
        ax_wb.legend(loc="upper right", fontsize=8, ncol=2)
    else:
        ax_wb.text(0.5, 0.5, "No fortnightly water balance dates available for this micro-watershed", ha="center", va="center")
    ax_wb.set_title(f"Fortnightly Water Balance (ΔG = Rain − Evaporation − Runoff) · Micro-Watershed {sel_uid}")
    ax_wb.set_ylabel("mm / fortnight")
    ax_wb.grid(axis="y", alpha=0.2)
    fig_wb.tight_layout()

    # 2. Annual ΔG + Cropping Intensity breakdown
    years = list(range(2017, 2025))
    annual_dg = [
        float(wb_series[wb_series.index.year == y].sum()) if (not wb_series.empty and len(wb_series[wb_series.index.year == y])) else 0.0
        for y in years
    ]
    crop_row = _lookup_row(crop_df, sel_uid)
    single_k = [_num(crop_row.get(f"single_kharif_cropped_area_{y}", 0.0)) for y in years]
    doubly = [_num(crop_row.get(f"doubly_cropped_area_{y}", 0.0)) for y in years]
    triply = [_num(crop_row.get(f"triply_cropped_area_{y}", 0.0)) for y in years]

    fig_ag, (ax1, ax2) = plt.subplots(2, 1, figsize=(9.5, 5.2), sharex=True)
    ax1.bar(years, annual_dg, color=["#38bdf8" if v >= 0 else "#f97316" for v in annual_dg], width=0.58)
    ax1.axhline(0, color="#64748b", linewidth=0.8)
    ax1.set_ylabel("Annual ΔG sum (mm)")
    ax1.set_title(f"Annual Water Balance vs Cropping Intensity · Micro-Watershed {sel_uid}")
    ax2.bar(years, single_k, label="Single Kharif (ha)", color="#84cc16", width=0.58)
    ax2.bar(years, doubly, bottom=single_k, label="Doubly Cropped (ha)", color="#16a34a", width=0.58)
    ax2.bar(years, triply, bottom=np.array(single_k) + np.array(doubly), label="Triply Cropped (ha)", color="#15803d", width=0.58)
    ax2.set_ylabel("Cropped area (ha)")
    ax2.legend(loc="upper left", fontsize=8, ncol=3)
    fig_ag.tight_layout()

    # 3. Terrain + Land Cover for chosen year
    tr_row = _lookup_row(terrain_df, sel_uid)
    lu_row = _lookup_row(lulc_df, sel_uid)
    yr_sel = int(year_slider.value)
    lulc_fields = [
        ("Cropland", f"cropland_area_{yr_sel}"),
        ("Tree / Forest", f"tree_forest_area_{yr_sel}"),
        ("Barrenland", f"barrenlands_area_{yr_sel}"),
        ("Built-up", f"built-up_area_{yr_sel}"),
        ("Kharif Water", f"k_water_area_{yr_sel}"),
    ]
    lulc_vals = [_num(lu_row.get(k, 0.0)) for _, k in lulc_fields]
    tr_fields = [("Plain", "plain_area"), ("Slopy", "slopy_area"), ("Hill Slope", "hill_slopes_area"), ("Valley", "valley_area"), ("Ridge", "ridge_area")]
    tr_vals = [_num(tr_row.get(k, 0.0)) for _, k in tr_fields]

    fig_lu, (axt, axl) = plt.subplots(1, 2, figsize=(10, 3.3))
    axt.barh([x[0] for x in tr_fields], tr_vals, color="#0284c7")
    axt.set_title("Terrain Composition (ha)")
    axl.barh([x[0] for x in lulc_fields], lulc_vals, color=["#84cc16", "#15803d", "#ca8a04", "#e11d48", "#0ea5e9"])
    axl.set_title(f"Land Use & Land Cover · {yr_sel} (ha)")
    fig_lu.tight_layout()

    # 4. Upstream / Selected / Downstream micro-watershed map
    upstream_set = set()
    downstream_set = set()
    c_row = _lookup_row(conn_df, sel_uid)
    if not c_row.empty:
        up_raw = str(c_row.get("upstream", "") or "")
        dn_raw = str(c_row.get("downstream", "") or "")
        upstream_set = {u.strip() for u in up_raw.replace("[", "").replace("]", "").replace("'", "").replace('"', "").split(",") if u.strip() and u.strip().lower() != "none"}
        downstream_set = {u.strip() for u in dn_raw.replace("[", "").replace("]", "").replace("'", "").replace('"', "").split(",") if u.strip() and u.strip().lower() != "none"}

    def _extract_rings(geom):
        if not geom:
            return []
        gt = geom.get("type")
        coords = geom.get("coordinates") or []
        if gt == "Polygon":
            return [coords[0]] if coords else []
        if gt == "MultiPolygon":
            return [poly[0] for poly in coords if poly]
        return []

    polys, colors, edges = [], [], []
    all_x, all_y = [], []
    for f in wb_feats:
        fp = f.get("properties") or {}
        u = str(fp.get("uid") or fp.get("UID") or "")
        rings = _extract_rings(f.get("geometry"))
        col = "#f59e0b" if u == sel_uid else ("#a855f7" if u in upstream_set else ("#06b6d4" if u in downstream_set else "#e2e8f0"))
        ec = "#0f172a" if u == sel_uid else "#64748b"
        for ring in rings:
            if len(ring) >= 3:
                arr = np.asarray(ring, dtype=float)[:, :2]
                polys.append(arr)
                colors.append(col)
                edges.append(ec)
                all_x.extend(arr[:, 0])
                all_y.extend(arr[:, 1])

    fig_map, axm = plt.subplots(figsize=(8.2, 5.2))
    if polys and all_x and all_y:
        pc = PolyCollection(polys, facecolors=colors, edgecolors=edges, linewidths=0.7, alpha=0.88)
        axm.add_collection(pc)
        axm.set_xlim(min(all_x), max(all_x))
        axm.set_ylim(min(all_y), max(all_y))
        axm.set_aspect("equal")
    axm.legend(
        handles=[
            Patch(facecolor="#f59e0b", edgecolor="#0f172a", label=f"Selected MWS ({sel_uid})"),
            Patch(facecolor="#a855f7", edgecolor="#64748b", label=f"Upstream ({len(upstream_set)})"),
            Patch(facecolor="#06b6d4", edgecolor="#64748b", label=f"Downstream ({len(downstream_set)})"),
            Patch(facecolor="#e2e8f0", edgecolor="#64748b", label="Other Tehsil Catchments"),
        ],
        loc="upper right",
        fontsize=8,
    )
    axm.set_title("Upstream & Downstream Micro-Watershed Connectivity")
    axm.set_axis_off()
    fig_map.tight_layout()

    sg_row = _lookup_row(soge_df, sel_uid)
    soge_class = str(sg_row.get("class", "Not recorded")) if not sg_row.empty else "Not recorded"
    area_ha = _num(props.get("area_in_ha", 0.0))

    blocks = []
    if custom_warn:
        blocks.append(mo.callout(mo.md(custom_warn), kind="warn"))
    blocks.extend(
        [
            mo.callout(
                mo.md(
                    f"**Source:** {mode_msg}\n\n"
                    f"**Selected Micro-Watershed `{sel_uid}`** · Area: `{area_ha:.1f} ha` · Groundwater Stage: **`{soge_class}`** · "
                    f"Fortnights loaded: `{len(wb_series)}` · Upstream links: `{len(upstream_set)}` · Downstream links: `{len(downstream_set)}`"
                ),
                kind="success" if mode_msg.startswith("Live") else "warn",
            ),
            fig_wb,
            fig_ag,
            fig_lu,
            fig_map,
        ]
    )
    mo.vstack(blocks, gap=0.9)


if __name__ == "__main__":
    app.run()
