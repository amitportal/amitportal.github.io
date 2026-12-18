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
app = marimo.App(width="medium", app_title="Surface Waterbodies & Seasonal Storage")


@app.cell
def _():
    import re
    import sys
    import unicodedata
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
    return mo, np, pd, plt, re, requests, sys, unicodedata, urljoin


@app.cell
def _(re, unicodedata):
    LANG_OPTIONS = {
        "English + हिन्दी (Hindi)": "hi",
        "English + ગુજરાતી (Gujarati)": "gu",
        "English + বাংলা (Bengali)": "bn",
        "English + मराठी (Marathi)": "mr",
        "English + தமிழ் (Tamil)": "ta",
        "English + తెలుగు (Telugu)": "te",
        "English only": "en",
    }
    UI = {
        "title": {"hi": "सतही जल स्रोत और मौसमी जल भंडारण", "gu": "સપાટી જળસ્રોતો અને મોસમી સંગ્રહ", "bn": "ভূপৃষ্ঠের জলাশয় ও মৌসুমি সঞ্চয়", "mr": "पृष्ठभागावरील जलस्रोत आणि हंगामी साठा", "ta": "மேற்பரப்பு நீர்நிலைகள் மற்றும் பருவகால சேமிப்பு", "te": "ఉపరితల జలాశయాలు మరియు సీజనల్ నిల్వ"},
        "subtitle": {"hi": "भारत के 600+ प्रखंडों में खरीफ़, रबी और ज़ायद के दौरान तालाबों व जलाशयों के जल क्षेत्र की तुलना।", "gu": "ભારતના 600+ બ્લોક્સમાં ખરીફ, રવી અને જાયદ પાણીના સંગ્રહની તુલના.", "bn": "ভারতের ৬০০+ ব্লকে খরিফ, রবি ও জায়েদ মৌসুমের জলাশয় তুলনা।", "mr": "भारतातील ६००+ गटांमधील खरीप, रब्बी व उन्हाळी पाणी साठ्याची तुलना.", "ta": "இந்தியாவின் 600+ ஒன்றியங்களில் பருவகால நீர்நிலை சேமிப்பு ஒப்பீடு.", "te": "భారతదేశంలోని 600+ బ్లాక్‌లలో సీజనల్ నీటి నిల్వ పోలిక."},
        "search": {"hi": "फ़ज़ी खोज (प्रखंड / ज़िला)", "gu": "ફઝી શોધ (તાલુકો / જિલ્લો)", "bn": "ফাজি অনুসন্ধান (ব্লক / জেলা)", "mr": "फझी शोध (तालुका / जिल्हा)", "ta": "தோராயத் தேடல் (ஒன்றியம் / மாவட்டம்)", "te": "ఫజీ శోధన (మండలం / జిల్లా)"},
        "fuzzy_pick": {"hi": "शीर्ष फ़ज़ी मिलान", "gu": "શ્રેષ્ઠ ફઝી પરિણામો", "bn": "শীর্ষ ফাজি ফলাফল", "mr": "सर्वोत्तम फझी जुळण्या", "ta": "சிறந்த பொருத்தங்கள்", "te": "ఉత్తమ ఫజీ ఫలితాలు"},
        "year": {"hi": "कृषि वर्ष", "gu": "કૃષિ વર્ષ", "bn": "কৃষি বর্ষ", "mr": "कृषी वर्ष", "ta": "வேளாண் ஆண்டு", "te": "వ్యవసాయ సంవత్సరం"},
        "state": {"hi": "राज्य", "gu": "રાજ્ય", "bn": "রাজ্য", "mr": "राज्य", "ta": "மாநிலம்", "te": "రాష్ట్రం"},
        "district": {"hi": "ज़िला", "gu": "જિલ્લો", "bn": "জেলা", "mr": "जिल्हा", "ta": "மாவட்டம்", "te": "జిల్లా"},
        "block": {"hi": "प्रखंड / तहसील", "gu": "તાલુકો / બ્લોક", "bn": "ব্লক / তহশিল", "mr": "तालुका / गट", "ta": "ஒன்றியம் / வட்டம்", "te": "మండలం / బ్లాక్"},
        "wb_filter": {"hi": "तालाब / गाँव फ़ज़ी फ़िल्टर", "gu": "તળાવ / ગામ ફઝી ફિલ્ટર", "bn": "জলাশয় / গ্রাম ফাজি ফিল্টার", "mr": "तलाव / गाव फझी फिल्टर", "ta": "நீர்நிலை / கிராம வடிகட்டி", "te": "చెరువు / గ్రామం ఫజీ ఫిల్టర్"},
        "wb_pick": {"hi": "तालाब / जलाशय चुनें", "gu": "તળાવ / જળાશય પસંદ કરો", "bn": "জলাশয় নির্বাচন করুন", "mr": "तलाव / जलाशय निवडा", "ta": "நீர்நிலையைத் தேர்ந்தெடுக்கவும்", "te": "జలాశయాన్ని ఎంచుకోండి"},
        "kharif": {"hi": "खरीफ़", "gu": "ખરીફ", "bn": "খরিফ", "mr": "खरीप", "ta": "காரீப்", "te": "ఖరీఫ్"},
        "rabi": {"hi": "रबी", "gu": "રવી", "bn": "রবি", "mr": "रब्बी", "ta": "ரபி", "te": "రబీ"},
        "zaid": {"hi": "ज़ायद", "gu": "જાયદ", "bn": "জায়েদ", "mr": "उन्हाळी", "ta": "கோடை", "te": "వేసవి"},
        "summary_hdr": {"hi": "वार्षिक सतही जल भंडारण तालिका", "gu": "વાર્ષિક સપાટી જળ સંગ્રહ કોષ્ટક", "bn": "বার্ষিক জলাশয় সঞ্চয় সারণি", "mr": "वार्षिक पाणी साठा तक्ता", "ta": "ஆண்டு நீர்நிலை சேமிப்பு அட்டவணை", "te": "వార్షిక నీటి నిల్వ పట్టిక"},
        "selected_wb": {"hi": "चयनित जलाशय", "gu": "પસંદ કરેલ જળાશય", "bn": "নির্বাচিত জলাশয়", "mr": "निवडलेला जलाशय", "ta": "தேர்ந்தெடுக்கப்பட்ட நீர்நிலை", "te": "ఎంచుకున్న జలాశయం"},
        "footprint": {"hi": "अधिकतम ऐतिहासिक क्षेत्र", "gu": "મહત્તમ ઐતિહાસિક વિસ્તાર", "bn": "সর্বোচ্চ ঐতিহাসিক আয়তন", "mr": "कमाल ऐतिहासिक क्षेत्र", "ta": "முழு வரலாற்றுப் பரப்பு", "te": "పూర్తి చారిత్రక విస్తీర్ణం"},
    }
    STATES_NATIVE = {
        "andhra pradesh": {"hi": "आंध्र प्रदेश", "gu": "આંધ્ર પ્રદેશ", "bn": "অন্ধ্রপ্রদেশ", "mr": "आंध्र प्रदेश", "ta": "ஆந்திரப் பிரதேசம்", "te": "ఆంధ్రప్రదేశ్"},
        "assam": {"hi": "असम", "gu": "આસામ", "bn": "অসম", "mr": "आसाम", "ta": "அசாம்", "te": "అస్సాం"},
        "bihar": {"hi": "बिहार", "gu": "બિહાર", "bn": "বিহার", "mr": "बिहार", "ta": "பீகார்", "te": "బీహార్"},
        "chhattisgarh": {"hi": "छत्तीसगढ़", "gu": "છત્તીસગઢ", "bn": "ছত্তিশগড়", "mr": "छत्तीसगड", "ta": "சத்தீஸ்கர்", "te": "ఛత్తీస్‌గఢ్"},
        "goa": {"hi": "गोवा", "gu": "ગોવા", "bn": "গোয়া", "mr": "गोवा", "ta": "கோவா", "te": "గోవా"},
        "gujarat": {"hi": "गुजरात", "gu": "ગુજરાત", "bn": "গুজরাট", "mr": "गुजरात", "ta": "குஜராத்", "te": "గుజరాత్"},
        "haryana": {"hi": "हरियाणा", "gu": "હરિયાણા", "bn": "হরিয়ানা", "mr": "हरियाणा", "ta": "ஹரியானா", "te": "హర్యానా"},
        "himachal pradesh": {"hi": "हिमाचल प्रदेश", "gu": "હિમાચલ પ્રદેશ", "bn": "হিমাচল প্রদেশ", "mr": "हिमाचल प्रदेश", "ta": "இமாச்சலப் பிரதேசம்", "te": "హిమాచల్ ప్రదేశ్"},
        "jharkhand": {"hi": "झारखंड", "gu": "ઝારખંડ", "bn": "ঝাড়খণ্ড", "mr": "झारखंड", "ta": "ஜார்க்கண்ட்", "te": "జార్ఖండ్"},
        "karnataka": {"hi": "कर्नाटक", "gu": "કર્ણાટક", "bn": "কর্ণাটক", "mr": "कर्नाटक", "ta": "கர்நாடகா", "te": "కర్ణాటక"},
        "kerala": {"hi": "केरल", "gu": "કેરળ", "bn": "কেরালা", "mr": "केरळ", "ta": "கேரளா", "te": "కేరళ"},
        "madhya pradesh": {"hi": "मध्य प्रदेश", "gu": "મધ્ય પ્રદેશ", "bn": "মধ্যপ্রদেশ", "mr": "मध्य प्रदेश", "ta": "மத்தியப் பிரதேசம்", "te": "మధ్యప్రదేశ్"},
        "maharashtra": {"hi": "महाराष्ट्र", "gu": "મહારાષ્ટ્ર", "bn": "মহারাষ্ট্র", "mr": "महाराष्ट्र", "ta": "மகாராஷ்டிரா", "te": "మహారాష్ట్ర"},
        "manipur": {"hi": "मणिपुर", "gu": "મણિપુર", "bn": "মণিপুর", "mr": "मणिपूर", "ta": "மணிப்பூர்", "te": "మణిపూర్"},
        "meghalaya": {"hi": "मेघालय", "gu": "મેઘાલય", "bn": "মেঘালয়", "mr": "मेघालय", "ta": "மேகாலயா", "te": "మేఘాలయ"},
        "nagaland": {"hi": "नागालैंड", "gu": "નાગાલેન્ડ", "bn": "নাগাল্যান্ড", "mr": "नागालँड", "ta": "நாகாலாந்து", "te": "నాగాలాండ్"},
        "odisha": {"hi": "ओडिशा", "gu": "ઓડિશા", "bn": "ওড়িশা", "mr": "ओडिशा", "ta": "ஒடிசா", "te": "ఒడిశా"},
        "punjab": {"hi": "पंजाब", "gu": "પંજાબ", "bn": "পাঞ্জাব", "mr": "पंजाब", "ta": "பஞ்சாப்", "te": "పంజాబ్"},
        "rajasthan": {"hi": "राजस्थान", "gu": "રાજસ્થાન", "bn": "রাজস্থান", "mr": "राजस्थान", "ta": "ராஜஸ்தான்", "te": "రాజસ્થான்"},
        "tamil nadu": {"hi": "तमिलनाडु", "gu": "તમિલનાડુ", "bn": "তামিলনাড়ু", "mr": "तामिळनाडू", "ta": "தமிழ்நாடு", "te": "తమిళనాడు"},
        "telangana": {"hi": "तेलंगाना", "gu": "તેલંગાણા", "bn": "তেলেঙ্গানা", "mr": "तेलंगणा", "ta": "தெலங்கானா", "te": "తెలంగాణ"},
        "uttar pradesh": {"hi": "उत्तर प्रदेश", "gu": "ઉત્તર પ્રદેશ", "bn": "উত্তরপ্রদেশ", "mr": "उत्तर प्रदेश", "ta": "உத்தரப் பிரதேசம்", "te": "ఉత్తరప్రదేశ్"},
        "west bengal": {"hi": "पश्चिम बंगाल", "gu": "પશ્ચિમ બંગાળ", "bn": "পশ্চিমবঙ্গ", "mr": "पश्चिम बंगाल", "ta": "மேற்கு வங்காளம்", "te": "పశ్చిమ బెంగాల్"},
    }
    _WORD_HI = {
        "jamui": "जमुई", "banka": "बांका", "lucknow": "लखनऊ", "lakhnau": "लखनऊ", "kanpur": "कानपुर",
        "dehat": "देहात", "nalanda": "नालंदा", "hilsa": "हिलसा", "masalia": "मसलिया", "bela": "बेला",
        "tharad": "थराद", "abdasa": "अबड़ासा", "bhadohi": "भदोही", "jaunpur": "जौनपुर", "mirzapur": "मिर्ज़ापुर",
        "fatehpur": "फतेहपुर", "deoria": "देवरिया", "basti": "बस्ती", "ballia": "बलिया", "jhansi": "झाँसी",
        "dumka": "दुमका", "aurai": "औराई", "mau": "मऊ", "chitrakoot": "चित्रकूट", "tola": "टोला",
        "khurd": "खुर्द", "kalan": "कलां", "buzurg": "बुज़ुर्ग", "forest": "वन", "chak": "चक", "kita": "किता",
        "pur": "पुर", "pura": "पुरा", "nagar": "नगर", "ganj": "गंज", "garh": "गढ़", "gaon": "गाँव", "gram": "ग्राम", "bazar": "बाज़ार",
    }
    _SCRIPT_BASES = [(0x0900, 0x097F, 0x0900), (0x0980, 0x09FF, 0x0980), (0x0A00, 0x0A7F, 0x0A00), (0x0A80, 0x0AFF, 0x0A80), (0x0B00, 0x0B7F, 0x0B00), (0x0B80, 0x0BFF, 0x0B80), (0x0C00, 0x0C7F, 0x0C00), (0x0C80, 0x0CFF, 0x0C80), (0x0D00, 0x0D7F, 0x0D00)]
    _DEV_INDEP = {0x05: "a", 0x06: "aa", 0x07: "i", 0x08: "ee", 0x09: "u", 0x0A: "oo", 0x0B: "ri", 0x0E: "e", 0x0F: "e", 0x10: "ai", 0x12: "o", 0x13: "o", 0x14: "au"}
    _DEV_CONS = {0x15: "k", 0x16: "kh", 0x17: "g", 0x18: "gh", 0x19: "ng", 0x1A: "ch", 0x1B: "chh", 0x1C: "j", 0x1D: "jh", 0x1E: "ny", 0x1F: "t", 0x20: "th", 0x21: "d", 0x22: "dh", 0x23: "n", 0x24: "t", 0x25: "th", 0x26: "d", 0x27: "dh", 0x28: "n", 0x29: "n", 0x2A: "p", 0x2B: "ph", 0x2C: "b", 0x2D: "bh", 0x2E: "m", 0x2F: "y", 0x30: "r", 0x31: "r", 0x32: "l", 0x33: "l", 0x34: "l", 0x35: "v", 0x36: "sh", 0x37: "sh", 0x38: "s", 0x39: "h", 0x58: "q", 0x59: "kh", 0x5A: "g", 0x5B: "z", 0x5C: "d", 0x5D: "dh", 0x5E: "f", 0x5F: "y"}
    _DEV_MATRA = {0x3E: "a", 0x3F: "i", 0x40: "i", 0x41: "u", 0x42: "u", 0x43: "ri", 0x46: "e", 0x47: "e", 0x48: "ai", 0x4A: "o", 0x4B: "o", 0x4C: "au"}
    _LAT_CONS = [
        ("chh", "छ"), ("kh", "ख"), ("gh", "घ"), ("ch", "च"), ("jh", "झ"), ("th", "थ"), ("dh", "ध"),
        ("ph", "फ"), ("bh", "भ"), ("sh", "श"), ("ny", "ञ"), ("ks", "क्ष"), ("gy", "ज्ञ"),
        ("k", "क"), ("g", "ग"), ("c", "क"), ("j", "ज"), ("z", "ज़"), ("t", "त"), ("d", "द"), ("n", "न"),
        ("p", "प"), ("f", "फ"), ("b", "ब"), ("m", "म"), ("y", "य"), ("r", "र"), ("l", "ल"), ("v", "व"), ("w", "व"), ("s", "स"), ("h", "ह"), ("q", "क"), ("x", "क्स"),
    ]
    _LAT_VOW_INIT = [("aa", "आ"), ("ai", "ऐ"), ("au", "औ"), ("ee", "ई"), ("oo", "ऊ"), ("ui", "उई"), ("ia", "इया"), ("ea", "ई"), ("a", "अ"), ("i", "इ"), ("u", "उ"), ("e", "ए"), ("o", "ओ")]
    _LAT_VOW_MATRA = [("aa", "ा"), ("ai", "ै"), ("au", "ौ"), ("ee", "ी"), ("oo", "ू"), ("a", ""), ("i", "ि"), ("u", "ु"), ("e", "े"), ("o", "ो")]

    def indic_to_latin(text: str) -> str:
        out, n, i = [], len(text), 0
        while i < n:
            cp = ord(text[i])
            base = next((b for lo, hi, b in _SCRIPT_BASES if lo <= cp <= hi), None)
            if base is None:
                out.append(text[i]); i += 1; continue
            off = cp - base
            if 0x66 <= off <= 0x6F:
                out.append(str(off - 0x66)); i += 1
            elif off in _DEV_INDEP:
                out.append(_DEV_INDEP[off]); i += 1
            elif off in _DEV_CONS:
                c_s, nxt = _DEV_CONS[off], i + 1
                if nxt < n and ord(text[nxt]) - base == 0x3C:
                    nxt += 1
                if nxt < n:
                    noff = ord(text[nxt]) - base
                    if noff == 0x4D:
                        out.append(c_s); i = nxt + 1; continue
                    if noff in _DEV_MATRA:
                        out.append(c_s + _DEV_MATRA[noff]); i = nxt + 1; continue
                at_end = nxt >= n or not any(lo <= ord(text[nxt]) <= hi for lo, hi, _ in _SCRIPT_BASES)
                out.append(c_s if at_end else c_s + "a"); i = nxt
            elif off in (0x01, 0x02):
                out.append("n"); i += 1
            else:
                i += 1
        return "".join(out)

    def _dev_to_script(dev: str, lang: str) -> str:
        if lang in ("hi", "mr"):
            return dev
        off = {"bn": 0x0080, "gu": 0x0180, "ta": 0x0280, "te": 0x0300}.get(lang, 0)
        if not off:
            return dev
        ta_fold = {0x16: 0x15, 0x17: 0x15, 0x18: 0x15, 0x1B: 0x1A, 0x1D: 0x1C, 0x20: 0x1F, 0x21: 0x1F, 0x22: 0x1F, 0x25: 0x24, 0x26: 0x24, 0x27: 0x24, 0x2B: 0x2A, 0x2C: 0x2A, 0x2D: 0x2A, 0x36: 0x38, 0x02: 0x29, 0x01: 0x29, 0x3C: None, 0x0B: 0x07, 0x43: 0x3F}
        bn_fold = {0x35: 0x2C, 0x33: 0x32, 0x34: 0x32, 0x29: 0x28, 0x31: 0x30}
        out = []
        for ch in dev:
            cp = ord(ch)
            if 0x0900 <= cp <= 0x097F:
                rel = cp - 0x0900
                if lang == "ta":
                    if rel in ta_fold:
                        if ta_fold[rel] is None:
                            continue
                        rel = ta_fold[rel]
                    elif rel >= 0x58:
                        rel = {0x58: 0x15, 0x59: 0x15, 0x5A: 0x15, 0x5B: 0x1C, 0x5C: 0x1F, 0x5D: 0x1F, 0x5E: 0x2A, 0x5F: 0x2F}.get(rel, 0x15)
                elif lang == "bn" and rel in bn_fold:
                    rel = bn_fold[rel]
                elif rel == 0x3C:
                    continue
                elif rel >= 0x58:
                    rel = {0x58: 0x15, 0x59: 0x16, 0x5A: 0x17, 0x5B: 0x1C, 0x5C: 0x21, 0x5D: 0x22, 0x5E: 0x2B, 0x5F: 0x2F}.get(rel, rel)
                mapped = chr(0x0900 + off + rel)
                if unicodedata.category(mapped).startswith(("L", "M", "N")):
                    out.append(mapped)
            else:
                out.append(ch)
        return "".join(out)

    def _word_to_dev(word: str) -> str:
        wl = word.lower()
        if wl in _WORD_HI:
            return _WORD_HI[wl]
        if not re.search(r"[a-z]", wl):
            return word
        res, i, n = [], 0, len(wl)
        while i < n:
            if not wl[i].isalpha():
                res.append(wl[i]); i += 1; continue
            hit_c = False
            for k, c in _LAT_CONS:
                if wl.startswith(k, i):
                    i += len(k)
                    if k == "n" and i < n and wl[i] in "kgcjtd":
                        res.append("ं"); hit_c = True; break
                    v_hit = None
                    for vk, vm in _LAT_VOW_MATRA:
                        if wl.startswith(vk, i):
                            if i + len(vk) == n:
                                if vk == "a": vm = "ा"
                                elif vk == "i": vm = "ी"
                                elif vk == "u": vm = "ू"
                            v_hit = vm; i += len(vk); break
                    if v_hit is not None:
                        res.append(c + v_hit)
                    elif i < n and wl[i].isalpha() and wl[i] not in "aeiou":
                        res.append(c + "्")
                    else:
                        res.append(c)
                    hit_c = True; break
            if hit_c:
                continue
            hit_v = False
            for k, v in _LAT_VOW_INIT:
                if wl.startswith(k, i):
                    if i + len(k) == n and k == "i": v = "ई"
                    elif i + len(k) == n and k == "a": v = "आ"
                    elif i + len(k) == n and k == "u": v = "ऊ"
                    res.append(v); i += len(k); hit_v = True; break
            if not hit_v:
                i += 1
        return "".join(res)

    _INDIC_TO_EN = {"lakhnau": "lucknow", "lakhnow": "lucknow", "झांसी": "jhansi", "झाँसी": "jhansi"}
    for _ew, _hw in _WORD_HI.items():
        if _ew == "lakhnau":
            continue
        for _lg in ("hi", "gu", "bn", "mr", "ta", "te"):
            _INDIC_TO_EN[_dev_to_script(_hw, _lg)] = _ew
    for _es, _mp in STATES_NATIVE.items():
        for _nat in _mp.values():
            _INDIC_TO_EN[_nat] = _es

    def bi_place(name: str, lang: str) -> str:
        clean = str(name or "").replace("_", " ").strip().title()
        if lang == "en" or not clean:
            return clean
        tl = clean.lower()
        if tl in STATES_NATIVE and lang in STATES_NATIVE[tl]:
            return f"{clean} · {STATES_NATIVE[tl][lang]}"
        tr = _dev_to_script(" ".join(_word_to_dev(w) for w in tl.split()), lang)
        return f"{clean} · {tr}" if tr and tr.lower() != tl else clean

    def bi_ui(key: str, en_text: str, lang: str) -> str:
        if lang == "en":
            return en_text
        tr = UI.get(key, {}).get(lang)
        return f"{en_text} · {tr}" if tr else en_text

    def phonetic_norm(text: str) -> str:
        raw = (text or "").strip()
        if raw.lower() in _INDIC_TO_EN:
            raw = _INDIC_TO_EN[raw.lower()]
        elif raw in _INDIC_TO_EN:
            raw = _INDIC_TO_EN[raw]
        else:
            raw = " ".join(_INDIC_TO_EN.get(tok, _INDIC_TO_EN.get(tok.lower(), tok)) for tok in raw.split())
        s = re.sub(r"[^a-z0-9]+", " ", indic_to_latin(raw).lower()).strip()
        for a, b in [("chh", "@"), ("ch", "@"), ("kh", "k"), ("gh", "g"), ("jh", "j"), ("th", "t"), ("dh", "d"), ("ph", "f"), ("bh", "b"), ("sh", "s"), ("ck", "k"), ("q", "k"), ("c", "k"), ("@", "ch"), ("iya", "ia"), ("ow", "u"), ("au", "u"), ("ou", "u"), ("ee", "i"), ("ii", "i"), ("oo", "u"), ("uu", "u"), ("aa", "a"), ("v", "w"), ("z", "j")]:
            s = s.replace(a, b)
        return re.sub(r"(.)\1+", r"\1", s)

    def _skel(s: str) -> str:
        return " ".join(w[0] + re.sub(r"[aeiou]", "", w[1:]) if len(w) > 1 else w for w in s.split())

    def _damerau(a: str, b: str) -> float:
        if not a or not b:
            return 0.0
        if a == b:
            return 1.0
        la, lb = len(a), len(b)
        d = [[0] * (lb + 1) for _ in range(la + 1)]
        for i in range(la + 1):
            d[i][0] = i
        for j in range(lb + 1):
            d[0][j] = j
        for i in range(1, la + 1):
            for j in range(1, lb + 1):
                cost = 0 if a[i - 1] == b[j - 1] else 1
                d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
                if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                    d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
        return 1.0 - d[la][lb] / max(la, lb)

    def _ngram(a: str, b: str, n: int = 2) -> float:
        if len(a) < n or len(b) < n:
            return 1.0 if a == b else 0.0
        sa = {a[i : i + n] for i in range(len(a) - n + 1)}
        sb = {b[i : i + n] for i in range(len(b) - n + 1)}
        return 2.0 * len(sa & sb) / (len(sa) + len(sb))

    def fuzzy_score(q_raw: str, cand_raw: str) -> float:
        qn, cn = phonetic_norm(q_raw), phonetic_norm(cand_raw)
        if not qn or not cn:
            return 0.0
        if qn == cn:
            return 1.0
        qs, cs = _skel(qn), _skel(cn)
        dl = _damerau(qn, cn)
        ng = _ngram(qn, cn, 2)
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
            if t_sc:
                base = max(base, (sum(t_sc) / len(t_sc)) * 0.96)
        return round(min(1.0, base), 4)

    return LANG_OPTIONS, bi_place, bi_ui, fuzzy_score


