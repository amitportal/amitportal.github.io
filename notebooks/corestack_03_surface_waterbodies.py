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
    app_title="Surface Waterbodies & Seasonal Storage — Rural India",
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
def _(re):
    LANG_OPTIONS = {
        "English + हिन्दी (Hindi)": "hi",
        "English + ગુજરાતી (Gujarati)": "gu",
        "English + বাংলা (Bengali)": "bn",
        "English + मराठी (Marathi)": "mr",
        "English + தமிழ் (Tamil)": "ta",
        "English + తెలుగు (Telugu)": "te",
        "English only": "en",
    }
    UI_DICT = {
        "title": {"hi": "तालाब, झील और मौसमी जल भंडारण", "gu": "તળાવો અને મોસમી પાણીનો સંગ્રહ", "bn": "পুকুর, জলাশয় ও মৌসুমি জল সঞ্চয়", "mr": "तलाव आणि हंगامی पाणीसाठा", "ta": "குளங்கள் மற்றும் பருவகால நீர் சேமிப்பு", "te": "చెరువులు మరియు కాలానుగుణ నీటి నిల్వ"},
        "subtitle": {"hi": "600+ भारतीय प्रखंडों में खरीफ़ (मानसून), रबी और ज़ायद (साल भर) सतही जल फैलाव की तुलना करें।", "gu": "600+ બ્લોકમાં ખરીફ, રવિ અને ઉનાળુ પાણીનો ફેલાવો જુઓ.", "bn": "৬০০+ ব্লকে খরিফ, রবি ও গ্রীষ্মকালীন জলাশয়ের বিস্তার তুলনা করুন।", "mr": "600+ तालुक्यांमधील खरीप, रब्बी आणि बारमाही पाणीसाठा पहा.", "ta": "600+ வட்டாரங்களில் பருவகால நீர்நிலை பரப்பளவை ஒப்பிடுங்கள்.", "te": "600+ బ్లాకులలో ఖరీఫ్, రబీ మరియు ఏడాది పొడవునా నీటి నిల్వలను చూడండి."},
        "state": {"hi": "राज्य", "gu": "રાજ્ય", "bn": "রাজ্য", "mr": "राज्य", "ta": "மாநிலம்", "te": "రాష్ట్రం"},
        "district": {"hi": "ज़िला", "gu": "જિલ્લો", "bn": "জেলা", "mr": "जिल्हा", "ta": "மாவட்டம்", "te": "జిల్లా"},
        "block": {"hi": "प्रखंड / तहसील", "gu": "તાલુકો / બ્લોક", "bn": "ব্লক", "mr": "तालुका", "ta": "வட்டாரம்", "te": "మండలం"},
    }
    STATES_NATIVE = {"bihar":{"hi":"बिहार","bn":"বিহার"},"uttar pradesh":{"hi":"उत्तर प्रदेश"},"gujarat":{"hi":"गुजरात","gu":"ગુજરાત"},"jharkhand":{"hi":"झारखंड"},"rajasthan":{"hi":"राजस्थान"},"maharashtra":{"hi":"महाराष्ट्र","mr":"महाराष्ट्र"},"tamil nadu":{"hi":"तमिलनाडु","ta":"தமிழ்நாடு"},"west bengal":{"hi":"पश्चिम बंगाल","bn":"পশ্চিমবঙ্গ"},"madhya pradesh":{"hi":"मध्य प्रदेश"},"odisha":{"hi":"ओडिशा"},"karnataka":{"hi":"कर्नाटक"},"kerala":{"hi":"केरल"},"andhra pradesh":{"hi":"आंध्र प्रदेश","te":"ఆంధ్రప్రదేశ్"},"telangana":{"hi":"तेलंगाना","te":"తెలంగాణ"}}
    _SCRIPT_BASES = [(0x0900,0x097F,0x0900),(0x0980,0x09FF,0x0980),(0x0A00,0x0A7F,0x0A00),(0x0A80,0x0AFF,0x0A80),(0x0B00,0x0B7F,0x0B00),(0x0B80,0x0BFF,0x0B80),(0x0C00,0x0C7F,0x0C00)]
    _DEV_INDEP = {0x05:"a",0x06:"aa",0x07:"i",0x08:"ee",0x09:"u",0x0A:"oo",0x0E:"e",0x0F:"e",0x10:"ai",0x12:"o",0x13:"o",0x14:"au"}
    _DEV_CONS = {0x15:"k",0x16:"kh",0x17:"g",0x18:"gh",0x1A:"ch",0x1B:"chh",0x1C:"j",0x1D:"jh",0x1F:"t",0x20:"th",0x21:"d",0x22:"dh",0x23:"n",0x24:"t",0x25:"th",0x26:"d",0x27:"dh",0x28:"n",0x2A:"p",0x2B:"ph",0x2C:"b",0x2D:"bh",0x2E:"m",0x2F:"y",0x30:"r",0x32:"l",0x35:"v",0x36:"sh",0x37:"sh",0x38:"s",0x39:"h"}
    _DEV_MATRA = {0x3E:"a",0x3F:"i",0x40:"i",0x41:"u",0x42:"u",0x46:"e",0x47:"e",0x48:"ai",0x4A:"o",0x4B:"o",0x4C:"au"}
    _LAT_CONS = [("chh","छ"),("kh","ख"),("gh","घ"),("ch","च"),("jh","झ"),("th","थ"),("dh","ध"),("ph","फ"),("bh","भ"),("sh","श"),("k","क"),("g","ग"),("c","क"),("j","ज"),("t","त"),("d","द"),("n","न"),("p","प"),("b","ब"),("m","म"),("y","य"),("r","र"),("l","ल"),("v","व"),("w","व"),("s","स"),("h","ह")]
    _LAT_VOW_INIT = [("aa","आ"),("ai","ऐ"),("au","औ"),("ee","ई"),("oo","ऊ"),("a","अ"),("i","इ"),("u","उ"),("e","ए"),("o","ओ")]
    _LAT_VOW_MATRA = [("aa","ा"),("ai","ै"),("au","ौ"),("ee","ी"),("oo","ू"),("a",""),("i","ि"),("u","ु"),("e","े"),("o","ो")]

    def indic_to_latin(text: str) -> str:
        out, n, i = [], len(text), 0
        while i < n:
            cp = ord(text[i]); base = next((b for lo, hi, b in _SCRIPT_BASES if lo <= cp <= hi), None)
            if base is None: out.append(text[i]); i += 1; continue
            off = cp - base
            if off in _DEV_INDEP: out.append(_DEV_INDEP[off]); i += 1
            elif off in _DEV_CONS:
                c_str = _DEV_CONS[off]; nxt = i + 1
                if nxt < n and ord(text[nxt]) - base == 0x3C: nxt += 1
                if nxt < n:
                    noff = ord(text[nxt]) - base
                    if noff == 0x4D: out.append(c_str); i = nxt + 1; continue
                    if noff in _DEV_MATRA: out.append(c_str + _DEV_MATRA[noff]); i = nxt + 1; continue
                at_end = nxt >= n or not any(lo <= ord(text[nxt]) <= hi for lo, hi, _ in _SCRIPT_BASES)
                out.append(c_str if at_end else c_str + "a"); i = nxt
            elif off in (0x01, 0x02): out.append("n"); i += 1
            else: i += 1
        return "".join(out)

    def _dev_to_script(dev: str, lang: str) -> str:
        if lang in ("hi", "mr"): return dev
        off = {"bn":0x0080,"gu":0x0180,"ta":0x0280,"te":0x0300}.get(lang, 0)
        if not off: return dev
        ta_fold = {0x16:0x15,0x17:0x15,0x18:0x15,0x1B:0x1A,0x1D:0x1C,0x20:0x1F,0x21:0x1F,0x22:0x1F,0x25:0x24,0x26:0x24,0x27:0x24,0x2B:0x2A,0x2C:0x2A,0x2D:0x2A,0x36:0x38,0x02:0x29,0x01:0x29,0x3C:None}
        out = []
        for ch in dev:
            cp = ord(ch)
            if 0x0900 <= cp <= 0x097F:
                rel = cp - 0x0900
                if lang == "ta" and rel in ta_fold:
                    if ta_fold[rel] is None: continue
                    rel = ta_fold[rel]
                elif rel == 0x3C: continue
                out.append(chr(0x0900 + off + rel))
            else: out.append(ch)
        return "".join(out)

    def bi_place(name: str, lang: str) -> str:
        c = name.replace("_", " ").strip().title()
        if lang == "en": return c
        tl = c.lower()
        if tl in STATES_NATIVE:
            tr = STATES_NATIVE[tl].get(lang) or _dev_to_script(STATES_NATIVE[tl]["hi"], lang)
            return f"{c} · {tr}"
        words_dev = []
        for w in tl.split():
            if not re.search(r"[a-z]", w): words_dev.append(w); continue
            res, i, n = [], 0, len(w)
            while i < n:
                if i == 0:
                    hv = False
                    for k, v in _LAT_VOW_INIT:
                        if w.startswith(k, i): res.append(v); i += len(k); hv = True; break
                    if hv: continue
                hc = False
                for k, cc in _LAT_CONS:
                    if w.startswith(k, i):
                        i += len(k)
                        if k == "n" and i < n and w[i] in "kgcjtdpb": res.append("ं"); hc = True; break
                        vh = None
                        for vk, vm in _LAT_VOW_MATRA:
                            if w.startswith(vk, i):
                                if i + len(vk) == n and vk in ("a","i","u"): vm = {"a":"ा","i":"ी","u":"ू"}[vk]
                                vh = vm; i += len(vk); break
                        res.append(cc + vh if vh is not None else (cc + "्" if i < n and w[i].isalpha() and w[i] not in "aeiou" else cc))
                        hc = True; break
                if hc: continue
                res.append(w[i]); i += 1
            words_dev.append("".join(res))
        tr = _dev_to_script(" ".join(words_dev), lang)
        return f"{c} · {tr}" if tr else c

    def bi_ui(key: str, en_text: str, lang: str) -> str:
        if lang == "en": return en_text
        tr = UI_DICT.get(key, {}).get(lang)
        return f"{en_text} · {tr}" if tr else en_text

    _INDIC_HINTS = {"लखनऊ": "lucknow", "बांका": "banka", "जमुई": "jamui", "मसलिया": "masalia", "दुमका": "dumka", "हिलसा": "hilsa", "थराद": "tharad", "झाँसी": "jhansi", "झांसी": "jhansi", "मिर्ज़ापुर": "mirzapur", "भदोही": "bhadohi", "फतेहपुर": "fatehpur", "जौनपुर": "jaunpur"}

    def phonetic_norm(text: str) -> str:
        raw = " ".join(_INDIC_HINTS.get(tok, tok) for tok in (text or "").strip().split())
        s = re.sub(r"[^a-z0-9]+", " ", indic_to_latin(raw).lower()).strip()
        for a, b in [("chh","@"),("ch","@"),("kh","k"),("gh","g"),("jh","j"),("th","t"),("dh","d"),("ph","f"),("bh","b"),("sh","s"),("ck","k"),("q","k"),("c","k"),("@","ch"),("iya","ia"),("ow","u"),("au","u"),("ou","u"),("ee","i"),("oo","u"),("aa","a"),("v","w"),("z","j")]:
            s = s.replace(a, b)
        return re.sub(r"(.)\1+", r"\1", s)

    return LANG_OPTIONS, bi_place, bi_ui, phonetic_norm


