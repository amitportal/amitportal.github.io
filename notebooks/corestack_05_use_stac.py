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
    app_title="Search & Style Map Layers — CoRE Stack STAC Catalog",
)


@app.cell
def _():
    import json
    import re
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
    return ET, Line2D, LineCollection, json, mo, np, pd, plt, re, requests, sys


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
        "title": {"hi": "मानचित्र परतें खोजें और जल निकासी नक्शा देखें", "gu": "નકશાના સ્તરો અને જળ પ્રવાહ નકશો જુઓ", "bn": "মানচিত্র স্তর ও জলনিকাশী মানচিত্র দেখুন", "mr": "नकाशा स्तर आणि जलप्रवाह नकाशा पहा", "ta": "வரைபட அடுக்குகள் மற்றும் நீர்வழி வரைபடம்", "te": "మ్యాప్ పొరలు మరియు నీటి ప్రవాహ మ్యాప్"},
        "subtitle": {"hi": "CoRE Stack के सार्वजनिक कैटलॉग से 600+ भारतीय प्रखंडों के जल निकासी (नदी-नाले) और QGIS मानचित्र स्टाइल देखें और डाउनलोड करें।", "gu": "600+ બ્લોકના જળ પ્રવાહ અને QGIS સ્ટાઇલ જુઓ.", "bn": "৬০০+ ব্লকের নদী-নালা ও QGIS স্টাইল দেখুন।", "mr": "600+ तालुक्यांचे जलप्रवाह आणि QGIS स्टाइल पहा.", "ta": "600+ வட்டாரங்களின் நீர்வழி வரைபடங்களைப் பாருங்கள்.", "te": "600+ బ్లాకుల నీటి ప్రవాహ మ్యాప్‌లను చూడండి."},
        "state": {"hi": "राज्य", "gu": "રાજ્ય", "bn": "রাজ্য", "mr": "राज्य", "ta": "மாநிலம்", "te": "రాష్ట్రం"},
        "district": {"hi": "ज़िला", "gu": "જિલ્લો", "bn": "জেলা", "mr": "जिल्हा", "ta": "மாவட்டம்", "te": "జిల్లా"},
        "block": {"hi": "प्रखंड / तहसील", "gu": "તાલુકો / બ્લોક", "bn": "ব্লক", "mr": "तालुका", "ta": "வட்டாரம்", "te": "మండలం"},
    }
    STATES_NATIVE = {"bihar":{"hi":"बिहार"},"uttar pradesh":{"hi":"उत्तर प्रदेश"},"gujarat":{"hi":"गुजरात","gu":"ગુજરાત"},"jharkhand":{"hi":"झारखंड"},"rajasthan":{"hi":"राजस्थान"},"maharashtra":{"hi":"महाराष्ट्र"},"tamil nadu":{"hi":"तमिलनाडु","ta":"தமிழ்நாடு"},"west bengal":{"hi":"पश्चिम बंगाल","bn":"পশ্চিমবঙ্গ"}}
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

    def _skel(s: str) -> str:
        return " ".join(w[0] + re.sub(r"[aeiou]", "", w[1:]) if len(w) > 1 else w for w in s.split())

    def _damerau(a: str, b: str) -> float:
        if not a or not b: return 0.0
        if a == b: return 1.0
        la, lb = len(a), len(b)
        d = [[0] * (lb + 1) for _ in range(la + 1)]
        for i in range(la + 1): d[i][0] = i
        for j in range(lb + 1): d[0][j] = j
        for i in range(1, la + 1):
            for j in range(1, lb + 1):
                cost = 0 if a[i - 1] == b[j - 1] else 1
                d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
                if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                    d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
        return 1.0 - d[la][lb] / max(la, lb)

    def _ngram(a: str, b: str, n: int = 2) -> float:
        if len(a) < n or len(b) < n: return 1.0 if a == b else 0.0
        sa = {a[i : i + n] for i in range(len(a) - n + 1)}
        sb = {b[i : i + n] for i in range(len(b) - n + 1)}
        return 2.0 * len(sa & sb) / (len(sa) + len(sb))

    def fuzzy_score(q_raw: str, cand_raw: str) -> float:
        qn, cn = phonetic_norm(q_raw), phonetic_norm(cand_raw)
        if not qn or not cn: return 0.0
        if qn == cn: return 1.0
        qs, cs = _skel(qn), _skel(cn)
        dl, ng = _damerau(qn, cn), _ngram(qn, cn, 2)
        sk = _damerau(qs, cs) if (len(qs) >= 2 and len(cs) >= 2) else dl
        base = 0.42 * dl + 0.28 * ng + 0.30 * sk
        if cn.startswith(qn) or qn.startswith(cn):
            base = max(base, 0.88 if min(len(qn), len(cn)) >= 3 else 0.72)
        elif len(qn) >= 3 and qn in cn:
            base = max(base, 0.85)
        qt = [t for t in qn.split() if len(t) >= 2]
        ct = [t for t in cn.split() if len(t) >= 2]
        if len(qt) > 1 or len(ct) > 1:
            t_sc = [max(0.45 * _damerau(q1, c1) + 0.25 * _ngram(q1, c1, 2) + 0.30 * _damerau(_skel(q1), _skel(c1)) for c1 in ct) for q1 in qt]
            if t_sc: base = max(base, (sum(t_sc) / len(t_sc)) * 0.96)
        return round(min(1.0, base), 4)

    return LANG_OPTIONS, bi_place, bi_ui, fuzzy_score, phonetic_norm


