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
    app_title="Explore Block Data & Map Layers — CoRE Stack India",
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
        "title": {"hi": "प्रखंड डेटा और मानचित्र परतें खोजें", "gu": "બ્લોક ડેટા અને નકશાના સ્તરો જુઓ", "bn": "ব্লক ডেটা ও মানচিত্র স্তর দেখুন", "mr": "तालुका डेटा आणि नकाशा स्तर पहा", "ta": "வட்டாரத் தரவு மற்றும் வரைபட அடுக்குகள்", "te": "బ్లాక్ డేటా మరియు మ్యాప్ పొరలను చూడండి"},
        "subtitle": {"hi": "24 भारतीय राज्यों के 600+ प्रकाशित प्रखंडों की मानचित्र परतें, कॉलम विवरण और भू-आकृति तालिका डाउनलोड करें।", "gu": "24 રાજ્યોના 600+ બ્લોકના ડેટા અને કોષ્ટકો જુઓ.", "bn": "২৪ রাজ্যের ৬০০+ ব্লকের মানচিত্র স্তর ও ডেটা দেখুন।", "mr": "24 राज्यांतील 600+ तालुक्यांचा डेटा आणि तक्ते पहा.", "ta": "24 மாநிலங்களின் 600+ வட்டாரங்களின் தரவுகளை ஆராயுங்கள்.", "te": "24 రాష్ట్రాల 600+ బ్లాకుల డేటాను చూడండి."},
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
    FALLBACK_BLOCKS = [("bihar","nalanda","hilsa"),("bihar","banka","banka"),("bihar","jamui","jamui"),("jharkhand","dumka","masalia")]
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
    block_search = mo.ui.text(value="", placeholder="Fuzzy search any block or district (typos & Indian scripts OK: e.g. hilsa, हिलसा, lukcnow, बांका)...", label="Fuzzy Block / District Search · फ़ज़ी खोज", full_width=True)
    api_endpoint_select = mo.ui.dropdown(
        options=["/v2/get_tehsil_data/", "/v2/get_mws_data/", "/v2/get_mws_geometries/", "/v2/get_waterbodies_data_by_admin/", "/v2/get_village_geometries/", "/v2/get_active_locations/"],
        value="/v2/get_tehsil_data/",
        label="CoRE Stack API Endpoint",
    )
    return api_endpoint_select, block_search, lang_picker


@app.cell
def _(bi_ui, block_search, blocks_cat, cat_tree, lang_picker, mo, sys):
    lang = lang_picker.value
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    code_link = (
        ' <a href="./corestack_01_introduction.html" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (is_wasm and is_edit)
        else (' <a href="./corestack_01_introduction_code.html" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>' if is_wasm else "")
    )
    mo.vstack([
        mo.md(f"# {bi_ui('title', 'Explore Block Data & Map Layers', lang)}\n{bi_ui('subtitle', f'Browse {len(blocks_cat)} published blocks across {len(cat_tree)} Indian states, inspect open map layers and column definitions, and download terrain CSV tables.', lang)} {code_link}"),
        mo.hstack([lang_picker, block_search], widths=[0.9, 2.2], align="end", wrap=True, gap=1),
    ], gap=0.5)
    return (lang,)


@app.cell
def _(bi_place, bi_ui, block_search, blocks_cat, cat_tree, fuzzy_score, lang, mo):
    q_raw = block_search.value.strip()
    fuzzy_ranked = []
    if q_raw:
        for _bst, _bdt, _bth in blocks_cat:
            sc = max(fuzzy_score(q_raw, _bth), fuzzy_score(q_raw, _bdt) * 0.96, fuzzy_score(q_raw, f"{_bth} {_bdt}"), fuzzy_score(q_raw, _bst) * 0.85)
            if sc >= 0.42:
                fuzzy_ranked.append((sc, _bst, _bdt, _bth))
        fuzzy_ranked.sort(key=lambda x: (-x[0], x[3]))
    fuzzy_top = fuzzy_ranked[:12]
    st_opts = {bi_place(st, lang): st for st in sorted(cat_tree.keys())}
    def_st = next((k for k, v in st_opts.items() if v == "bihar"), next(iter(st_opts.keys())))
    st_pick = mo.ui.dropdown(options=st_opts, value=def_st, label=f"1. {bi_ui('state', 'State', lang)}")
    fuzzy_pick = None
    if fuzzy_top:
        f_opts = {f"{bi_place(_bth, lang)} — {bi_place(_bdt, lang)}, {bi_place(_bst, lang)} ({int(round(sc * 100))}%)": (_bst, _bdt, _bth, sc) for sc, _bst, _bdt, _bth in fuzzy_top}
        fuzzy_pick = mo.ui.dropdown(options=f_opts, value=next(iter(f_opts.keys())), label="Top Fuzzy Matches (clear search box to browse dropdowns) · शीर्ष फ़ज़ी मिलान", full_width=True)
    return fuzzy_pick, q_raw, st_pick