@app.cell
def _(re, requests):
    FALLBACK_BLOCKS = [("bihar","jamui","jamui"),("bihar","banka","banka"),("bihar","nalanda","hilsa"),("jharkhand","dumka","masalia")]
    blocks_cat = []
    try:
        r_c = requests.get("https://api.stac.core-stack.org/collections?limit=1000", timeout=20)
        r_c.raise_for_status()
        for _c in r_c.json().get("collections", []):
            _m = re.search(r"for\s+(.+?)\s+block\s+data\s+in\s+(.+?),\s+(.+)$", _c.get("description") or "", re.I)
            if _m:
                blocks_cat.append(tuple(x.strip().lower().replace(" ", "_") for x in (_m.group(3), _m.group(2), _m.group(1))))
    except Exception:
        pass
    blocks_cat = sorted(set(blocks_cat or FALLBACK_BLOCKS))
    cat_tree = {}
    for _st, _dt, _th in blocks_cat:
        cat_tree.setdefault(_st, {}).setdefault(_dt, []).append(_th)
    return blocks_cat, cat_tree


@app.cell
def _(LANG_OPTIONS, mo):
    lang_picker = mo.ui.dropdown(options=LANG_OPTIONS, value="English + हिन्दी (Hindi)", label="Language · भाषा")
    block_search = mo.ui.text(value="", placeholder="Search any block or district in English or हिन्दी (e.g. Jamui, जमुई, Banka)...", label="Quick Block / District Search · प्रखंड खोजें", full_width=True)
    year_dd = mo.ui.dropdown(options=["17-18", "18-19", "19-20", "20-21", "21-22", "22-23", "23-24", "24-25"], value="23-24", label="Agricultural Year · कृषि वर्ष")
    return block_search, lang_picker, year_dd