@app.cell
def _(re, requests):
    STAC_API = "https://api.stac.core-stack.org"
    FALLBACK_COLS = [("jharkhand","dumka","masalia","masalia",[87.077,24.086,87.300,24.289]),("bihar","banka","banka","banka",[86.80,24.75,87.05,25.00]),("bihar","jamui","jamui","jamui",[86.10,24.80,86.38,25.05]),("bihar","nalanda","hilsa","hilsa",[85.20,25.22,85.42,25.42])]
    stac_blocks = []
    try:
        r_c = requests.get(f"{STAC_API}/collections?limit=1000", timeout=20)
        r_c.raise_for_status()
        for _c in r_c.json().get("collections", []):
            _m = re.search(r"for\s+(.+?)\s+block\s+data\s+in\s+(.+?),\s+(.+)$", _c.get("description") or "", re.I)
            if _m:
                _th, _dt, _st = [x.strip().lower().replace(" ", "_") for x in (_m.group(1), _m.group(2), _m.group(3))]
                _bb = ((_c.get("extent") or {}).get("spatial") or {}).get("bbox")
                _b4 = _bb[0] if (isinstance(_bb, list) and _bb and len(_bb[0]) == 4) else None
                stac_blocks.append((_st, _dt, _th, _c.get("id") or _th, _b4))
    except Exception:
        pass
    if not stac_blocks:
        stac_blocks = list(FALLBACK_COLS)
    cat_tree = {}
    col_meta = {}
    for _st, _dt, _th, _cid, _b4 in sorted(stac_blocks):
        cat_tree.setdefault(_st, {}).setdefault(_dt, []).append(_th)
        col_meta[(_st, _dt, _th)] = (_cid, _b4)
    return STAC_API, cat_tree, col_meta, stac_blocks


@app.cell
def _(LANG_OPTIONS, mo):
    lang_picker = mo.ui.dropdown(options=LANG_OPTIONS, value="English + हिन्दी (Hindi)", label="Language · भाषा")
    block_search = mo.ui.text(value="", placeholder="Fuzzy search any block or district (typos & Indian scripts OK: e.g. masalya, मसलिया, banaka, बांका)...", label="Fuzzy Block Search · फ़ज़ी खोज", full_width=True)
    keyword_input = mo.ui.text(value="drainage", label="Filter layers by keyword · परत खोजें")
    return block_search, keyword_input, lang_picker


@app.cell
def _(bi_ui, block_search, cat_tree, keyword_input, lang_picker, mo, stac_blocks, sys):
    lang = lang_picker.value
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    code_link = (
        ' <a href="./corestack_05_use_stac.html" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (is_wasm and is_edit)
        else (' <a href="./corestack_05_use_stac_code.html" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>' if is_wasm else "")
    )
    mo.vstack([
        mo.md(f"# {bi_ui('title', 'Search & Style Map Layers (STAC)', lang)}\n{bi_ui('subtitle', f'Search {len(stac_blocks)} published blocks across {len(cat_tree)} states, load official QGIS .qml styles, and render stream-order drainage maps live.', lang)} {code_link}"),
        mo.hstack([lang_picker, block_search, keyword_input], widths=[0.9, 1.6, 0.9], align="end", wrap=True, gap=1),
    ], gap=0.5)
    return (lang,)


