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
    app_title="CoRE Stack 03 — Surface Waterbodies & Seasonal Storage",
)


@app.cell
def _():
    import re
    import sys
    from urllib.parse import urljoin

    import marimo as mo
    import matplotlib.pyplot as plt
    import numpy as np
    import pandas as pd
    import requests

    try:
        import pyodide_http

        pyodide_http.patch_all()
    except ImportError:
        pass

    plt.rcParams.update({"axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 110})
    return mo, np, pd, plt, re, requests, sys, urljoin


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./corestack_03_surface_waterbodies.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./corestack_03_surface_waterbodies_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — public STAC and GeoServer layers load with zero API key.</em>"

    mo.md(f"""
    # CoRE Stack 03 — Analyse Surface Waterbodies & Seasonal Storage

    Interactive browser app edition of `03_surface_waterbodies.ipynb`.
    Inspect a tehsil's ponds, tanks, and reservoirs across **Kharif (monsoon)**, **Kharif–Rabi (post-monsoon)**, and **Kharif–Rabi–Zaid (year-round)** water spreads (`2017–18` through `2024–25`) directly from live CoRE Stack layers.
    {mode_hint}
    """)


@app.cell
def _(mo):
    TEHSIL_MAP = {
        "Bihar · Jamui · Jamui (default)": ("bihar", "jamui", "jamui"),
        "Bihar · Banka · Banka": ("bihar", "banka", "banka"),
        "Bihar · Nalanda · Hilsa": ("bihar", "nalanda", "hilsa"),
        "Jharkhand · Dumka · Masalia": ("jharkhand", "dumka", "masalia"),
    }
    tehsil_dd = mo.ui.dropdown(options=TEHSIL_MAP, value="Bihar · Jamui · Jamui (default)", label="Tehsil")
    custom_tehsil_wb = mo.ui.text(value="", placeholder="e.g. bihar/banka/banka", label="Or type state/district/tehsil")
    year_dd = mo.ui.dropdown(
        options=["17-18", "18-19", "19-20", "20-21", "21-22", "22-23", "23-24", "24-25"],
        value="23-24",
        label="Inspect Agricultural Year",
    )
    mo.hstack([tehsil_dd, custom_tehsil_wb, year_dd], justify="start", wrap=True, gap=1)
    return custom_tehsil_wb, tehsil_dd, year_dd


@app.cell
def _(custom_tehsil_wb, np, pd, re, requests, tehsil_dd, urljoin):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    raw_custom = custom_tehsil_wb.value.strip()
    custom_warn = None
    if raw_custom:
        c_parts = [p.strip().lower().replace(" ", "_") for p in raw_custom.split("/") if p.strip()]
        if len(c_parts) == 3 and all(re.fullmatch(r"[a-z0-9_-]+", p) for p in c_parts):
            st_s, dt_s, th_s = tuple(c_parts)
        else:
            st_s, dt_s, th_s = tehsil_dd.value
            custom_warn = (
                f"Ignored custom path `{raw_custom}` — expected `state/district/tehsil` "
                "(e.g. `bihar/banka/banka`). Showing selected dropdown tehsil."
            )
    else:
        st_s, dt_s, th_s = tehsil_dd.value

    item_name = f"{st_s}_{dt_s}_{th_s}_surface_water_bodies_vector"
    item_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/{item_name}/{item_name}.json")
    YEAR_PAIRS = ["17-18", "18-19", "19-20", "20-21", "21-22", "22-23", "23-24", "24-25"]

    swb_df = pd.DataFrame()
    source_status = "Offline Fallback Snapshot"

    try:
        r_meta = requests.get(item_url, timeout=20)
        r_meta.raise_for_status()
        href = (r_meta.json().get("assets") or {}).get("data", {}).get("href", "")
        if href:
            sep = "&" if "?" in href else "?"
            wfs_url = href if "maxFeatures=" in href else f"{href}{sep}maxFeatures=500"
            r_wfs = requests.get(wfs_url, timeout=30)
            r_wfs.raise_for_status()
            feats = r_wfs.json().get("features", [])
            live_rows = [(f.get("properties") or {}) for f in feats if isinstance(f, dict)]
            live_rows = [r for r in live_rows if r]
            if live_rows:
                swb_df = pd.DataFrame(live_rows)
                source_status = f"Live CoRE Stack STAC + WFS ({st_s}/{dt_s}/{th_s} · {len(swb_df)} waterbodies)"
    except Exception as exc:
        source_status = f"Offline Fallback Snapshot ({exc})"

    if swb_df.empty or len(swb_df.columns) == 0:
        rng = np.random.default_rng(17)
        rows = []
        for idx in range(45):
            cat = "individual" if idx < 38 else ("river" if idx < 42 else "canal")
            area_ha = round(float(rng.lognormal(mean=-0.4, sigma=0.95)), 2)
            rec = {"wb_id": f"WB_{idx + 101}", "area_ored": area_ha, "waterbody_type": cat}
            for y_pair in YEAR_PAIRS:
                k_pct = float(np.clip(rng.normal(78, 14), 10, 100))
                kr_pct = float(np.clip(k_pct * rng.uniform(0.45, 0.82), 0, k_pct))
                krz_pct = float(np.clip(kr_pct * rng.uniform(0.20, 0.65), 0, kr_pct))
                rec[f"area_{y_pair}"] = round(area_ha * k_pct / 100.0, 3)
                rec[f"k_{y_pair}"] = round(k_pct, 1)
                rec[f"kr_{y_pair}"] = round(kr_pct, 1)
                rec[f"krz_{y_pair}"] = round(krz_pct, 1)
            rows.append(rec)
        swb_df = pd.DataFrame(rows)

    def _pick_wb_id(row, idx):
        for col in ("wb_id", "UID", "uid", "unique_id", "ba_id"):
            if col in row.index:
                val = row[col]
                if pd.notna(val) and str(val).strip() and str(val).strip().lower() != "none":
                    v_name = str(row.get("village_name") or "").strip()
                    return f"{val} ({v_name})" if (v_name and v_name.lower() != "none") else str(val)
        return f"WB_{idx + 1}"

    seen_ids = {}
    wb_ids = []
    for idx, (_, row) in enumerate(swb_df.iterrows()):
        base_id = _pick_wb_id(row, idx)
        if base_id in seen_ids:
            seen_ids[base_id] += 1
            wb_ids.append(f"{base_id} #{seen_ids[base_id]}")
        else:
            seen_ids[base_id] = 1
            wb_ids.append(base_id)
    swb_df["_wb_id"] = wb_ids

    if "area_ored" in swb_df.columns:
        swb_df["_footprint_ha"] = pd.to_numeric(swb_df["area_ored"], errors="coerce")
    elif "total_area" in swb_df.columns:
        swb_df["_footprint_ha"] = pd.to_numeric(swb_df["total_area"], errors="coerce")
    else:
        area_cols = [f"area_{y_k}" for y_k in YEAR_PAIRS if f"area_{y_k}" in swb_df.columns]
        swb_df["_footprint_ha"] = swb_df[area_cols].apply(pd.to_numeric, errors="coerce").max(axis=1) if area_cols else 0.5
    swb_df["_footprint_ha"] = swb_df["_footprint_ha"].fillna(0.0).clip(lower=0.0)
    return YEAR_PAIRS, custom_warn, source_status, swb_df


@app.cell
def _(mo, swb_df):
    top_ids = swb_df.sort_values("_footprint_ha", ascending=False)["_wb_id"].head(40).tolist()
    wb_picker = mo.ui.dropdown(options=top_ids, value=top_ids[0], label="Inspect Individual Waterbody (sorted by largest footprint)")
    wb_picker
    return (wb_picker,)


@app.cell
def _(YEAR_PAIRS, custom_warn, mo, np, pd, plt, source_status, swb_df, wb_picker, year_dd):
    plt.close("all")

    def _num(val, default: float = 0.0) -> float:
        v = pd.to_numeric(val, errors="coerce")
        if pd.isna(v) or not np.isfinite(float(v)):
            return default
        return float(v)

    totals_rows = []
    for yp in YEAR_PAIRS:
        a_col = f"area_{yp}"
        k_col, kr_col, krz_col = f"k_{yp}", f"kr_{yp}", f"krz_{yp}"
        a_sum = float(pd.to_numeric(swb_df[a_col], errors="coerce").fillna(0.0).sum()) if a_col in swb_df.columns else 0.0
        k_sum = float((pd.to_numeric(swb_df[k_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if k_col in swb_df.columns else a_sum
        kr_sum = float((pd.to_numeric(swb_df[kr_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if kr_col in swb_df.columns else 0.0
        krz_sum = float((pd.to_numeric(swb_df[krz_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if krz_col in swb_df.columns else 0.0
        totals_rows.append({"Year": yp, "Annual Area (ha)": a_sum, "Kharif (k)": k_sum, "Kharif-Rabi (kr)": kr_sum, "Perennial Zaid (krz)": krz_sum})
    totals_df = pd.DataFrame(totals_rows)

    fig_tehsil, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 3.8))
    ax1.plot(totals_df["Year"], totals_df["Kharif (k)"], marker="o", color="#0284c7", label="Kharif (k)")
    ax1.plot(totals_df["Year"], totals_df["Kharif-Rabi (kr)"], marker="o", color="#d97706", label="Through Rabi (kr)")
    ax1.plot(totals_df["Year"], totals_df["Perennial Zaid (krz)"], marker="o", color="#7c3aed", label="Through Zaid (krz)")
    ax1.set_title("Tehsil Seasonal Water Availability (Overlapping Extents)")
    ax1.set_ylabel("Reported surface water area (ha)")
    ax1.tick_params(axis="x", rotation=40)
    ax1.legend(fontsize=8)
    ax1.grid(axis="y", alpha=0.2)

    q95 = float(swb_df["_footprint_ha"].quantile(0.95)) if len(swb_df) else 1.0
    sizes = swb_df["_footprint_ha"].clip(upper=max(0.05, q95 + 0.01))
    ax2.hist(sizes, bins=20, color="#10b981", edgecolor="white")
    ax2.set_title("Distribution of Historical Footprints (≤ 95th pct)")
    ax2.set_xlabel("Historical footprint (ha)")
    ax2.set_ylabel("Waterbody count")
    fig_tehsil.tight_layout()

    match_wb = swb_df[swb_df["_wb_id"] == str(wb_picker.value)]
    wb_row = match_wb.iloc[0] if not match_wb.empty else swb_df.iloc[0]
    fp_ha = _num(wb_row["_footprint_ha"])
    wb_ts = []
    for yp in YEAR_PAIRS:
        wb_ts.append(
            {
                "Year": yp,
                "Kharif (ha)": round(_num(wb_row.get(f"k_{yp}", 0)) * fp_ha / 100.0, 3),
                "Rabi (ha)": round(_num(wb_row.get(f"kr_{yp}", 0)) * fp_ha / 100.0, 3),
                "Zaid (ha)": round(_num(wb_row.get(f"krz_{yp}", 0)) * fp_ha / 100.0, 3),
            }
        )
    wb_ts_df = pd.DataFrame(wb_ts)

    fig_wb, axw = plt.subplots(figsize=(9.5, 3.3))
    x_pos = range(len(YEAR_PAIRS))
    axw.bar([x - 0.25 for x in x_pos], wb_ts_df["Kharif (ha)"], width=0.25, color="#0284c7", label="Kharif (k)")
    axw.bar(x_pos, wb_ts_df["Rabi (ha)"], width=0.25, color="#d97706", label="Through Rabi (kr)")
    axw.bar([x + 0.25 for x in x_pos], wb_ts_df["Zaid (ha)"], width=0.25, color="#7c3aed", label="Through Zaid (krz)")
    axw.axhline(fp_ha, color="#ef4444", linestyle="--", linewidth=1.1, label=f"Historical full footprint ({fp_ha:.2f} ha)")
    axw.set_xticks(list(x_pos))
    axw.set_xticklabels(YEAR_PAIRS)
    axw.set_ylabel("Water area (ha)")
    axw.set_title(f"Waterbody `{wb_picker.value}` — Seasonal Water Retention vs Historical Footprint")
    axw.legend(fontsize=8, ncol=4)
    fig_wb.tight_layout()

    sel_yr = year_dd.value
    yr_summary = totals_df[totals_df["Year"] == sel_yr].iloc[0]
    csv_out = totals_df.to_csv(index=False).encode("utf-8")

    blocks = []
    if custom_warn:
        blocks.append(mo.callout(mo.md(custom_warn), kind="warn"))
    blocks.extend(
        [
            mo.callout(
                mo.md(
                    f"**Source:** {source_status}\n\n"
                    f"**Year `{sel_yr}` Tehsil Totals:** Kharif `{yr_summary['Kharif (k)']:.1f} ha` → "
                    f"Rabi `{yr_summary['Kharif-Rabi (kr)']:.1f} ha` → Perennial Zaid `{yr_summary['Perennial Zaid (krz)']:.1f} ha` "
                    "(overlapping extents — do not sum across seasons)."
                ),
                kind="success" if source_status.startswith("Live") else "warn",
            ),
            fig_tehsil,
            fig_wb,
            mo.hstack(
                [
                    mo.md("### Annual Tehsil Surface Water Summary"),
                    mo.download(
                        data=csv_out,
                        filename="corestack_surface_waterbodies_summary.csv",
                        mimetype="text/csv",
                        label="Download Summary CSV",
                    ),
                ],
                justify="space-between",
                align="center",
                wrap=True,
            ),
            mo.ui.table(totals_df.round(2), selection=None),
        ]
    )
    mo.vstack(blocks, gap=0.85)


if __name__ == "__main__":
    app.run()