@app.cell
def _(bi_ui, block_search, blocks_cat, cat_tree, lang_picker, mo, sys, year_dd):
    lang = lang_picker.value
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    code_link = (
        ' <a href="./corestack_03_surface_waterbodies.html" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (is_wasm and is_edit)
        else (' <a href="./corestack_03_surface_waterbodies_code.html" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>' if is_wasm else "")
    )
    mo.vstack([
        mo.md(f"# {bi_ui('title', 'Surface Waterbodies & Seasonal Storage', lang)}\n{bi_ui('subtitle', f'Compare Kharif (monsoon), Rabi (winter), and perennial Zaid surface water across {len(blocks_cat)} blocks in {len(cat_tree)} states.', lang)} {code_link}"),
        mo.hstack([lang_picker, block_search, year_dd], widths=[0.9, 1.8, 0.8], align="end", wrap=True, gap=1),
    ], gap=0.5)
    return (lang,)


@app.cell
def _(bi_place, bi_ui, cat_tree, lang, mo):
    st_opts = {bi_place(st, lang): st for st in sorted(cat_tree.keys())}
    def_st = next((k for k, v in st_opts.items() if v == "bihar"), next(iter(st_opts.keys())))
    st_pick = mo.ui.dropdown(options=st_opts, value=def_st, label=f"1. {bi_ui('state', 'State', lang)}")
    return (st_pick,)