@app.cell
def _(bi_place, bi_ui, block_search, cat_tree, fuzzy_score, lang, mo, stac_blocks):
    q_raw = block_search.value.strip()
    fuzzy_ranked = []
    if q_raw:
        for _bst, _bdt, _bth, _cid, _b4 in stac_blocks:
            sc = max(fuzzy_score(q_raw, _bth), fuzzy_score(q_raw, _cid), fuzzy_score(q_raw, _bdt) * 0.96, fuzzy_score(q_raw, f"{_bth} {_bdt}"), fuzzy_score(q_raw, _bst) * 0.85)
            if sc >= 0.42:
                fuzzy_ranked.append((sc, _bst, _bdt, _bth))
        fuzzy_ranked.sort(key=lambda x: (-x[0], x[3]))
    fuzzy_top = fuzzy_ranked[:12]
    st_opts = {bi_place(st, lang): st for st in sorted(cat_tree.keys())}
    def_st = next((k for k, v in st_opts.items() if v == "jharkhand"), next(iter(st_opts.keys())))
    st_pick = mo.ui.dropdown(options=st_opts, value=def_st, label=f"1. {bi_ui('state', 'State', lang)}")
    fuzzy_pick = None
    if fuzzy_top:
        f_opts = {f"{bi_place(_bth, lang)} — {bi_place(_bdt, lang)}, {bi_place(_bst, lang)} ({int(round(sc * 100))}%)": (_bst, _bdt, _bth, sc) for sc, _bst, _bdt, _bth in fuzzy_top}
        fuzzy_pick = mo.ui.dropdown(options=f_opts, value=next(iter(f_opts.keys())), label="Top Fuzzy Matches (clear search box to browse dropdowns) · शीर्ष फ़ज़ी मिलान", full_width=True)
    return fuzzy_pick, q_raw, st_pick


@app.cell
def _(bi_place, bi_ui, cat_tree, lang, mo, st_pick):
    dt_opts = {bi_place(dt, lang): dt for dt in sorted(cat_tree.get(st_pick.value, {}).keys())}
    def_dt = next((k for k, v in dt_opts.items() if v == "dumka"), next(iter(dt_opts.keys())))
    dt_pick = mo.ui.dropdown(options=dt_opts, value=def_dt, label=f"2. {bi_ui('district', 'District', lang)}")
    return (dt_pick,)


@app.cell
def _(bi_place, bi_ui, cat_tree, dt_pick, fuzzy_pick, lang, mo, q_raw, st_pick):
    th_opts = {bi_place(th, lang): th for th in sorted(cat_tree.get(st_pick.value, {}).get(dt_pick.value, []))}
    def_th = next((k for k, v in th_opts.items() if v == "masalia"), next(iter(th_opts.keys())))
    th_pick = mo.ui.dropdown(options=th_opts, value=def_th, label=f"3. {bi_ui('block', 'Block / Tehsil', lang)}")
    mo.vstack([fuzzy_pick], gap=0.35) if (q_raw and fuzzy_pick is not None) else mo.hstack([st_pick, dt_pick, th_pick], justify="start", wrap=True, gap=1)
    return (th_pick,)


