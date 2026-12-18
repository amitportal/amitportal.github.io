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
    app_title="Know Your Micro-Watershed — Water Balance & Land Cover",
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
        "title": {"hi": "अपना लघु जलग्रहण (माइक्रो-वाटरशेड) जानें", "gu": "તમારું માઇક્રો-વોટરશેડ જાણો", "bn": "আপনার মাইক্রো-ওয়াটারশেড জানুন", "mr": "तुमचे पाणलोट क्षेत्र जाणून घ्या", "ta": "உங்கள் நுண்-நீர்ப்பிடிப்புப் பகுதியை அறியுங்கள்", "te": "మీ మైక్రో-వాటర్‌షెడ్‌ను తెలుసుకోండి"},
        "subtitle": {"hi": "24 राज्यों के 600+ प्रखंडों में पाक्षिक वर्षा, वाष्पीकरण, अपवाह, भूजल स्थिति, फसल सघनता और ऊपरी/निचले जलग्रहण संपर्क देखें।", "gu": "600+ બ્લોકમાં વરસાદ, બાષ્પીભવન, ભૂગર્ભજળ અને પાકની વિગતો જુઓ.", "bn": "৬০০+ ব্লকে বৃষ্টিপাত, ভূগর্ভস্থ জল ও ফসলের তীব্রতা দেখুন।", "mr": "600+ तालुक्यांमधील पाऊस, भूजल स्थिती आणि पीक पद्धती पहा.", "ta": "600+ வட்டாரங்களில் மழைப்பொழிவு, நிலத்தடி நீர் மற்றும் பயிர் விவரங்களைப் பாருங்கள்.", "te": "600+ బ్లాకులలో వర్షపాతం, భూగర్భజలం మరియు పంట వివరాలను చూడండి."},
        "state": {"hi": "राज्य", "gu": "રાજ્ય", "bn": "রাজ্য", "mr": "राज्य", "ta": "மாநிலம்", "te": "రాష్ట్రం"},
        "district": {"hi": "ज़िला", "gu": "જિલ્લો", "bn": "জেলা", "mr": "जिल्हा", "ta": "மாவட்டம்", "te": "జిల్లా"},
        "block": {"hi": "प्रखंड / तहसील", "gu": "તાલુકો / બ્લોક", "bn": "ব্লক / তহসিল", "mr": "तालुका", "ta": "வட்டாரம்", "te": "మండలం"},
        "safe": {"hi": "सुरक्षित", "gu": "સુરક્ષિત", "bn": "নিরাপদ", "mr": "सुरक्षित", "ta": "பாதுகாப்பான", "te": "సురక్షితం"},
        "semi-critical": {"hi": "अर्ध-संकटग्रस्त", "gu": "અર્ધ-ગંભીર", "bn": "আংশিক সংকটাপন্ন", "mr": "अर्ध-अतिशोषित", "ta": "ஓரளவு நெருக்கடி", "te": "పాక్షిక క్లిష్టం"},
        "critical": {"hi": "संकटग्रस्त", "gu": "ગંભીર", "bn": "সংকটাপন্ন", "mr": "गंभीर", "ta": "நெருக்கடி", "te": "క్లిష్టం"},
        "over-exploited": {"hi": "अति-दोहित", "gu": "અતિ-શોષિત", "bn": "অতি-শোষিত", "mr": "अतिशोषित", "ta": "அதிக சுரண்டல்", "te": "అధిక వినియోగం"},
    }
    STATES_NATIVE = {
        "andhra pradesh":{"hi":"आंध्र प्रदेश","te":"ఆంధ్రప్రదేశ్"},"assam":{"hi":"असम","bn":"আসাম"},
        "bihar":{"hi":"बिहार","bn":"বিহার"},"chhattisgarh":{"hi":"छत्तीसगढ़"},"delhi":{"hi":"दिल्ली"},
        "goa":{"hi":"गोवा"},"gujarat":{"hi":"गुजरात","gu":"ગુજરાત"},"haryana":{"hi":"हरियाणा"},
        "himachal pradesh":{"hi":"हिमाचल प्रदेश"},"jharkhand":{"hi":"झारखंड"},"karnataka":{"hi":"कर्नाटक"},
        "kerala":{"hi":"केरल"},"madhya pradesh":{"hi":"मध्य प्रदेश"},"maharashtra":{"hi":"महाराष्ट्र","mr":"महाराष्ट्र"},
        "odisha":{"hi":"ओडिशा"},"punjab":{"hi":"पंजाब"},"rajasthan":{"hi":"राजस्थान"},
        "tamil nadu":{"hi":"तमिलनाडु","ta":"தமிழ்நாடு"},"telangana":{"hi":"तेलंगाना","te":"తెలంగాణ"},
        "uttar pradesh":{"hi":"उत्तर प्रदेश"},"west bengal":{"hi":"पश्चिम बंगाल","bn":"পশ্চিমবঙ্গ"},
    }
    _SCRIPT_BASES = [(0x0900,0x097F,0x0900),(0x0980,0x09FF,0x0980),(0x0A00,0x0A7F,0x0A00),(0x0A80,0x0AFF,0x0A80),(0x0B00,0x0B7F,0x0B00),(0x0B80,0x0BFF,0x0B80),(0x0C00,0x0C7F,0x0C00),(0x0C80,0x0CFF,0x0C80),(0x0D00,0x0D7F,0x0D00)]
    _DEV_INDEP = {0x05:"a",0x06:"aa",0x07:"i",0x08:"ee",0x09:"u",0x0A:"oo",0x0B:"ri",0x0E:"e",0x0F:"e",0x10:"ai",0x12:"o",0x13:"o",0x14:"au"}
    _DEV_CONS = {0x15:"k",0x16:"kh",0x17:"g",0x18:"gh",0x19:"ng",0x1A:"ch",0x1B:"chh",0x1C:"j",0x1D:"jh",0x1E:"ny",0x1F:"t",0x20:"th",0x21:"d",0x22:"dh",0x23:"n",0x24:"t",0x25:"th",0x26:"d",0x27:"dh",0x28:"n",0x29:"n",0x2A:"p",0x2B:"ph",0x2C:"b",0x2D:"bh",0x2E:"m",0x2F:"y",0x30:"r",0x31:"r",0x32:"l",0x33:"l",0x34:"l",0x35:"v",0x36:"sh",0x37:"sh",0x38:"s",0x39:"h"}
    _DEV_MATRA = {0x3E:"a",0x3F:"i",0x40:"i",0x41:"u",0x42:"u",0x43:"ri",0x46:"e",0x47:"e",0x48:"ai",0x4A:"o",0x4B:"o",0x4C:"au"}
    _LAT_CONS = [("chh","छ"),("kh","ख"),("gh","घ"),("ch","च"),("jh","झ"),("th","थ"),("dh","ध"),("ph","फ"),("bh","भ"),("sh","श"),("k","क"),("g","ग"),("c","क"),("j","ज"),("z","ज़"),("t","त"),("d","द"),("n","न"),("p","प"),("f","फ़"),("b","ब"),("m","म"),("y","य"),("r","र"),("l","ल"),("v","व"),("w","व"),("s","स"),("h","ह")]
    _LAT_VOW_INIT = [("aa","आ"),("ai","ऐ"),("au","औ"),("ee","ई"),("oo","ऊ"),("a","अ"),("i","इ"),("u","उ"),("e","ए"),("o","ओ")]
    _LAT_VOW_MATRA = [("aa","ा"),("ai","ै"),("au","ौ"),("ee","ी"),("oo","ू"),("a",""),("i","ि"),("u","ु"),("e","े"),("o","ो")]

    def indic_to_latin(text: str) -> str:
        out, n, i = [], len(text), 0
        while i < n:
            cp = ord(text[i])
            base = next((b for lo, hi, b in _SCRIPT_BASES if lo <= cp <= hi), None)
            if base is None:
                out.append(text[i]); i += 1; continue
            off = cp - base
            if off in _DEV_INDEP:
                out.append(_DEV_INDEP[off]); i += 1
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
            else:
                out.append(ch)
        return "".join(out)

    def latin_to_indic(text: str, lang: str) -> str:
        if lang == "en" or not text: return ""
        tl = text.strip().lower().replace("_", " ")
        if tl in STATES_NATIVE:
            if lang in STATES_NATIVE[tl]: return STATES_NATIVE[tl][lang]
            return _dev_to_script(STATES_NATIVE[tl]["hi"], lang)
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
                for k, c in _LAT_CONS:
                    if w.startswith(k, i):
                        i += len(k)
                        if k == "n" and i < n and w[i] in "kgcjtdpb": res.append("ं"); hc = True; break
                        vh = None
                        for vk, vm in _LAT_VOW_MATRA:
                            if w.startswith(vk, i):
                                if i + len(vk) == n and vk in ("a","i","u"): vm = {"a":"ा","i":"ी","u":"ू"}[vk]
                                vh = vm; i += len(vk); break
                        res.append(c + vh if vh is not None else (c + "्" if i < n and w[i].isalpha() and w[i] not in "aeiou" else c))
                        hc = True; break
                if hc: continue
                res.append(w[i]); i += 1
            words_dev.append("".join(res))
        return _dev_to_script(" ".join(words_dev), lang)

    def bi_place(name: str, lang: str) -> str:
        c = name.replace("_", " ").strip().title()
        if lang == "en": return c
        tr = latin_to_indic(c, lang)
        return f"{c} · {tr}" if tr and tr.lower() != c.lower() else c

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
    FALLBACK_BLOCKS = [("bihar","banka","banka"),("bihar","jamui","jamui"),("bihar","nalanda","hilsa"),("jharkhand","dumka","masalia"),("uttar_pradesh","bhadohi","aurai"),("gujarat","dangs","aahva")]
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
    block_search = mo.ui.text(value="", placeholder="Fuzzy search any block or district (typos & Indian scripts OK: e.g. banaka, बांका, lukcnow, लखनऊ)...", label="Fuzzy Block / District Search · फ़ज़ी खोज", full_width=True)
    year_slider = mo.ui.slider(start=2017, stop=2024, step=1, value=2023, label="Land-cover year · वर्ष", show_value=True)
    return block_search, lang_picker, year_slider