@app.cell
def _(bi_place, bi_ui, cat_tree, lang, mo, st_pick):
    dt_opts = {bi_place(dt, lang): dt for dt in sorted(cat_tree.get(st_pick.value, {}).keys())}
    def_dt = next((k for k, v in dt_opts.items() if v == "jamui"), next(iter(dt_opts.keys())))
    dt_pick = mo.ui.dropdown(options=dt_opts, value=def_dt, label=f"2. {bi_ui('district', 'District', lang)}")
    return (dt_pick,)


@app.cell
def _(bi_place, bi_ui, cat_tree, dt_pick, lang, mo, st_pick):
    th_opts = {bi_place(th, lang): th for th in sorted(cat_tree.get(st_pick.value, {}).get(dt_pick.value, []))}
    def_th = next((k for k, v in th_opts.items() if v == "jamui"), next(iter(th_opts.keys())))
    th_pick = mo.ui.dropdown(options=th_opts, value=def_th, label=f"3. {bi_ui('block', 'Block / Tehsil', lang)}")
    mo.hstack([st_pick, dt_pick, th_pick], justify="start", wrap=True, gap=1)
    return (th_pick,)


@app.cell
def _(bi_place, block_search, blocks_cat, dt_pick, lang, np, pd, phonetic_norm, requests, st_pick, th_pick, urljoin):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    st_s, dt_s, th_s = st_pick.value, dt_pick.value, th_pick.value
    search_warn = None
    q_raw = block_search.value.strip()
    if q_raw:
        qn = phonetic_norm(q_raw)
        hits = []
        for _bst, _bdt, _bth in blocks_cat:
            if qn == phonetic_norm(_bth): hits.append((0, _bst, _bdt, _bth))
            elif qn == phonetic_norm(_bdt): hits.append((1, _bst, _bdt, _bth))
            elif len(qn) >= 3 and (qn in phonetic_norm(_bth) or qn in phonetic_norm(_bdt)): hits.append((2, _bst, _bdt, _bth))
        if hits:
            hits.sort(); _, st_s, dt_s, th_s = hits[0]
        else:
            search_warn = f"No published CoRE Stack block matched `{q_raw}`. Pick any published block from State → District → Block above."

    item_name = f"{st_s}_{dt_s}_{th_s}_surface_water_bodies_vector"
    item_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/{item_name}/{item_name}.json")
    YEAR_PAIRS = ["17-18", "18-19", "19-20", "20-21", "21-22", "22-23", "23-24", "24-25"]

    swb_df = pd.DataFrame()
    is_live = False
    source_status = "Showing sample waterbodies dataset"
    try:
        r_m = requests.get(item_url, timeout=20); r_m.raise_for_status()
        href = (r_m.json().get("assets") or {}).get("data", {}).get("href", "")
        if href:
            sep = "&" if "?" in href else "?"
            wfs_url = href if "maxFeatures=" in href else f"{href}{sep}maxFeatures=500"
            r_w = requests.get(wfs_url, timeout=30); r_w.raise_for_status()
            live_rows = [(f.get("properties") or {}) for f in r_w.json().get("features", []) if isinstance(f, dict)]
            live_rows = [r for r in live_rows if r]
            if live_rows:
                swb_df = pd.DataFrame(live_rows)
                is_live = True
                source_status = f"Live CoRE Stack data · {bi_place(th_s, lang)}, {bi_place(dt_s, lang)}, {bi_place(st_s, lang)} ({len(swb_df)} waterbodies)"
    except Exception:
        pass

    if swb_df.empty or len(swb_df.columns) == 0:
        rng = np.random.default_rng(17)
        rows = []
        for idx in range(45):
            area_ha = round(float(rng.lognormal(mean=-0.4, sigma=0.95)), 2)
            rec = {"wb_id": f"WB_{idx + 101}", "area_ored": area_ha}
            for _yp in YEAR_PAIRS:
                k_p = float(np.clip(rng.normal(78, 14), 10, 100))
                kr_p = float(np.clip(k_p * rng.uniform(0.45, 0.82), 0, k_p))
                krz_p = float(np.clip(kr_p * rng.uniform(0.20, 0.65), 0, kr_p))
                rec[f"area_{_yp}"] = round(area_ha * k_p / 100.0, 3)
                rec[f"k_{_yp}"], rec[f"kr_{_yp}"], rec[f"krz_{_yp}"] = round(k_p, 1), round(kr_p, 1), round(krz_p, 1)
            rows.append(rec)
        swb_df = pd.DataFrame(rows)

    def _pick_id(row, idx):
        for col in ("wb_id", "UID", "uid", "unique_id", "ba_id"):
            if col in row.index:
                val = row[col]
                if pd.notna(val) and str(val).strip() and str(val).strip().lower() != "none":
                    vn = str(row.get("village_name") or "").strip()
                    return f"{val} ({bi_place(vn, lang)})" if (vn and vn.lower() != "none") else str(val)
        return f"WB_{idx + 1}"

    seen_ids, wb_ids = {}, []
    for idx, (_, row) in enumerate(swb_df.iterrows()):
        base_id = _pick_id(row, idx)
        seen_ids[base_id] = seen_ids.get(base_id, 0) + 1
        wb_ids.append(base_id if seen_ids[base_id] == 1 else f"{base_id} #{seen_ids[base_id]}")
    swb_df["_wb_id"] = wb_ids

    if "area_ored" in swb_df.columns:
        swb_df["_footprint_ha"] = pd.to_numeric(swb_df["area_ored"], errors="coerce")
    elif "total_area" in swb_df.columns:
        swb_df["_footprint_ha"] = pd.to_numeric(swb_df["total_area"], errors="coerce")
    else:
        acols = [f"area_{y_k}" for y_k in YEAR_PAIRS if f"area_{y_k}" in swb_df.columns]
        swb_df["_footprint_ha"] = swb_df[acols].apply(pd.to_numeric, errors="coerce").max(axis=1) if acols else 0.5
    swb_df["_footprint_ha"] = swb_df["_footprint_ha"].fillna(0.0).clip(lower=0.0)
    return YEAR_PAIRS, is_live, search_warn, source_status, swb_df