@app.cell
def _(ET, STAC_API, bi_place, col_meta, dt_pick, fuzzy_pick, fuzzy_score, keyword_input, lang, pd, q_raw, requests, st_pick, th_pick):
    st_s, dt_s, th_s = st_pick.value, dt_pick.value, th_pick.value
    search_note = None
    search_warn = None
    if q_raw:
        if fuzzy_pick is not None:
            st_s, dt_s, th_s, f_sc = fuzzy_pick.value
            search_note = f"Fuzzy matched **`{q_raw}`** → **{bi_place(th_s, lang)}**, {bi_place(dt_s, lang)}, {bi_place(st_s, lang)} (`{int(round(f_sc * 100))}%` similarity)."
        else:
            search_warn = f"No published CoRE Stack block closely matched `{q_raw}`. Clear the search box to choose any published block from State → District → Block above."

    col_id, bbox = col_meta.get((st_s, dt_s, th_s), (th_s, None))
    kw = keyword_input.value.strip().lower()

    items_df, drainage_feats, qml_xml_bytes, qml_classes = pd.DataFrame(), [], b"", []
    is_live = False
    stac_status = "Showing sample drainage map"

    try:
        payload = {"collections": [col_id], "limit": 100}
        if bbox:
            payload["bbox"] = list(bbox)
        sr = requests.post(f"{STAC_API}/search", json=payload, timeout=25)
        sr.raise_for_status()
        features = sr.json().get("features", [])
        rows, target_item = [], None
        for it in features:
            props = it.get("properties") or {}
            kws = props.get("keywords") or []
            iid = str(it.get("id", ""))
            if target_item is None and "drainage_lines_vector" in iid:
                target_item = it
            if (
                not kw
                or kw in iid.lower()
                or kw in str(props.get("title", "")).lower()
                or any(kw in str(k).lower() for k in kws)
                or (len(kw) >= 4 and max([fuzzy_score(kw, iid.replace("_", " ")), fuzzy_score(kw, str(props.get("title", "")))] + [fuzzy_score(kw, str(k)) for k in kws]) >= 0.68)
            ):
                rows.append({"Item ID": iid, "Layer Title": props.get("title", ""), "Keywords": ", ".join(str(k) for k in kws), "QML Style": "Yes" if "style" in (it.get("assets") or {}) else "No"})
        items_df = pd.DataFrame(rows)
        is_live = True

        if target_item:
            if not bbox and isinstance(target_item.get("bbox"), list) and len(target_item["bbox"]) == 4:
                bbox = [float(v) for v in target_item["bbox"]]
            assets = target_item.get("assets") or {}
            data_href = (assets.get("data") or {}).get("href", "")
            style_href = (assets.get("style") or {}).get("href", "")
            if data_href:
                sep = "&" if "?" in data_href else "?"
                bb_part = f"bbox={','.join(map(str, bbox))},EPSG:4326&" if bbox else ""
                rw = requests.get(f"{data_href}{sep}{bb_part}maxFeatures=900", timeout=30)
                rw.raise_for_status()
                drainage_feats = [f for f in rw.json().get("features", []) if isinstance(f, dict)]
            if style_href:
                try:
                    str_r = requests.get(style_href, timeout=20); str_r.raise_for_status()
                    qml_xml_bytes = str_r.content
                    renderer = ET.fromstring(qml_xml_bytes).find("renderer-v2")
                    if renderer is not None:
                        syms = {s.get("name"): s for s in renderer.findall("symbols/symbol")}
                        for cat in renderer.findall("categories/category"):
                            if not cat.get("value"): continue
                            sym = syms.get(cat.get("symbol"))
                            if sym is None: continue
                            lc = sym.find(".//Option[@name='line_color']")
                            lw = sym.find(".//Option[@name='line_width']")
                            rgba = tuple(int(v) / 255.0 for v in lc.get("value").split(",")[:4]) if lc is not None else (0.1, 0.5, 0.85, 1.0)
                            lwidth = float(lw.get("value")) * 72.0 / 25.4 if lw is not None else 1.2
                            qml_classes.append({"value": str(cat.get("value")), "label": str(cat.get("label") or f"Order {cat.get('value')}"), "colour": rgba, "width": max(0.6, lwidth)})
                except Exception:
                    pass
            stac_status = f"Live CoRE Stack STAC + WFS · {bi_place(th_s, lang)}, {bi_place(dt_s, lang)}, {bi_place(st_s, lang)} ({len(drainage_feats)} stream segments)"
        else:
            stac_status = f"Live CoRE Stack STAC · {bi_place(th_s, lang)} ({len(features)} layers found)"
    except Exception:
        pass

    if not qml_classes:
        qml_classes = [
            {"value": "1", "label": "Order 1", "colour": (0.65, 0.85, 0.96, 0.9), "width": 0.7},
            {"value": "2", "label": "Order 2", "colour": (0.35, 0.70, 0.92, 0.95), "width": 1.2},
            {"value": "3", "label": "Order 3", "colour": (0.12, 0.50, 0.84, 1.0), "width": 1.9},
            {"value": "4", "label": "Order 4", "colour": (0.04, 0.30, 0.68, 1.0), "width": 2.6},
        ]
    if not is_live and not drainage_feats:
        bbox = [87.077, 24.086, 87.300, 24.289]
        fw0, fs0, fe0, fn0 = bbox
        mx, my = (fw0 + fe0) / 2.0, (fs0 + fn0) / 2.0
        drainage_feats = [
            {"type": "Feature", "properties": {"ORDER": 4}, "geometry": {"type": "LineString", "coordinates": [[fw0 + 0.02, my], [mx, my + 0.02], [fe0 - 0.02, my - 0.01]]}},
            {"type": "Feature", "properties": {"ORDER": 3}, "geometry": {"type": "LineString", "coordinates": [[mx - 0.05, fn0 - 0.03], [mx, my + 0.02]]}},
        ]
    return bbox, col_id, drainage_feats, is_live, items_df, kw, qml_classes, qml_xml_bytes, search_note, search_warn, stac_status