@app.cell
def _(bi_place, bi_ui, cat_tree, lang, mo, st_pick):
    dt_opts = {bi_place(dt, lang): dt for dt in sorted(cat_tree.get(st_pick.value, {}).keys())}
    def_dt = next((k for k, v in dt_opts.items() if v == "nalanda"), next(iter(dt_opts.keys())))
    dt_pick = mo.ui.dropdown(options=dt_opts, value=def_dt, label=f"2. {bi_ui('district', 'District', lang)}")
    return (dt_pick,)


@app.cell
def _(api_endpoint_select, bi_place, bi_ui, cat_tree, dt_pick, fuzzy_pick, lang, mo, q_raw, st_pick):
    th_opts = {bi_place(th, lang): th for th in sorted(cat_tree.get(st_pick.value, {}).get(dt_pick.value, []))}
    def_th = next((k for k, v in th_opts.items() if v == "hilsa"), next(iter(th_opts.keys())))
    th_pick = mo.ui.dropdown(options=th_opts, value=def_th, label=f"3. {bi_ui('block', 'Block / Tehsil', lang)}")
    mo.hstack([fuzzy_pick, api_endpoint_select], widths=[2.2, 1.0], align="end", wrap=True, gap=1) if (q_raw and fuzzy_pick is not None) else mo.hstack([st_pick, dt_pick, th_pick, api_endpoint_select], justify="start", wrap=True, gap=1)
    return (th_pick,)


@app.cell
def _(api_endpoint_select, mo, pd):
    OPENAPI_CATALOG = {
        "/v2/get_tehsil_data/": ("Return all precomputed micro-watershed and village tables for a block (terrain, hydrology, cropping, land cover, Antyodaya, facilities, livestock).", "state, district, tehsil"),
        "/v2/get_mws_data/": ("Return fortnightly rainfall, evaporation, and runoff time series for one micro-watershed.", "state, district, tehsil, mws_id"),
        "/v2/get_mws_geometries/": ("Return GeoJSON polygon boundaries for every micro-watershed in a block.", "state, district, tehsil"),
        "/v2/get_waterbodies_data_by_admin/": ("Return annual and seasonal (Kharif/Rabi/Zaid) surface waterbody footprints across a block.", "state, district, tehsil"),
        "/v2/get_village_geometries/": ("Return Census/LGD village polygon geometries for a block.", "state, district, tehsil"),
        "/v2/get_active_locations/": ("Return the full list of states, districts, and blocks active on CoRE Stack.", "(API key for REST API; public catalog needs no key)"),
    }
    ops_df = pd.DataFrame([{"Endpoint": ep, "Required Parameters": req, "Description": desc} for ep, (desc, req) in OPENAPI_CATALOG.items()])
    sel_desc, sel_req = OPENAPI_CATALOG[api_endpoint_select.value]
    mo.vstack([
        mo.md("## 1. CoRE Stack Data API Operations"),
        mo.callout(mo.md(f"**Selected:** `{api_endpoint_select.value}` — {sel_desc}\n\n**Required parameters:** `{sel_req}`"), kind="info"),
        mo.ui.table(ops_df, selection=None),
    ])


