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
    app_title="CoRE Stack 05 — Discover & QML-Style Layers Through STAC",
)


@app.cell
def _():
    import json
    import sys
    import xml.etree.ElementTree as ET

    import marimo as mo
    import matplotlib.pyplot as plt
    import numpy as np
    import pandas as pd
    import requests
    from matplotlib.collections import LineCollection
    from matplotlib.lines import Line2D

    try:
        import pyodide_http

        pyodide_http.patch_all()
    except ImportError:
        pass

    plt.rcParams.update({"axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 110})
    return ET, Line2D, LineCollection, json, mo, np, pd, plt, requests, sys


@app.cell
def _(mo, sys):
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    if is_wasm and is_edit:
        mode_hint = (
            '<em>Editing live Python code — modify any cell and re-run, or '
            '<a href="./corestack_05_use_stac.html" target="_blank" rel="noopener noreferrer">open clean App View ↗</a>.</em>'
        )
    elif is_wasm:
        mode_hint = (
            '<em>Running as an interactive app — want to inspect or edit the Python code directly? '
            '<a href="./corestack_05_use_stac_code.html" target="_blank" rel="noopener noreferrer">Open editable Python code in a new tab ↗</a>.</em>'
        )
    else:
        mode_hint = "<em>Running locally in Marimo — public STAC API needs zero API key.</em>"

    mo.md(f"""
    # CoRE Stack 05 — Search & Style Map Layers Through the Public STAC Catalog

    Interactive browser app edition of `05_use_stac.ipynb`.
    Search CoRE Stack's public catalog (`https://api.stac.core-stack.org/`, zero API key) by place or keyword, read the official **QGIS `.qml` map style**, and draw stream-order drainage maps live right in your browser.
    {mode_hint}
    """)


@app.cell
def _(mo):
    STAC_API = "https://api.stac.core-stack.org"
    COLLECTION_PRESETS = {
        "Masalia (Jharkhand · Dumka) — default": ("masalia", "jharkhand_dumka_masalia_drainage_lines_vector", [87.077057, 24.086295, 87.300217, 24.288611]),
        "Banka (Bihar · Banka)": ("banka", "bihar_banka_banka_drainage_lines_vector", [86.80, 24.75, 87.05, 25.00]),
        "Jamui (Bihar · Jamui)": ("jamui", "bihar_jamui_jamui_drainage_lines_vector", [86.10, 24.80, 86.38, 25.05]),
        "Hilsa (Bihar · Nalanda)": ("hilsa", "bihar_nalanda_hilsa_drainage_lines_vector", [85.20, 25.22, 85.42, 25.42]),
    }
    col_picker = mo.ui.dropdown(
        options=COLLECTION_PRESETS,
        value="Masalia (Jharkhand · Dumka) — default",
        label="Place / STAC Collection",
    )
    custom_col_id = mo.ui.text(value="", placeholder="Optional: e.g. banka or hilsa", label="Or type custom collection")
    keyword_input = mo.ui.text(value="drainage", label="Filter layers by keyword")
    mo.hstack([col_picker, custom_col_id, keyword_input], justify="start", wrap=True, gap=1)
    return STAC_API, col_picker, custom_col_id, keyword_input


@app.cell
def _(ET, STAC_API, col_picker, custom_col_id, keyword_input, pd, requests):
    preset_col, drainage_item_id, preset_bbox = col_picker.value
    is_custom_col = bool(custom_col_id.value.strip())
    col_id = custom_col_id.value.strip().lower() if is_custom_col else preset_col
    bbox = None if is_custom_col else list(preset_bbox)
    kw = keyword_input.value.strip().lower()

    items_df = pd.DataFrame()
    drainage_feats = []
    qml_xml_bytes = b""
    qml_classes = []
    stac_status = "Offline Fallback Snapshot"
    live_search_ok = False

    try:
        payload = {"collections": [col_id], "limit": 100}
        if bbox is not None:
            payload["bbox"] = bbox
        search_resp = requests.post(f"{STAC_API}/search", json=payload, timeout=25)
        search_resp.raise_for_status()
        features = search_resp.json().get("features", [])
        live_search_ok = True
        rows = []
        target_item = None
        for it in features:
            props = it.get("properties") or {}
            kws = props.get("keywords") or []
            item_id_s = str(it.get("id", ""))
            if (not is_custom_col and item_id_s == drainage_item_id) or (target_item is None and "drainage_lines_vector" in item_id_s):
                target_item = it
            if not kw or kw in item_id_s.lower() or kw in str(props.get("title", "")).lower() or any(kw in str(k).lower() for k in kws):
                rows.append(
                    {
                        "Item ID": item_id_s,
                        "Layer Title": props.get("title", ""),
                        "Keywords": ", ".join(str(k) for k in kws),
                        "Has QML Style": "Yes" if "style" in (it.get("assets") or {}) else "No",
                    }
                )
        items_df = pd.DataFrame(rows)

        if target_item:
            if bbox is None and isinstance(target_item.get("bbox"), list) and len(target_item["bbox"]) == 4:
                bbox = [float(v) for v in target_item["bbox"]]
            assets = target_item.get("assets") or {}
            data_href = (assets.get("data") or {}).get("href", "")
            style_href = (assets.get("style") or {}).get("href", "")
            if data_href:
                sep = "&" if "?" in data_href else "?"
                bbox_part = f"bbox={','.join(map(str, bbox))},EPSG:4326&" if bbox else ""
                wfs_url = f"{data_href}{sep}{bbox_part}maxFeatures=900"
                r_wfs = requests.get(wfs_url, timeout=30)
                r_wfs.raise_for_status()
                drainage_feats = [f for f in r_wfs.json().get("features", []) if isinstance(f, dict)]

            if style_href:
                try:
                    st_resp = requests.get(style_href, timeout=20)
                    st_resp.raise_for_status()
                    qml_xml_bytes = st_resp.content
                    renderer = ET.fromstring(qml_xml_bytes).find("renderer-v2")
                    if renderer is not None:
                        symbols = {s.get("name"): s for s in renderer.findall("symbols/symbol")}
                        for cat in renderer.findall("categories/category"):
                            if not cat.get("value"):
                                continue
                            sym = symbols.get(cat.get("symbol"))
                            if sym is None:
                                continue
                            lc_opt = sym.find(".//Option[@name='line_color']")
                            lw_opt = sym.find(".//Option[@name='line_width']")
                            rgba = tuple(int(v) / 255.0 for v in lc_opt.get("value").split(",")[:4]) if lc_opt is not None else (0.1, 0.5, 0.85, 1.0)
                            lw = float(lw_opt.get("value")) * 72.0 / 25.4 if lw_opt is not None else 1.2
                            qml_classes.append(
                                {
                                    "value": str(cat.get("value")),
                                    "label": str(cat.get("label") or f"Order {cat.get('value')}"),
                                    "colour": rgba,
                                    "width": max(0.6, lw),
                                }
                            )
                except Exception:
                    pass
            qml_note = " + QGIS QML" if qml_classes else " (default stream-order palette)"
            stac_status = f"Live CoRE Stack STAC API + WFS{qml_note} ({col_id} · {len(drainage_feats)} stream segments)"
        else:
            stac_status = f"Live CoRE Stack STAC API ({col_id} · {len(features)} total items found, no drainage_lines_vector layer in this collection)"
    except Exception as exc:
        stac_status = f"Offline Fallback Snapshot ({exc})"

    if not qml_classes:
        qml_classes = [
            {"value": "1", "label": "Order 1", "colour": (0.65, 0.85, 0.96, 0.9), "width": 0.7},
            {"value": "2", "label": "Order 2", "colour": (0.35, 0.70, 0.92, 0.95), "width": 1.2},
            {"value": "3", "label": "Order 3", "colour": (0.12, 0.50, 0.84, 1.0), "width": 1.9},
            {"value": "4", "label": "Order 4", "colour": (0.04, 0.30, 0.68, 1.0), "width": 2.6},
        ]
    if not live_search_ok and not drainage_feats:
        bbox = list(preset_bbox)
        fw0, fs0, fe0, fn0 = bbox
        mx, my = (fw0 + fe0) / 2.0, (fs0 + fn0) / 2.0
        drainage_feats = [
            {"type": "Feature", "properties": {"ORDER": 4}, "geometry": {"type": "LineString", "coordinates": [[fw0 + 0.02, my], [mx, my + 0.02], [fe0 - 0.02, my - 0.01]]}},
            {"type": "Feature", "properties": {"ORDER": 3}, "geometry": {"type": "LineString", "coordinates": [[mx - 0.05, fn0 - 0.03], [mx, my + 0.02]]}},
            {"type": "Feature", "properties": {"ORDER": 2}, "geometry": {"type": "LineString", "coordinates": [[mx + 0.04, fs0 + 0.03], [mx + 0.02, my + 0.01]]}},
            {"type": "Feature", "properties": {"ORDER": 1}, "geometry": {"type": "LineString", "coordinates": [[fw0 + 0.05, fs0 + 0.05], [mx - 0.04, my]]}},
        ]
        items_df = pd.DataFrame([{"Item ID": drainage_item_id, "Layer Title": "Drainage Lines", "Keywords": "hydrology, drainage", "Has QML Style": "Yes"}])
    return (
        bbox,
        col_id,
        drainage_feats,
        items_df,
        kw,
        qml_classes,
        qml_xml_bytes,
        stac_status,
    )


@app.cell
def _(
    Line2D,
    LineCollection,
    bbox,
    col_id,
    drainage_feats,
    items_df,
    json,
    kw,
    mo,
    np,
    plt,
    qml_classes,
    qml_xml_bytes,
    stac_status,
):
    plt.close("all")

    def _extract_lines(geom):
        if not geom:
            return []
        coords = geom.get("coordinates") or []
        if geom.get("type") == "LineString":
            return [coords] if coords else []
        if geom.get("type") == "MultiLineString":
            return [c for c in coords if c]
        return []

    def _norm_order(props):
        p = props or {}
        raw = p.get("ORDER")
        if raw is None:
            raw = p.get("order", "1")
        try:
            return str(int(float(raw)))
        except Exception:
            return str(raw).strip() or "1"

    fig_stac, ax = plt.subplots(figsize=(9.5, 6.0))
    xs, ys = [], []
    for c in qml_classes:
        segs = []
        for f in drainage_feats:
            ord_v = _norm_order(f.get("properties"))
            if ord_v != c["value"]:
                continue
            for line in _extract_lines(f.get("geometry")):
                if len(line) >= 2:
                    arr = np.asarray(line, dtype=float)[:, :2]
                    segs.append(arr)
                    xs.extend(arr[:, 0])
                    ys.extend(arr[:, 1])
        if segs:
            ax.add_collection(LineCollection(segs, colors=[c["colour"]], linewidths=c["width"]))

    if bbox and len(bbox) == 4:
        w0, s0, e0, n0 = bbox
        ax.plot([w0, e0, e0, w0, w0], [s0, s0, n0, n0, s0], color="#16a34a", linewidth=1.6, linestyle="--", label="STAC search bbox")
        if xs and ys:
            ax.set_xlim(min(min(xs), w0) - 0.01, max(max(xs), e0) + 0.01)
            ax.set_ylim(min(min(ys), s0) - 0.01, max(max(ys), n0) + 0.01)
        else:
            ax.set_xlim(w0 - 0.01, e0 + 0.01)
            ax.set_ylim(s0 - 0.01, n0 + 0.01)
    elif xs and ys:
        ax.set_xlim(min(xs) - 0.01, max(xs) + 0.01)
        ax.set_ylim(min(ys) - 0.01, max(ys) + 0.01)
    else:
        ax.text(0.5, 0.5, f"No drainage segments returned for collection `{col_id}`", ha="center", va="center")
    ax.set_aspect("equal")
    handles = [Line2D([], [], color=c["colour"], linewidth=c["width"], label=c["label"]) for c in qml_classes]
    if bbox:
        handles.append(Line2D([], [], color="#16a34a", linewidth=1.6, linestyle="--", label="Search Bounding Box"))
    ax.legend(handles=handles, title="QML Stream Order", loc="upper right", fontsize=8)
    ax.set_title(f"CoRE Stack STAC Drainage Network (`{col_id}`) — Styled Directly From Published QGIS .qml")
    ax.set_xlabel("Longitude (WGS84)")
    ax.set_ylabel("Latitude (WGS84)")
    fig_stac.tight_layout()

    dl_buttons = []
    if drainage_feats:
        gj_bytes = json.dumps({"type": "FeatureCollection", "features": drainage_feats}).encode("utf-8")
        dl_buttons.append(
            mo.download(data=gj_bytes, filename=f"{col_id}_drainage_lines.geojson", mimetype="application/geo+json", label="Download Drainage GeoJSON")
        )
    if qml_xml_bytes:
        dl_buttons.append(
            mo.download(data=qml_xml_bytes, filename="Drainage-Layer-Style.qml", mimetype="application/xml", label="Download QGIS .qml Style")
        )

    items_block = (
        mo.ui.table(items_df, selection=None)
        if not items_df.empty
        else mo.callout(mo.md(f"No STAC layers matched keyword `{kw}` in collection `{col_id}`. Clear the keyword box to list all layers."), kind="info")
    )

    blocks = [
        mo.callout(
            mo.md(
                f"**Source:** {stac_status}\n\n"
                f"**Collection:** `{col_id}` · **Bounding Box:** `{bbox or 'collection default'}` · **Matching STAC Items:** `{len(items_df)}`"
            ),
            kind="success" if stac_status.startswith("Live") and drainage_feats else "warn",
        ),
        fig_stac,
    ]
    if dl_buttons:
        blocks.append(mo.hstack(dl_buttons, gap=1, wrap=True))
    blocks.extend([mo.md("### Matching STAC Items in Collection"), items_block])
    mo.vstack(blocks, gap=0.85)


if __name__ == "__main__":
    app.run()