@app.cell
def _(mo, swb_df):
    top_ids = swb_df.sort_values("_footprint_ha", ascending=False)["_wb_id"].head(40).tolist()
    wb_picker = mo.ui.dropdown(options=top_ids, value=top_ids[0], label="4. Inspect Individual Pond / Waterbody (largest first) · तालाब चुनें")
    wb_picker
    return (wb_picker,)


@app.cell
def _(YEAR_PAIRS, is_live, mo, np, pd, plt, search_warn, source_status, swb_df, wb_picker, year_dd):
    plt.close("all")

    def _num(val, default: float = 0.0) -> float:
        v = pd.to_numeric(val, errors="coerce")
        return default if (pd.isna(v) or not np.isfinite(float(v))) else float(v)

    totals_rows = []
    for yp in YEAR_PAIRS:
        a_col, k_col, kr_col, krz_col = f"area_{yp}", f"k_{yp}", f"kr_{yp}", f"krz_{yp}"
        a_sum = float(pd.to_numeric(swb_df[a_col], errors="coerce").fillna(0.0).sum()) if a_col in swb_df.columns else 0.0
        k_sum = float((pd.to_numeric(swb_df[k_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if k_col in swb_df.columns else a_sum
        kr_sum = float((pd.to_numeric(swb_df[kr_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if kr_col in swb_df.columns else 0.0
        krz_sum = float((pd.to_numeric(swb_df[krz_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if krz_col in swb_df.columns else 0.0
        totals_rows.append({"Year · वर्ष": yp, "Kharif (ha) · खरीफ़": k_sum, "Through Rabi (ha) · रबी": kr_sum, "Perennial Zaid (ha) · ज़ायद": krz_sum})
    totals_df = pd.DataFrame(totals_rows)

    fig_tehsil, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 3.8))
    ax1.plot(totals_df["Year · वर्ष"], totals_df["Kharif (ha) · खरीफ़"], marker="o", color="#0284c7", label="Kharif")
    ax1.plot(totals_df["Year · वर्ष"], totals_df["Through Rabi (ha) · रबी"], marker="o", color="#d97706", label="Through Rabi")
    ax1.plot(totals_df["Year · वर्ष"], totals_df["Perennial Zaid (ha) · ज़ायद"], marker="o", color="#7c3aed", label="Through Zaid")
    ax1.set_title("Seasonal Water Availability (Overlapping Extents)"); ax1.set_ylabel("Surface water area (ha)")
    ax1.tick_params(axis="x", rotation=40); ax1.legend(fontsize=8); ax1.grid(axis="y", alpha=0.2)

    q95 = float(swb_df["_footprint_ha"].quantile(0.95)) if len(swb_df) else 1.0
    ax2.hist(swb_df["_footprint_ha"].clip(upper=max(0.05, q95 + 0.01)), bins=20, color="#10b981", edgecolor="white")
    ax2.set_title("Historical Footprints (<= 95th pct)"); ax2.set_xlabel("Footprint (ha)"); ax2.set_ylabel("Count")
    fig_tehsil.tight_layout()

    match_wb = swb_df[swb_df["_wb_id"] == str(wb_picker.value)]
    wb_row = match_wb.iloc[0] if not match_wb.empty else swb_df.iloc[0]
    fp_ha = _num(wb_row["_footprint_ha"])
    wb_ts_df = pd.DataFrame([{"Year": yp, "K": round(_num(wb_row.get(f"k_{yp}", 0)) * fp_ha / 100.0, 3), "KR": round(_num(wb_row.get(f"kr_{yp}", 0)) * fp_ha / 100.0, 3), "KRZ": round(_num(wb_row.get(f"krz_{yp}", 0)) * fp_ha / 100.0, 3)} for yp in YEAR_PAIRS])

    fig_wb, axw = plt.subplots(figsize=(9.5, 3.3))
    x_pos = range(len(YEAR_PAIRS))
    axw.bar([x - 0.25 for x in x_pos], wb_ts_df["K"], width=0.25, color="#0284c7", label="Kharif")
    axw.bar(x_pos, wb_ts_df["KR"], width=0.25, color="#d97706", label="Through Rabi")
    axw.bar([x + 0.25 for x in x_pos], wb_ts_df["KRZ"], width=0.25, color="#7c3aed", label="Through Zaid")
    axw.axhline(fp_ha, color="#ef4444", linestyle="--", linewidth=1.1, label=f"Full historical footprint ({fp_ha:.2f} ha)")
    axw.set_xticks(list(x_pos)); axw.set_xticklabels(YEAR_PAIRS); axw.set_ylabel("Water area (ha)")
    axw.set_title("Selected Waterbody — Seasonal Water Retention"); axw.legend(fontsize=8, ncol=4); fig_wb.tight_layout()

    sel_yr = year_dd.value
    yr_summary = totals_df[totals_df["Year · वर्ष"] == sel_yr].iloc[0]
    csv_out = totals_df.to_csv(index=False).encode("utf-8")

    blocks = []
    if search_warn:
        blocks.append(mo.callout(mo.md(search_warn), kind="warn"))
    blocks.extend([
        mo.callout(
            mo.md(
                f"**{source_status}**\n\n"
                f"**Year `{sel_yr}` Tehsil Totals:** Kharif · खरीफ़ `{yr_summary['Kharif (ha) · खरीफ़']:.1f} ha` → "
                f"Rabi · रबी `{yr_summary['Through Rabi (ha) · रबी']:.1f} ha` → Perennial Zaid · ज़ायद `{yr_summary['Perennial Zaid (ha) · ज़ायद']:.1f} ha`"
            ),
            kind="success" if is_live else "warn",
        ),
        fig_tehsil,
        fig_wb,
        mo.hstack([mo.md("### Annual Surface Water Summary · वार्षिक जल भंडारण तालिका"), mo.download(data=csv_out, filename="corestack_surface_waterbodies_summary.csv", mimetype="text/csv", label="Download Summary CSV")], justify="space-between", align="center", wrap=True),
        mo.ui.table(totals_df.round(2), selection=None),
    ])
    mo.vstack(blocks, gap=0.85)


if __name__ == "__main__":
    app.run()