@app.cell
def _(re, requests):
    FALLBACK_BLOCKS = [("bihar", "jamui", "jamui"), ("bihar", "banka", "banka"), ("bihar", "nalanda", "hilsa"), ("jharkhand", "dumka", "masalia"), ("uttar_pradesh", "lucknow", "lucknow")]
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
    block_search = mo.ui.text(value="", placeholder="Fuzzy search any block/district (typos & Indian scripts OK: e.g. jamue, lukcnow, बांका, लखनऊ)...", label="Fuzzy Block / District Search · फ़ज़ी खोज", full_width=True)
    year_dd = mo.ui.dropdown(options=["17-18", "18-19", "19-20", "20-21", "21-22", "22-23", "23-24", "24-25", "25-26"], value="23-24", label="Agricultural Year · कृषि वर्ष")
    return block_search, lang_picker, year_dd


@app.cell
def _(bi_ui, block_search, blocks_cat, cat_tree, lang_picker, mo, sys, year_dd):
    lang = lang_picker.value
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    code_link = (
        ' <a href="./corestack_03_surface_waterbodies.html?v=20261218d" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (is_wasm and is_edit)
        else (' <a href="./corestack_03_surface_waterbodies_code.html?v=20261218d" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>' if is_wasm else "")
    )
    mo.vstack([
        mo.md(f"# {bi_ui('title', 'Surface Waterbodies & Seasonal Storage', lang)}\n{bi_ui('subtitle', f'Compare Kharif (monsoon), Rabi (winter), and perennial Zaid surface water across {len(blocks_cat)} blocks in {len(cat_tree)} states.', lang)} {code_link}"),
        mo.hstack([lang_picker, block_search, year_dd], widths=[0.95, 1.85, 0.75], align="end", wrap=True, gap=1),
    ], gap=0.5)
    return (lang,)


