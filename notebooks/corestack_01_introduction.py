# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "marimo",
#     "pandas",
#     "requests",
#     "pyodide-http",
# ]
# ///

import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="medium",
    app_title="CoRE Stack 01 — Tehsil Data APIs & STAC Catalogs",
)


@app.cell
def _():
    import re
    import sys
    from urllib.parse import urljoin

    import marimo as mo
    import pandas as pd
    import requests

    try:
        import pyodide_http

        pyodide_http.patch_all()
    except ImportError:
        pass
    return mo, pd, re, requests, sys, urljoin


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./corestack_01_introduction.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./corestack_01_introduction_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — public STAC and GeoServer layers load with zero API key.</em>"

    mo.md(f"""
    # CoRE Stack 01 — Explore Tehsil Data APIs & Catalog Layers

    Interactive browser app edition of CoRE Stack's introductory notebook (`01_introduction.ipynb`).
    Pick any tehsil (or type `state/district/tehsil` below) to inspect live public CoRE Stack **STAC + GeoServer** layers with zero API key.
    {mode_hint}
    """)


@app.cell
def _(mo):
    TEHSIL_PRESETS = {
        "Bihar · Nalanda · Hilsa (default)": ("bihar", "nalanda", "hilsa"),
        "Bihar · Banka · Banka": ("bihar", "banka", "banka"),
        "Bihar · Jamui · Jamui": ("bihar", "jamui", "jamui"),
        "Jharkhand · Dumka · Masalia": ("jharkhand", "dumka", "masalia"),
    }
    tehsil_select = mo.ui.dropdown(
        options=TEHSIL_PRESETS,
        value="Bihar · Nalanda · Hilsa (default)",
        label="Choose an active CoRE Stack Tehsil",
    )
    custom_tehsil_in = mo.ui.text(
        value="",
        placeholder="e.g. bihar/banka/banka",
        label="Or type state/district/tehsil",
    )
    api_endpoint_select = mo.ui.dropdown(
        options=[
            "/v2/get_tehsil_data/",
            "/v2/get_mws_data/",
            "/v2/get_mws_geometries/",
            "/v2/get_waterbodies_data_by_admin/",
            "/v2/get_village_geometries/",
            "/v2/get_active_locations/",
        ],
        value="/v2/get_tehsil_data/",
        label="Inspect CoRE Stack REST API v2 Endpoint",
    )
    mo.hstack([tehsil_select, custom_tehsil_in, api_endpoint_select], justify="start", wrap=True, gap=1)
    return api_endpoint_select, custom_tehsil_in, tehsil_select


@app.cell
def _(api_endpoint_select, mo, pd):
    OPENAPI_CATALOG = {
        "/v2/get_tehsil_data/": (
            "Return all precomputed micro-watershed and village tables for a tehsil (terrain, elevation, hydrology, cropping, land cover, Antyodaya, facilities, livestock).",
            "state, district, tehsil",
        ),
        "/v2/get_mws_data/": (
            "Return fortnightly rainfall, evaporation, and runoff time series for one micro-watershed.",
            "state, district, tehsil, mws_id",
        ),
        "/v2/get_mws_geometries/": (
            "Return GeoJSON polygon boundaries for every micro-watershed in a tehsil.",
            "state, district, tehsil",
        ),
        "/v2/get_waterbodies_data_by_admin/": (
            "Return annual and seasonal (Kharif/Rabi/Zaid) surface waterbody footprints across a tehsil.",
            "state, district, tehsil",
        ),
        "/v2/get_village_geometries/": (
            "Return standard Census/LGD village polygon geometries for a tehsil.",
            "state, district, tehsil",
        ),
        "/v2/get_active_locations/": (
            "Return the nested list of states, districts, and blocks active on CoRE Stack.",
            "(none — requires X-API-Key for REST API; public STAC needs no key)",
        ),
    }
    ops_df = pd.DataFrame(
        [
            {"Endpoint": ep, "Required Parameters": req, "Description": desc}
            for ep, (desc, req) in OPENAPI_CATALOG.items()
        ]
    )
    sel_desc, sel_req = OPENAPI_CATALOG[api_endpoint_select.value]
    mo.vstack(
        [
            mo.md("## 1. CoRE Stack Data API v2 Operations"),
            mo.callout(
                mo.md(f"**Selected:** `{api_endpoint_select.value}` — {sel_desc}\n\n**Required parameters:** `{sel_req}`"),
                kind="info",
            ),
            mo.ui.table(ops_df, selection=None),
        ]
    )