@app.cell
def _(Line2D, LineCollection, bbox, col_id, drainage_feats, is_live, items_df, json, kw, mo, np, plt, qml_classes, qml_xml_bytes, search_note, search_warn, stac_status):
    plt.close("all")

    def _lines(geom):
        if not geom: return []
        coords = geom.get("coordinates") or []
        if geom.get("type") == "LineString": return [coords] if coords else []
        if geom.get("type") == "MultiLineString": return [c for c in coords if c]
        return []

    def _ord(props):
        p = props or {}
        raw = p.get("ORDER") if p.get("ORDER") is not None else p.get("order", "1")
        try: return str(int(float(raw)))
        except Exception: return str(raw).strip() or "1"

    fig_stac, ax = plt.subplots(figsize=(9.5, 6.0))
    xs, ys = [], []
    for c in qml_classes:
        segs = []
        for f in drainage_feats:
            if _ord(f.get("properties")) != c["value"]: continue
            for ln in _lines(f.get("geometry")):
                if len(ln) >= 2:
                    arr = np.asarray(ln, dtype=float)[:, :2]
                    segs.append(arr); xs.extend(arr[:, 0]); ys.extend(arr[:, 1])
        if segs:
            ax.add_collection(LineCollection(segs, colors=[c["colour"]], linewidths=c["width"]))
    if bbox and len(bbox) == 4:
        w0, s0, e0, n0 = bbox
        ax.plot([w0, e0, e0, w0, w0], [s0, s0, n0, n0, s0], color="#16a34a", linewidth=1.6, linestyle="--")
        ax.set_xlim(min(min(xs) if xs else w0, w0) - 0.01, max(max(xs) if xs else e0, e0) + 0.01)
        ax.set_ylim(min(min(ys) if ys else s0, s0) - 0.01, max(max(ys) if ys else n0, n0) + 0.01)
    elif xs and ys:
        ax.set_xlim(min(xs) - 0.01, max(xs) + 0.01); ax.set_ylim(min(ys) - 0.01, max(ys) + 0.01)
    ax.set_aspect("equal")
    handles = [Line2D([], [], color=c["colour"], linewidth=c["width"], label=c["label"]) for c in qml_classes]
    if bbox: handles.append(Line2D([], [], color="#16a34a", linewidth=1.6, linestyle="--", label="Search Bounding Box"))
    ax.legend(handles=handles, title="QML Stream Order", loc="upper right", fontsize=8)
    ax.set_title(f"Drainage Network ({col_id}) — Styled From Published QGIS .qml")
    ax.set_xlabel("Longitude"); ax.set_ylabel("Latitude"); fig_stac.tight_layout()

    dl_buttons = []
    if drainage_feats:
        dl_buttons.append(mo.download(data=json.dumps({"type": "FeatureCollection", "features": drainage_feats}).encode("utf-8"), filename=f"{col_id}_drainage_lines.geojson", mimetype="application/geo+json", label="Download Drainage GeoJSON"))
    if qml_xml_bytes:
        dl_buttons.append(mo.download(data=qml_xml_bytes, filename="Drainage-Layer-Style.qml", mimetype="application/xml", label="Download QGIS .qml Style"))

    items_block = mo.ui.table(items_df, selection=None) if not items_df.empty else mo.callout(mo.md(f"No STAC layers matched keyword `{kw}` in collection `{col_id}`. Clear the keyword box to list all layers."), kind="info")
    blocks = []
    if search_note: blocks.append(mo.callout(mo.md(search_note), kind="success"))
    if search_warn: blocks.append(mo.callout(mo.md(search_warn), kind="warn"))
    blocks.extend([
        mo.callout(mo.md(f"**Source:** {stac_status}\n\n**Collection:** `{col_id}` · **Matching STAC Items:** `{len(items_df)}`"), kind="success" if is_live and drainage_feats else "warn"),
        fig_stac,
    ])
    if dl_buttons: blocks.append(mo.hstack(dl_buttons, gap=1, wrap=True))
    blocks.extend([mo.md("### Matching Layers in Block · प्रखंड की मानचित्र परतें"), items_block])
    mo.vstack(blocks, gap=0.85)


if __name__ == "__main__":
    app.run()