@app.cell
def _(bi_place, bi_ui, block_search, blocks_cat, cat_tree, fuzzy_score, lang, mo):
    q_raw = block_search.value.strip()
    fuzzy_ranked = []
    if q_raw:
        for _bst, _bdt, _bth in blocks_cat:
            sc = max(
                fuzzy_score(q_raw, _bth),
                fuzzy_score(q_raw, _bdt) * 0.96,
                fuzzy_score(q_raw, f"{_bth} {_bdt}"),
                fuzzy_score(q_raw, _bst) * 0.85,
            )
            if sc >= 0.42:
                fuzzy_ranked.append((sc, _bst, _bdt, _bth))
        fuzzy_ranked.sort(key=lambda x: (-x[0], x[3]))
    fuzzy_top = fuzzy_ranked[:12]

    st_opts = {bi_place(st, lang): st for st in sorted(cat_tree.keys())}
    def_st = next((k for k, v in st_opts.items() if v == "bihar"), next(iter(st_opts.keys())))
    st_pick = mo.ui.dropdown(options=st_opts, value=def_st, label=f"1. {bi_ui('state', 'State', lang)}")

    fuzzy_pick = None
    if fuzzy_top:
        f_opts = {
            f"{bi_place(_bth, lang)} — {bi_place(_bdt, lang)}, {bi_place(_bst, lang)} ({int(round(sc * 100))}%)": (_bst, _bdt, _bth, sc)
            for sc, _bst, _bdt, _bth in fuzzy_top
        }
        fuzzy_pick = mo.ui.dropdown(
            options=f_opts,
            value=next(iter(f_opts.keys())),
            label=f"{bi_ui('fuzzy_pick', 'Top Fuzzy Matches (clear search box to browse dropdowns)', lang)}",
            full_width=True,
        )
    return fuzzy_pick, fuzzy_top, q_raw, st_pick