@app.cell
def _(bi_ui, block_search, blocks_cat, cat_tree, lang_picker, mo, sys, year_slider):
    lang = lang_picker.value
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    code_link = (
        ' <a href="./corestack_02_know_your_micro_watershed.html" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (is_wasm and is_edit)
        else (' <a href="./corestack_02_know_your_micro_watershed_code.html" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>' if is_wasm else "")
    )
    mo.vstack([
        mo.md(f"# {bi_ui('title', 'Know Your Micro-Watershed', lang)}\n{bi_ui('subtitle', f'Fortnightly rainfall, evaporation, runoff, groundwater stage, cropping intensity, and catchment links across {len(blocks_cat)} blocks in {len(cat_tree)} states.', lang)} {code_link}"),
        mo.hstack([lang_picker, block_search, year_slider], widths=[0.9, 1.8, 0.9], align="end", wrap=True, gap=1),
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
    def_dt = next((k for k, v in dt_opts.items() if v == "banka"), next(iter(dt_opts.keys())))
    dt_pick = mo.ui.dropdown(options=dt_opts, value=def_dt, label=f"2. {bi_ui('district', 'District', lang)}")
    return (dt_pick,)


@app.cell
def _(bi_place, bi_ui, cat_tree, dt_pick, fuzzy_pick, lang, mo, q_raw, st_pick):
    th_opts = {bi_place(th, lang): th for th in sorted(cat_tree.get(st_pick.value, {}).get(dt_pick.value, []))}
    def_th = next((k for k, v in th_opts.items() if v == "banka"), next(iter(th_opts.keys())))
    th_pick = mo.ui.dropdown(options=th_opts, value=def_th, label=f"3. {bi_ui('block', 'Block / Tehsil', lang)}")
    mo.vstack([fuzzy_pick], gap=0.35) if (q_raw and fuzzy_pick is not None) else mo.hstack([st_pick, dt_pick, th_pick], justify="start", wrap=True, gap=1)
    return (th_pick,)


@app.cell
def _(bi_place, dt_pick, fuzzy_pick, lang, np, pd, q_raw, requests, st_pick, th_pick, urljoin):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    st_s, dt_s, th_s = st_pick.value, dt_pick.value, th_pick.value
    search_note = None
    search_warn = None
    if q_raw:
        if fuzzy_pick is not None:
            st_s, dt_s, th_s, f_sc = fuzzy_pick.value
            search_note = f"Fuzzy matched **`{q_raw}`** → **{bi_place(th_s, lang)}**, {bi_place(dt_s, lang)}, {bi_place(st_s, lang)} (`{int(round(f_sc * 100))}%` similarity)."
        else:
            search_warn = f"No published CoRE Stack block closely matched `{q_raw}`. Clear the search box to choose any published block from State → District → Block above."

    prefix = f"{st_s}_{dt_s}_{th_s}"
    col_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/")

    def _fetch_wfs(suffix: str, max_features: int = 500):
        item_name = f"{prefix}_{suffix}"
        r_m = requests.get(urljoin(col_url, f"{item_name}/{item_name}.json"), timeout=20)
        r_m.raise_for_status()
        href = (r_m.json().get("assets") or {}).get("data", {}).get("href", "")
        if not href: return {"features": []}
        sep = "&" if "?" in href else "?"
        wfs_url = href if "maxFeatures=" in href else f"{href}{sep}maxFeatures={max_features}"
        r_w = requests.get(wfs_url, timeout=30)
        r_w.raise_for_status()
        return r_w.json()

    wb_feats, terrain_rows, crop_rows, lulc_rows, soge_rows, conn_rows = [], [], [], [], [], []
    is_live = False
    mode_msg = "Showing sample watershed dataset"
    try:
        wb_gj = _fetch_wfs("water_balance_fortnightly_vector", 500)
        wb_feats = [f for f in wb_gj.get("features", []) if isinstance(f, dict) and isinstance(f.get("properties"), dict)]
        if wb_feats:
            for suf, bucket in [
                ("terrain_vector", terrain_rows),
                ("cropping_intensity_vector", crop_rows),
                ("land_use_land_cover_vector", lulc_rows),
                ("stage_of_groundwater_extraction_vector", soge_rows),
                ("mws_connectivity_vector", conn_rows),
            ]:
                try:
                    gj_a = _fetch_wfs(suf, 500)
                    bucket.extend((f.get("properties") or {}) for f in gj_a.get("features", []) if isinstance(f, dict) and isinstance(f.get("properties"), dict))
                except Exception:
                    pass
            is_live = True
            mode_msg = f"Live CoRE Stack data · {bi_place(th_s, lang)}, {bi_place(dt_s, lang)}, {bi_place(st_s, lang)} ({len(wb_feats)} micro-watersheds)"
    except Exception:
        pass

    if not wb_feats:
        dates = pd.date_range("2017-07-01", "2024-06-15", freq="14D").strftime("%Y-%m-%d").tolist()
        rng = np.random.default_rng(42)
        for idx, uid in enumerate(["12_4801", "12_4802", "12_4803", "12_4804"]):
            fb_props = {"uid": uid, "area_in_ha": 460.0 + idx * 55.0}
            for di, ds in enumerate(dates):
                monsoon = 110.0 * max(0.0, np.sin(2.0 * np.pi * ((di % 26) - 2) / 26.0))
                fb_props[ds] = round(float(monsoon - 42.0 + rng.normal(0, 12.0)), 2)
            x0, y0 = 86.88 + idx * 0.025, 24.85 + (idx % 2) * 0.022
            wb_feats.append({"type": "Feature", "properties": fb_props, "geometry": {"type": "Polygon", "coordinates": [[[x0, y0], [x0 + 0.022, y0], [x0 + 0.022, y0 + 0.02], [x0, y0 + 0.02], [x0, y0]]]}})
            terrain_rows.append({"uid": uid, "plain_area": 240.0 + idx * 20, "slopy_area": 120.0, "hill_slopes_area": 45.0, "valley_area": 35.0, "ridge_area": 20.0})
            c_rec, l_rec = {"uid": uid}, {"uid": uid}
            for yr in range(2017, 2025):
                c_rec[f"single_kharif_cropped_area_{yr}"] = 130.0 + (yr - 2017) * 4
                c_rec[f"doubly_cropped_area_{yr}"] = 95.0 + (yr - 2017) * 5
                c_rec[f"triply_cropped_area_{yr}"] = 18.0 + (yr % 3) * 3
                l_rec[f"cropland_area_{yr}"] = 245.0 + (yr - 2017) * 3
                l_rec[f"tree_forest_area_{yr}"] = 88.0 - (yr - 2017) * 0.5
                l_rec[f"barrenlands_area_{yr}"] = 42.0
                l_rec[f"built-up_area_{yr}"] = 26.0 + (yr - 2017) * 1.1
                l_rec[f"k_water_area_{yr}"] = 19.0
            crop_rows.append(c_rec); lulc_rows.append(l_rec)
            soge_rows.append({"uid": uid, "class": "Safe" if idx < 3 else "Semi-Critical"})
        conn_rows = [{"uid": "12_4801", "upstream": "", "downstream": "12_4802"}, {"uid": "12_4802", "upstream": "12_4801", "downstream": "12_4803"}, {"uid": "12_4803", "upstream": "12_4802", "downstream": "12_4804"}, {"uid": "12_4804", "upstream": "12_4803", "downstream": ""}]

    wb_by_uid = {}
    for _i, _f in enumerate(wb_feats):
        _p = _f.get("properties") or {}
        wb_by_uid[str(_p.get("uid") or _p.get("UID") or _i)] = _f
    return conn_rows, crop_rows, is_live, lulc_rows, mode_msg, search_note, search_warn, soge_rows, terrain_rows, wb_by_uid, wb_feats


@app.cell
def _(conn_rows, mo, pd, wb_by_uid):
    uid_list = sorted(wb_by_uid.keys())
    default_uid = uid_list[min(1, len(uid_list) - 1)]
    cdf_tmp = pd.DataFrame(conn_rows)
    if not cdf_tmp.empty:
        ucol = next((c for c in cdf_tmp.columns if c.lower() == "uid"), None)
        if ucol:
            for _, crow in cdf_tmp.iterrows():
                _u_c = str(crow.get(ucol, ""))
                if _u_c in wb_by_uid:
                    up_s = str(crow.get("upstream", "") or "").replace("[", "").replace("]", "").replace("'", "").strip()
                    dn_s = str(crow.get("downstream", "") or "").replace("[", "").replace("]", "").replace("'", "").strip()
                    if up_s and dn_s:
                        default_uid = _u_c; break
    mws_picker = mo.ui.dropdown(options=uid_list, value=default_uid, label="4. Choose Micro-Watershed (UID) · जलग्रहण क्षेत्र चुनें")
    mws_picker
    return (mws_picker,)


@app.cell
def _(
    Patch,
    PolyCollection,
    bi_ui,
    conn_rows,
    crop_rows,
    is_live,
    json,
    lang,
    lulc_rows,
    mo,
    mode_msg,
    mws_picker,
    np,
    pd,
    plt,
    search_note,
    search_warn,
    soge_rows,
    terrain_rows,
    wb_by_uid,
    wb_feats,
    year_slider,
):
    plt.close("all")
    terrain_df, crop_df, lulc_df, soge_df, conn_df = map(pd.DataFrame, (terrain_rows, crop_rows, lulc_rows, soge_rows, conn_rows))

    def _num(val, default: float = 0.0) -> float:
        v = pd.to_numeric(val, errors="coerce")
        return default if (pd.isna(v) or not np.isfinite(float(v))) else float(v)

    def _lookup(df, uid_s: str):
        if df.empty: return pd.Series(dtype=object)
        ucol = next((c for c in df.columns if c.lower() == "uid"), None)
        if not ucol: return pd.Series(dtype=object)
        m = df[df[ucol].astype(str) == uid_s]
        return m.iloc[0] if not m.empty else pd.Series(dtype=object)

    sel_uid = str(mws_picker.value)
    feat = wb_by_uid.get(sel_uid) or next(iter(wb_by_uid.values()))
    props = feat.get("properties") or {}

    date_keys = sorted(k for k in props.keys() if len(k) == 10 and k[4] == "-" and k[7] == "-")
    dg_map, precip_map = {}, {}
    for dk in date_keys:
        raw_v = props.get(dk)
        if raw_v is None: continue
        if isinstance(raw_v, str) and raw_v.strip().startswith("{"):
            try:
                obj = json.loads(raw_v)
                dv = _num(obj.get("DeltaG"), np.nan)
                if np.isfinite(dv): dg_map[dk] = dv
                pv = _num(obj.get("Precipitation"), np.nan)
                if np.isfinite(pv): precip_map[dk] = pv
            except Exception:
                pass
        else:
            dv = _num(raw_v, np.nan)
            if np.isfinite(dv): dg_map[dk] = dv

    wb_series = pd.Series(dg_map, dtype=float)
    if not wb_series.empty:
        wb_series.index = pd.to_datetime(wb_series.index)
        wb_series = wb_series.sort_index()

    fig_wb, ax_wb = plt.subplots(figsize=(10, 3.6))
    if not wb_series.empty:
        ax_wb.axhline(0, color="#64748b", linewidth=0.9, linestyle="--")
        ax_wb.fill_between(wb_series.index, wb_series.values, 0, where=wb_series.values >= 0, color="#3b82f6", alpha=0.28, label="Surplus (dG >= 0)")
        ax_wb.fill_between(wb_series.index, wb_series.values, 0, where=wb_series.values < 0, color="#ef4444", alpha=0.25, label="Deficit (dG < 0)")
        ax_wb.plot(wb_series.index, wb_series.values, color="#0ea5e9", linewidth=1.4, label="Net Water Balance")
        if precip_map:
            ps = pd.Series(precip_map, dtype=float); ps.index = pd.to_datetime(ps.index); ps = ps.sort_index()
            ax_wb.plot(ps.index, ps.values, color="#10b981", linewidth=0.9, alpha=0.65, label="Rainfall")
        ax_wb.legend(loc="upper right", fontsize=8, ncol=2)
    else:
        ax_wb.text(0.5, 0.5, "No fortnightly water balance series available", ha="center", va="center")
    ax_wb.set_title(f"Fortnightly Water Balance (Rain - Evaporation - Runoff) · MWS {sel_uid}")
    ax_wb.set_ylabel("mm / fortnight"); ax_wb.grid(axis="y", alpha=0.2); fig_wb.tight_layout()

    years = list(range(2017, 2025))
    annual_dg = [float(wb_series[wb_series.index.year == y].sum()) if (not wb_series.empty and len(wb_series[wb_series.index.year == y])) else 0.0 for y in years]
    crop_row = _lookup(crop_df, sel_uid)
    single_k = [_num(crop_row.get(f"single_kharif_cropped_area_{y}", 0.0)) for y in years]
    doubly = [_num(crop_row.get(f"doubly_cropped_area_{y}", 0.0)) for y in years]
    triply = [_num(crop_row.get(f"triply_cropped_area_{y}", 0.0)) for y in years]

    fig_ag, (ax1, ax2) = plt.subplots(2, 1, figsize=(9.5, 5.2), sharex=True)
    ax1.bar(years, annual_dg, color=["#38bdf8" if v >= 0 else "#f97316" for v in annual_dg], width=0.58)
    ax1.axhline(0, color="#64748b", linewidth=0.8); ax1.set_ylabel("Annual dG (mm)")
    ax1.set_title(f"Annual Water Balance vs Cropping Intensity · MWS {sel_uid}")
    ax2.bar(years, single_k, label="Single Kharif (ha)", color="#84cc16", width=0.58)
    ax2.bar(years, doubly, bottom=single_k, label="Doubly Cropped (ha)", color="#16a34a", width=0.58)
    ax2.bar(years, triply, bottom=np.array(single_k) + np.array(doubly), label="Triply Cropped (ha)", color="#15803d", width=0.58)
    ax2.set_ylabel("Cropped area (ha)"); ax2.legend(loc="upper left", fontsize=8, ncol=3); fig_ag.tight_layout()

    tr_row, lu_row = _lookup(terrain_df, sel_uid), _lookup(lulc_df, sel_uid)
    yr_sel = int(year_slider.value)
    lulc_fields = [("Cropland", f"cropland_area_{yr_sel}"), ("Tree / Forest", f"tree_forest_area_{yr_sel}"), ("Barrenland", f"barrenlands_area_{yr_sel}"), ("Built-up", f"built-up_area_{yr_sel}"), ("Kharif Water", f"k_water_area_{yr_sel}")]
    tr_fields = [("Plain", "plain_area"), ("Slopy", "slopy_area"), ("Hill Slope", "hill_slopes_area"), ("Valley", "valley_area"), ("Ridge", "ridge_area")]
    fig_lu, (axt, axl) = plt.subplots(1, 2, figsize=(10, 3.3))
    axt.barh([x[0] for x in tr_fields], [_num(tr_row.get(k, 0.0)) for _, k in tr_fields], color="#0284c7"); axt.set_title("Terrain Composition (ha)")
    axl.barh([x[0] for x in lulc_fields], [_num(lu_row.get(k, 0.0)) for _, k in lulc_fields], color=["#84cc16", "#15803d", "#ca8a04", "#e11d48", "#0ea5e9"]); axl.set_title(f"Land Use & Land Cover · {yr_sel} (ha)")
    fig_lu.tight_layout()

    upstream_set, downstream_set = set(), set()
    c_row = _lookup(conn_df, sel_uid)
    if not c_row.empty:
        for raw_s, target in [(str(c_row.get("upstream", "") or ""), upstream_set), (str(c_row.get("downstream", "") or ""), downstream_set)]:
            target.update(x.strip() for x in raw_s.replace("[", "").replace("]", "").replace("'", "").replace('"', "").split(",") if x.strip() and x.strip().lower() != "none")

    def _rings(geom):
        if not geom: return []
        coords = geom.get("coordinates") or []
        if geom.get("type") == "Polygon": return [coords[0]] if coords else []
        if geom.get("type") == "MultiPolygon": return [p[0] for p in coords if p]
        return []

    polys, colors, edges, all_x, all_y = [], [], [], [], []
    for _feat in wb_feats:
        _fp = _feat.get("properties") or {}
        _u = str(_fp.get("uid") or _fp.get("UID") or "")
        col = "#f59e0b" if _u == sel_uid else ("#a855f7" if _u in upstream_set else ("#06b6d4" if _u in downstream_set else "#e2e8f0"))
        ec = "#0f172a" if _u == sel_uid else "#64748b"
        for ring in _rings(_feat.get("geometry")):
            if len(ring) >= 3:
                arr = np.asarray(ring, dtype=float)[:, :2]
                polys.append(arr); colors.append(col); edges.append(ec)
                all_x.extend(arr[:, 0]); all_y.extend(arr[:, 1])

    fig_map, axm = plt.subplots(figsize=(8.2, 5.2))
    if polys and all_x and all_y:
        axm.add_collection(PolyCollection(polys, facecolors=colors, edgecolors=edges, linewidths=0.7, alpha=0.88))
        axm.set_xlim(min(all_x), max(all_x)); axm.set_ylim(min(all_y), max(all_y)); axm.set_aspect("equal")
    axm.legend(handles=[Patch(facecolor="#f59e0b", edgecolor="#0f172a", label=f"Selected ({sel_uid})"), Patch(facecolor="#a855f7", edgecolor="#64748b", label=f"Upstream ({len(upstream_set)})"), Patch(facecolor="#06b6d4", edgecolor="#64748b", label=f"Downstream ({len(downstream_set)})"), Patch(facecolor="#e2e8f0", edgecolor="#64748b", label="Other Catchments")], loc="upper right", fontsize=8)
    axm.set_title("Upstream & Downstream Micro-Watershed Connectivity"); axm.set_axis_off(); fig_map.tight_layout()

    sg_row = _lookup(soge_df, sel_uid)
    raw_sg = str(sg_row.get("class", "Not recorded")) if not sg_row.empty else "Not recorded"
    soge_bi = bi_ui(raw_sg.lower(), raw_sg, lang)
    area_ha = _num(props.get("area_in_ha", 0.0))

    blocks = []
    if search_note:
        blocks.append(mo.callout(mo.md(search_note), kind="success"))
    if search_warn:
        blocks.append(mo.callout(mo.md(search_warn), kind="warn"))
    blocks.extend([
        mo.callout(
            mo.md(
                f"**{mode_msg}**\n\n"
                f"**Micro-Watershed `{sel_uid}`** · Area: `{area_ha:.1f} ha` · Groundwater Stage · भूजल स्थिति: **`{soge_bi}`** · "
                f"Fortnights loaded: `{len(wb_series)}` · Upstream links: `{len(upstream_set)}` · Downstream links: `{len(downstream_set)}`"
            ),
            kind="success" if is_live else "warn",
        ),
        fig_wb,
        fig_ag,
        fig_lu,
        fig_map,
    ])
    mo.vstack(blocks, gap=0.9)


if __name__ == "__main__":
    app.run()