@app.cell
def _(bi_place, dt_pick, fuzzy_pick, lang, pd, q_raw, requests, st_pick, th_pick, urljoin):
    STAC_ROOT = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    state_s, district_s, tehsil_s = st_pick.value, dt_pick.value, th_pick.value
    search_note = None
    search_warn = None
    if q_raw:
        if fuzzy_pick is not None:
            state_s, district_s, tehsil_s, f_sc = fuzzy_pick.value
            search_note = f"Fuzzy matched **`{q_raw}`** → **{bi_place(tehsil_s, lang)}**, {bi_place(district_s, lang)}, {bi_place(state_s, lang)} (`{int(round(f_sc * 100))}%` similarity)."
        else:
            search_warn = f"No published CoRE Stack block closely matched `{q_raw}`. Clear the search box to choose any published block from State → District → Block above."

    collection_url = urljoin(STAC_ROOT, f"{state_s}/{district_s}/{tehsil_s}/collection.json")
    FALLBACK_TERRAIN = pd.DataFrame([
        {"uid": "12_5401", "area_in_ha": 482.5, "plain_area": 445.1, "slopy_area": 21.4, "hill_slopes_area": 0.0, "valley_area": 16.0, "ridge_area": 0.0},
        {"uid": "12_5402", "area_in_ha": 612.8, "plain_area": 578.2, "slopy_area": 19.6, "hill_slopes_area": 0.0, "valley_area": 15.0, "ridge_area": 0.0},
        {"uid": "12_5403", "area_in_ha": 395.2, "plain_area": 369.9, "slopy_area": 14.3, "hill_slopes_area": 0.0, "valley_area": 11.0, "ridge_area": 0.0},
    ])
    stac_items, terrain_df, assets_df = [], FALLBACK_TERRAIN.copy(), pd.DataFrame()
    field_notes_df = pd.DataFrame([
        {"name": "uid", "description": "Unique CoRE Stack micro-watershed ID"},
        {"name": "area_in_ha", "description": "Micro-watershed area (hectares)"},
        {"name": "plain_area", "description": "Plain terrain area (ha)"},
        {"name": "slopy_area", "description": "Moderate slope area (ha)"},
    ])
    is_live = False
    live_mode = "Showing sample terrain dataset"

    try:
        col_resp = requests.get(collection_url, timeout=20); col_resp.raise_for_status()
        item_links = [lk for lk in col_resp.json().get("links", []) if lk.get("rel") == "item" and lk.get("href")]
        stac_items = [{"item_id": lk["href"].split("/")[-1].replace(".json", ""), "href": urljoin(collection_url, lk["href"])} for lk in item_links]
        terrain_link = next((x["href"] for x in stac_items if x["item_id"].endswith("_terrain_vector")), None)
        if terrain_link:
            it_r = requests.get(terrain_link, timeout=20); it_r.raise_for_status()
            item_json = it_r.json()
            if item_json.get("properties", {}).get("table:columns"):
                field_notes_df = pd.DataFrame(item_json["properties"]["table:columns"])
            assets_df = pd.DataFrame([{"Asset": k, "Title": v.get("title", ""), "Type": v.get("type", ""), "URL": v.get("href", "")} for k, v in (item_json.get("assets") or {}).items()])
            data_href = (item_json.get("assets") or {}).get("data", {}).get("href", "")
            if data_href:
                sep = "&" if "?" in data_href else "?"
                wfs_url = data_href if "maxFeatures=" in data_href else f"{data_href}{sep}maxFeatures=250"
                wr = requests.get(wfs_url, timeout=25); wr.raise_for_status()
                rows_live = [(f.get("properties") or {}) for f in wr.json().get("features", []) if isinstance(f, dict)]
                rows_live = [r for r in rows_live if r]
                if rows_live:
                    terrain_df = pd.DataFrame(rows_live)
                    is_live = True
                    live_mode = f"Live CoRE Stack data · {bi_place(tehsil_s, lang)}, {bi_place(district_s, lang)}, {bi_place(state_s, lang)} ({len(terrain_df)} micro-watersheds)"
    except Exception:
        pass
    return assets_df, collection_url, field_notes_df, is_live, live_mode, search_note, search_warn, stac_items, terrain_df


@app.cell
def _(mo, terrain_df):
    default_cols = [c for c in ["uid", "area_in_ha", "plain_area", "slopy_area", "hill_slopes_area", "valley_area", "ridge_area"] if c in terrain_df.columns]
    col_picker = mo.ui.multiselect(options=list(terrain_df.columns), value=default_cols or list(terrain_df.columns[:6]), label="Select Terrain Columns to Inspect & Export")
    return (col_picker,)


@app.cell
def _(assets_df, col_picker, collection_url, field_notes_df, is_live, live_mode, mo, pd, search_note, search_warn, stac_items, terrain_df):
    selected_cols = [c for c in col_picker.value if c in terrain_df.columns]
    blocks = [mo.md("## 2. Live Block Catalog & Terrain Dataset · प्रखंड भू-आकृति तालिका")]
    if search_note:
        blocks.append(mo.callout(mo.md(search_note), kind="success"))
    if search_warn:
        blocks.append(mo.callout(mo.md(search_warn), kind="warn"))
    blocks.append(mo.callout(mo.md(f"**Data Source:** {live_mode}\n\n**Published Layers in Block:** `{len(stac_items)}` · **Catalog:** `{collection_url}`"), kind="success" if is_live else "warn"))
    if selected_cols:
        view_df = terrain_df[selected_cols]
        blocks.append(mo.hstack([col_picker, mo.download(data=view_df.to_csv(index=False).encode("utf-8"), filename="corestack_terrain_selection.csv", mimetype="text/csv", label="Download Selected Terrain CSV")], justify="space-between", align="end", wrap=True))
        blocks.append(mo.ui.table(view_df.head(50), selection=None))
    else:
        blocks.append(col_picker)
        blocks.append(mo.callout(mo.md("Select at least one column above to preview and download the terrain table."), kind="info"))
    blocks.extend([
        mo.md("### Column Descriptions"),
        mo.ui.table(field_notes_df, selection=None),
        mo.md("### Published Downloads & QGIS Style Files"),
        mo.ui.table(assets_df, selection=None) if not assets_df.empty else mo.md("No asset table returned."),
        mo.md("### All Published Layers in This Block"),
        mo.ui.table(pd.DataFrame(stac_items), selection=None) if stac_items else mo.md("No layers listed."),
    ])
    mo.vstack(blocks, gap=0.8)


if __name__ == "__main__":
    app.run()