@app.cell
def _(bi_place, bi_ui, cat_tree, lang, mo, st_pick):
    dt_opts = {bi_place(dt, lang): dt for dt in sorted(cat_tree.get(st_pick.value, {}).keys())}
    def_dt = next((k for k, v in dt_opts.items() if v == "jamui"), next(iter(dt_opts.keys())))
    dt_pick = mo.ui.dropdown(options=dt_opts, value=def_dt, label=f"2. {bi_ui('district', 'District', lang)}")
    return (dt_pick,)


@app.cell
def _(bi_place, bi_ui, cat_tree, dt_pick, fuzzy_pick, lang, mo, q_raw, st_pick):
    th_opts = {bi_place(th, lang): th for th in sorted(cat_tree.get(st_pick.value, {}).get(dt_pick.value, []))}
    def_th = next((k for k, v in th_opts.items() if v == "jamui"), next(iter(th_opts.keys())))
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
            search_note = f"Fuzzy matched **`{q_raw}`** → **{bi_place(th_s, lang)}**, {bi_place(dt_s, lang)}, {bi_place(st_s, lang)} (`{int(round(f_sc * 100))}%` similarity). Pick any other match in the dropdown above or clear the search box to browse all 24 states."
        else:
            search_warn = f"No published CoRE Stack block closely matched `{q_raw}`. Clear the search box to choose any of the 600+ blocks via State → District → Block."

    item_name = f"{st_s}_{dt_s}_{th_s}_surface_water_bodies_vector"
    item_url = urljoin(STAC_BASE, f"{st_s}/{dt_s}/{th_s}/{item_name}/{item_name}.json")
    YEAR_PAIRS = ["17-18", "18-19", "19-20", "20-21", "21-22", "22-23", "23-24", "24-25", "25-26"]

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
            rec = {"wb_id": f"WB_{idx + 101}", "village_name": f"Village {idx + 1}", "area_ored": area_ha}
            for _yp in YEAR_PAIRS:
                k_p = float(np.clip(rng.normal(78, 14), 10, 100))
                kr_p = float(np.clip(k_p * rng.uniform(0.45, 0.82), 0, k_p))
                krz_p = float(np.clip(kr_p * rng.uniform(0.20, 0.65), 0, kr_p))
                rec[f"area_{_yp}"] = round(area_ha * k_p / 100.0, 3)
                rec[f"k_{_yp}"], rec[f"kr_{_yp}"], rec[f"krz_{_yp}"] = round(k_p, 1), round(kr_p, 1), round(krz_p, 1)
            rows.append(rec)
        swb_df = pd.DataFrame(rows)

    def _clean_vname(row) -> str:
        for col in ("village_name", "Village Name", "covering_village_names"):
            if col in row.index:
                s = str(row.get(col) or "").strip()
                if s and s.lower() not in ("none", "na", "nan"):
                    return s
        return ""

    def _pick_uid(row, idx):
        for col in ("wb_id", "UID", "uid", "unique_id", "ba_id"):
            if col in row.index:
                val = row[col]
                if pd.notna(val) and str(val).strip() and str(val).strip().lower() != "none":
                    return str(val).strip()
        return f"WB_{idx + 1}"

    seen_ids, wb_ids, wb_short, wb_vnames = {}, [], [], []
    for idx, (_, row) in enumerate(swb_df.iterrows()):
        uid_s = _pick_uid(row, idx)
        vn_raw = _clean_vname(row)
        vn_disp = vn_raw if len(vn_raw) <= 52 else (vn_raw[:49].rstrip(", ") + "…")
        base_id = f"{uid_s} ({bi_place(vn_disp, lang)})" if vn_disp else uid_s
        seen_ids[base_id] = seen_ids.get(base_id, 0) + 1
        wb_ids.append(base_id if seen_ids[base_id] == 1 else f"{base_id} #{seen_ids[base_id]}")
        wb_short.append(f"{uid_s} · {vn_disp[:24]}" if vn_disp else uid_s)
        wb_vnames.append(vn_raw)
    swb_df["_wb_id"] = wb_ids
    swb_df["_wb_short"] = wb_short
    swb_df["_wb_vname"] = wb_vnames

    if "area_ored" in swb_df.columns:
        swb_df["_footprint_ha"] = pd.to_numeric(swb_df["area_ored"], errors="coerce")
    elif "total_area" in swb_df.columns:
        swb_df["_footprint_ha"] = pd.to_numeric(swb_df["total_area"], errors="coerce")
    else:
        acols = [f"area_{y_k}" for y_k in YEAR_PAIRS if f"area_{y_k}" in swb_df.columns]
        swb_df["_footprint_ha"] = swb_df[acols].apply(pd.to_numeric, errors="coerce").max(axis=1) if acols else 0.5
    swb_df["_footprint_ha"] = swb_df["_footprint_ha"].fillna(0.0).clip(lower=0.0)
    return YEAR_PAIRS, is_live, search_note, search_warn, source_status, swb_df