@app.cell
def _(custom_tehsil_in, pd, re, requests, tehsil_select, urljoin):
    STAC_ROOT = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    raw_custom = custom_tehsil_in.value.strip()
    custom_warning = None
    if raw_custom:
        parts = [p.strip().lower().replace(" ", "_") for p in raw_custom.split("/") if p.strip()]
        valid_parts = len(parts) == 3 and all(re.fullmatch(r"[a-z0-9_-]+", p) for p in parts)
        if valid_parts:
            state_s, district_s, tehsil_s = tuple(parts)
        else:
            state_s, district_s, tehsil_s = tehsil_select.value
            custom_warning = (
                f"Ignored custom path `{raw_custom}` — expected exactly 3 parts `state/district/tehsil` "
                "(letters, numbers, `_`, or `-`, e.g. `bihar/banka/banka`). Showing dropdown tehsil instead."
            )
    else:
        state_s, district_s, tehsil_s = tehsil_select.value

    collection_url = urljoin(STAC_ROOT, f"{state_s}/{district_s}/{tehsil_s}/collection.json")

    FALLBACK_TERRAIN = pd.DataFrame(
        [
            {"uid": "12_5401", "area_in_ha": 482.5, "plain_area": 445.1, "slopy_area": 21.4, "hill_slopes_area": 0.0, "valley_area": 16.0, "ridge_area": 0.0},
            {"uid": "12_5402", "area_in_ha": 612.8, "plain_area": 578.2, "slopy_area": 19.6, "hill_slopes_area": 0.0, "valley_area": 15.0, "ridge_area": 0.0},
            {"uid": "12_5403", "area_in_ha": 395.2, "plain_area": 369.9, "slopy_area": 14.3, "hill_slopes_area": 0.0, "valley_area": 11.0, "ridge_area": 0.0},
            {"uid": "12_5404", "area_in_ha": 528.4, "plain_area": 496.0, "slopy_area": 18.2, "hill_slopes_area": 0.0, "valley_area": 14.2, "ridge_area": 0.0},
            {"uid": "12_5405", "area_in_ha": 451.7, "plain_area": 421.3, "slopy_area": 17.5, "hill_slopes_area": 0.0, "valley_area": 12.9, "ridge_area": 0.0},
        ]
    )

    stac_items = []
    terrain_df = FALLBACK_TERRAIN.copy()
    field_notes_df = pd.DataFrame(
        [
            {"name": "uid", "description": "Unique CoRE Stack micro-watershed identifier"},
            {"name": "area_in_ha", "description": "Micro-watershed area in hectares"},
            {"name": "plain_area", "description": "Plain terrain area (ha)"},
            {"name": "slopy_area", "description": "Moderate slope terrain area (ha)"},
            {"name": "hill_slopes_area", "description": "Hill slope area (ha)"},
            {"name": "valley_area", "description": "Valley bottom area (ha)"},
            {"name": "ridge_area", "description": "Ridge area (ha)"},
        ]
    )
    assets_df = pd.DataFrame()
    live_mode = "Offline Fallback Snapshot"

    try:
        col_resp = requests.get(collection_url, timeout=20)
        col_resp.raise_for_status()
        col_json = col_resp.json()
        item_links = [lk for lk in col_json.get("links", []) if lk.get("rel") == "item" and lk.get("href")]
        stac_items = [
            {
                "item_id": lk["href"].split("/")[-1].replace(".json", ""),
                "href": urljoin(collection_url, lk["href"]),
            }
            for lk in item_links
        ]
        terrain_link = next((x["href"] for x in stac_items if x["item_id"].endswith("_terrain_vector")), None)
        if terrain_link:
            item_resp = requests.get(terrain_link, timeout=20)
            item_resp.raise_for_status()
            item_json = item_resp.json()
            cols_meta = item_json.get("properties", {}).get("table:columns", [])
            if cols_meta:
                field_notes_df = pd.DataFrame(cols_meta)
            assets_df = pd.DataFrame(
                [
                    {"Asset": k, "Title": v.get("title", ""), "Type": v.get("type", ""), "URL": v.get("href", "")}
                    for k, v in (item_json.get("assets") or {}).items()
                ]
            )
            data_href = (item_json.get("assets") or {}).get("data", {}).get("href", "")
            if data_href:
                sep = "&" if "?" in data_href else "?"
                wfs_url = data_href if "maxFeatures=" in data_href else f"{data_href}{sep}maxFeatures=250"
                wfs_resp = requests.get(wfs_url, timeout=25)
                wfs_resp.raise_for_status()
                feats = wfs_resp.json().get("features", [])
                rows_live = [(f.get("properties") or {}) for f in feats if isinstance(f, dict)]
                rows_live = [r for r in rows_live if r]
                if rows_live:
                    terrain_df = pd.DataFrame(rows_live)
                    live_mode = f"Live CoRE Stack STAC + WFS ({state_s}/{district_s}/{tehsil_s} · {len(terrain_df)} micro-watersheds)"
                else:
                    live_mode = f"Live STAC catalog found ({len(stac_items)} layers), but terrain WFS returned 0 features — showing sample terrain rows."
        else:
            live_mode = f"Live STAC catalog found ({len(stac_items)} layers), but no terrain_vector layer exists for `{state_s}/{district_s}/{tehsil_s}`."
    except Exception as exc:
        live_mode = f"Offline Fallback Snapshot ({exc})"
    return (
        assets_df,
        collection_url,
        custom_warning,
        field_notes_df,
        live_mode,
        stac_items,
        terrain_df,
    )


@app.cell
def _(mo, terrain_df):
    default_cols = [
        c
        for c in ["uid", "area_in_ha", "plain_area", "slopy_area", "hill_slopes_area", "valley_area", "ridge_area"]
        if c in terrain_df.columns
    ]
    col_picker = mo.ui.multiselect(
        options=list(terrain_df.columns),
        value=default_cols or list(terrain_df.columns[:6]),
        label="Select Terrain Columns to Inspect & Export",
    )
    return (col_picker,)


@app.cell
def _(
    assets_df,
    col_picker,
    collection_url,
    custom_warning,
    field_notes_df,
    live_mode,
    mo,
    pd,
    stac_items,
    terrain_df,
):
    selected_cols = [c for c in col_picker.value if c in terrain_df.columns]
    blocks = [mo.md("## 2. Live Tehsil STAC Catalog & Terrain Dataset")]
    if custom_warning:
        blocks.append(mo.callout(mo.md(custom_warning), kind="warn"))
    blocks.append(
        mo.callout(
            mo.md(
                f"**Data Source:** {live_mode}\n\n"
                f"**STAC Collection:** `{collection_url}` · **Published Layers in Tehsil:** `{len(stac_items)}`"
            ),
            kind="success" if live_mode.startswith("Live CoRE Stack") else "warn",
        )
    )
    if selected_cols:
        view_df = terrain_df[selected_cols]
        csv_bytes = view_df.to_csv(index=False).encode("utf-8")
        blocks.append(
            mo.hstack(
                [
                    col_picker,
                    mo.download(
                        data=csv_bytes,
                        filename="corestack_terrain_selection.csv",
                        mimetype="text/csv",
                        label="Download Selected Terrain CSV",
                    ),
                ],
                justify="space-between",
                align="end",
                wrap=True,
            )
        )
        blocks.append(mo.ui.table(view_df.head(50), selection=None))
    else:
        blocks.append(col_picker)
        blocks.append(mo.callout(mo.md("Select at least one column above to preview and download the terrain table."), kind="info"))

    blocks.extend(
        [
            mo.md("### STAC Field Descriptions (`table:columns`)"),
            mo.ui.table(field_notes_df, selection=None),
            mo.md("### Published Downloads & QGIS Style Assets (`terrain_vector`)"),
            mo.ui.table(assets_df, selection=None) if not assets_df.empty else mo.md("No asset table returned for this layer."),
            mo.md("### All Published Layers in This Tehsil Collection"),
            mo.ui.table(pd.DataFrame(stac_items), selection=None) if stac_items else mo.md("Offline fallback mode active."),
        ]
    )
    mo.vstack(blocks, gap=0.8)


if __name__ == "__main__":
    app.run()