@app.cell
def _(bi_ui, lang, mo):
    wb_filter = mo.ui.text(
        value="",
        placeholder="Fuzzy filter ponds by village or ID (e.g. bela, बेला, mangrar, 4322)...",
        label=f"{bi_ui('wb_filter', 'Filter Waterbodies (Fuzzy)', lang)}",
    )
    return (wb_filter,)


@app.cell
def _(bi_ui, fuzzy_score, lang, mo, swb_df, wb_filter):
    wq = wb_filter.value.strip()
    ranked_df = swb_df.sort_values("_footprint_ha", ascending=False)
    if wq:
        scored = []
        for _, _r in ranked_df.iterrows():
            _sc = max(fuzzy_score(wq, str(_r["_wb_vname"])), fuzzy_score(wq, str(_r["_wb_id"])))
            if _sc >= 0.45:
                scored.append((_sc, _r["_wb_id"]))
        scored.sort(key=lambda x: -x[0])
        wb_opts = {f"{lbl} [{int(round(sc * 100))}%]": lbl for sc, lbl in scored[:40]} if scored else {lbl: lbl for lbl in ranked_df["_wb_id"].head(40).tolist()}
        lbl_txt = f"4. {bi_ui('wb_pick', 'Matching Waterbodies', lang)} ({len(scored)})" if scored else f"4. {bi_ui('wb_pick', 'Inspect Individual Waterbody (no close village match)', lang)}"
    else:
        wb_opts = {lbl: lbl for lbl in ranked_df["_wb_id"].head(50).tolist()}
        lbl_txt = f"4. {bi_ui('wb_pick', 'Inspect Individual Waterbody (largest first)', lang)}"
    wb_picker = mo.ui.dropdown(options=wb_opts, value=next(iter(wb_opts.keys())), label=lbl_txt, full_width=True)
    mo.hstack([wb_filter, wb_picker], widths=[1.1, 2.2], align="end", wrap=True, gap=1)
    return (wb_picker,)


@app.cell
def _(YEAR_PAIRS, bi_ui, is_live, lang, mo, np, pd, plt, search_note, search_warn, source_status, swb_df, wb_picker, year_dd):
    plt.close("all")

    def _num(val, default: float = 0.0) -> float:
        v = pd.to_numeric(val, errors="coerce")
        return default if (pd.isna(v) or not np.isfinite(float(v))) else float(v)

    sel_yr = year_dd.value
    yr_idx = YEAR_PAIRS.index(sel_yr) if sel_yr in YEAR_PAIRS else 0

    col_yr = bi_ui("year", "Year", lang)
    col_k = f"{bi_ui('kharif', 'Kharif', lang)} (ha)"
    col_kr = f"{bi_ui('rabi', 'Through Rabi', lang)} (ha)"
    col_krz = f"{bi_ui('zaid', 'Perennial Zaid', lang)} (ha)"

    totals_rows = []
    for yp in YEAR_PAIRS:
        a_col, k_col, kr_col, krz_col = f"area_{yp}", f"k_{yp}", f"kr_{yp}", f"krz_{yp}"
        a_sum = float(pd.to_numeric(swb_df[a_col], errors="coerce").fillna(0.0).sum()) if a_col in swb_df.columns else 0.0
        k_sum = float((pd.to_numeric(swb_df[k_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if k_col in swb_df.columns else a_sum
        kr_sum = float((pd.to_numeric(swb_df[kr_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if kr_col in swb_df.columns else 0.0
        krz_sum = float((pd.to_numeric(swb_df[krz_col], errors="coerce").fillna(0.0) * swb_df["_footprint_ha"] / 100.0).sum()) if krz_col in swb_df.columns else 0.0
        totals_rows.append({col_yr: yp, col_k: k_sum, col_kr: kr_sum, col_krz: krz_sum})
    totals_df = pd.DataFrame(totals_rows)
    yr_summary = totals_df[totals_df[col_yr] == sel_yr].iloc[0]

    # Chart 1 (left): Tehsil seasonal trend with selected year HIGHLIGHTED!
    # Chart 2 (right): Top 10 waterbodies in the SELECTED YEAR vs their historical full footprint!
    fig_tehsil, (ax1, ax2) = plt.subplots(1, 2, figsize=(11.2, 4.1))
    ax1.axvspan(yr_idx - 0.35, yr_idx + 0.35, color="#fef3c7", alpha=0.85, zorder=0, label=f"Selected ({sel_yr})")
    ax1.plot(YEAR_PAIRS, totals_df[col_k], marker="o", color="#0284c7", linewidth=1.8, label="Kharif")
    ax1.plot(YEAR_PAIRS, totals_df[col_kr], marker="o", color="#d97706", linewidth=1.8, label="Through Rabi")
    ax1.plot(YEAR_PAIRS, totals_df[col_krz], marker="o", color="#7c3aed", linewidth=1.8, label="Through Zaid")
    ax1.scatter([yr_idx, yr_idx, yr_idx], [yr_summary[col_k], yr_summary[col_kr], yr_summary[col_krz]], s=75, color=["#0284c7", "#d97706", "#7c3aed"], edgecolor="#0f172a", zorder=5)
    ax1.set_title(f"Block Seasonal Storage (Selected Year: {sel_yr})")
    ax1.set_ylabel("Surface water area (ha)")
    ax1.tick_params(axis="x", rotation=40); ax1.legend(fontsize=7.5, ncol=2); ax1.grid(axis="y", alpha=0.2)

    top_n = swb_df.sort_values("_footprint_ha", ascending=False).head(10).copy()
    top_n = top_n.iloc[::-1]
    y_pos = np.arange(len(top_n))
    fp_vals = top_n["_footprint_ha"].values
    k_yr_vals = (pd.to_numeric(top_n.get(f"k_{sel_yr}", 0), errors="coerce").fillna(0.0).values * fp_vals / 100.0)
    kr_yr_vals = (pd.to_numeric(top_n.get(f"kr_{sel_yr}", 0), errors="coerce").fillna(0.0).values * fp_vals / 100.0)
    krz_yr_vals = (pd.to_numeric(top_n.get(f"krz_{sel_yr}", 0), errors="coerce").fillna(0.0).values * fp_vals / 100.0)
    ax2.barh(y_pos, fp_vals, height=0.68, color="#e2e8f0", edgecolor="#94a3b8", label="Full footprint")
    ax2.barh(y_pos, k_yr_vals, height=0.58, color="#0284c7", label=f"Kharif {sel_yr}")
    ax2.barh(y_pos, kr_yr_vals, height=0.40, color="#d97706", label=f"Rabi {sel_yr}")
    ax2.barh(y_pos, krz_yr_vals, height=0.22, color="#7c3aed", label=f"Zaid {sel_yr}")
    ax2.set_yticks(y_pos); ax2.set_yticklabels(top_n["_wb_short"].tolist(), fontsize=7.5)
    ax2.set_xlabel("Area (ha)"); ax2.set_title(f"Top 10 Waterbodies Fill in Year {sel_yr}")
    ax2.legend(fontsize=7, loc="lower right"); ax2.grid(axis="x", alpha=0.2)
    fig_tehsil.tight_layout()

    # Chart 3: Selected individual waterbody with selected year highlighted + explicit title!
    sel_wb_id = str(wb_picker.value)
    match_wb = swb_df[swb_df["_wb_id"] == sel_wb_id]
    wb_row = match_wb.iloc[0] if not match_wb.empty else swb_df.iloc[0]
    fp_ha = _num(wb_row["_footprint_ha"])
    wb_short_title = str(wb_row.get("_wb_short") or sel_wb_id)
    wb_ts_df = pd.DataFrame([
        {
            "Year": yp,
            "K": round(_num(wb_row.get(f"k_{yp}", 0)) * fp_ha / 100.0, 3),
            "KR": round(_num(wb_row.get(f"kr_{yp}", 0)) * fp_ha / 100.0, 3),
            "KRZ": round(_num(wb_row.get(f"krz_{yp}", 0)) * fp_ha / 100.0, 3),
        }
        for yp in YEAR_PAIRS
    ])
    wb_yr_row = wb_ts_df[wb_ts_df["Year"] == sel_yr].iloc[0]
    fill_pct = (wb_yr_row["K"] / fp_ha * 100.0) if fp_ha > 0 else 0.0

    fig_wb, axw = plt.subplots(figsize=(10.2, 3.5))
    x_pos = list(range(len(YEAR_PAIRS)))
    axw.axvspan(yr_idx - 0.42, yr_idx + 0.42, color="#fef3c7", alpha=0.85, zorder=0, label=f"Selected ({sel_yr})")
    axw.bar([x - 0.24 for x in x_pos], wb_ts_df["K"], width=0.24, color="#0284c7", label="Kharif")
    axw.bar(x_pos, wb_ts_df["KR"], width=0.24, color="#d97706", label="Through Rabi")
    axw.bar([x + 0.24 for x in x_pos], wb_ts_df["KRZ"], width=0.24, color="#7c3aed", label="Through Zaid")
    axw.axhline(fp_ha, color="#ef4444", linestyle="--", linewidth=1.2, label=f"Full footprint ({fp_ha:.2f} ha)")
    axw.set_xticks(x_pos); axw.set_xticklabels(YEAR_PAIRS)
    axw.set_ylabel("Water area (ha)")
    axw.set_title(f"Waterbody {wb_short_title} — Seasonal Retention (Year {sel_yr}: {fill_pct:.0f}% peak fill)")
    axw.legend(fontsize=8, ncol=5, loc="upper right"); axw.grid(axis="y", alpha=0.2)
    fig_wb.tight_layout()

    csv_out = totals_df.to_csv(index=False).encode("utf-8")

    blocks = []
    if search_note:
        blocks.append(mo.callout(mo.md(search_note), kind="success"))
    if search_warn:
        blocks.append(mo.callout(mo.md(search_warn), kind="warn"))
    blocks.extend([
        mo.callout(
            mo.md(
                f"**{source_status}**\n\n"
                f"**Year `{sel_yr}` Tehsil Totals:** {col_k} `{yr_summary[col_k]:.1f}` → "
                f"{col_kr} `{yr_summary[col_kr]:.1f}` → {col_krz} `{yr_summary[col_krz]:.1f}`"
            ),
            kind="success" if is_live else "warn",
        ),
        fig_tehsil,
        mo.callout(
            mo.md(
                f"**{bi_ui('selected_wb', 'Selected Waterbody', lang)}:** `{sel_wb_id}`\n\n"
                f"**{bi_ui('footprint', 'Historical Footprint', lang)}:** `{fp_ha:.2f} ha` · "
                f"**Year `{sel_yr}`:** {bi_ui('kharif', 'Kharif', lang)} `{wb_yr_row['K']:.2f} ha` (`{fill_pct:.0f}%`) · "
                f"{bi_ui('rabi', 'Rabi', lang)} `{wb_yr_row['KR']:.2f} ha` · "
                f"{bi_ui('zaid', 'Zaid', lang)} `{wb_yr_row['KRZ']:.2f} ha`"
            ),
            kind="info",
        ),
        fig_wb,
        mo.hstack([mo.md(f"### {bi_ui('summary_hdr', 'Annual Surface Water Summary', lang)}"), mo.download(data=csv_out, filename="corestack_surface_waterbodies_summary.csv", mimetype="text/csv", label="Download Summary CSV")], justify="space-between", align="center", wrap=True),
        mo.ui.table(totals_df.round(2), selection=None),
    ])
    mo.vstack(blocks, gap=0.85)


if __name__ == "__main__":
    app.run()
