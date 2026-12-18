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
app = marimo.App(width="medium", app_title="Know Your Village — Rural India Explorer")


@app.cell
def _():
    import difflib
    import json
    import re
    import sys
    import unicodedata
    from urllib.parse import quote, urljoin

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
    return PolyCollection, difflib, json, mo, np, pd, plt, quote, re, requests, sys, unicodedata, urljoin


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

    UI_DICT = {
        "title": {
            "hi": "अपना गाँव जानें — भारतीय ग्रामीण डेटा खोजक",
            "gu": "તમારું ગામ જાણો — ગ્રામીણ ભારત ડેટા",
            "bn": "আপনার গ্রাম জানুন — গ্রামীণ ভারত ডেটা",
            "mr": "आपले गाव जाणून घ्या — ग्रामीण भारत डेटा",
            "ta": "உங்கள் கிராமத்தை அறிந்துகொள்ளுங்கள்",
            "te": "మీ గ్రామాన్ని తెలుసుకోండి",
        },
        "subtitle": {
            "hi": "24 राज्यों के 600+ प्रकाशित प्रखंडों में अपने गाँव की सुविधाएँ, स्कूल, अस्पताल, बैंक, पशुधन और नक्शा खोजें। अंग्रेज़ी या हिन्दी/भारतीय लिपि में लिखें।",
            "gu": "24 રાજ્યોના 600+ બ્લોકમાં ગામની શાળા, દવાખાના, બેંક, પશુધન અને નકશો જુઓ.",
            "bn": "২৪ রাজ্যের ৬০০+ ব্লকে গ্রামের স্কুল, স্বাস্থ্যকেন্দ্র, ব্যাংক, পশুসম্পদ ও মানচিত্র দেখুন।",
            "mr": "24 राज्यांतील 600+ तालुक्यांमधील गावाच्या शाळा, आरोग्य केंद्रे, बँका आणि नकाशा पहा.",
            "ta": "24 மாநிலங்களில் 600+ வட்டாரங்களின் கிராமப் பள்ளிகள், மருத்துவமனைகள், வங்கிகள் மற்றும் வரைபடங்களைப் பாருங்கள்.",
            "te": "24 రాష్ట్రాలలోని 600+ బ్లాకులలో గ్రామ పాఠశాలలు, ఆసుపత్రులు, బ్యాంకులు మరియు మ్యాప్‌లను చూడండి.",
        },
        "step1_search": {
            "hi": "1. गाँव, प्रखंड या ज़िला खोजें (English या हिन्दी / भारतीय लिपि में लिखें)",
            "gu": "1. ગામ, તાલુકો કે જિલ્લો શોધો (English અથવા ગુજરાતીમાં)",
            "bn": "1. গ্রাম, ব্লক বা জেলা খুঁজুন (English বা বাংলায়)",
            "mr": "1. गाव, तालुका किंवा जिल्हा शोधा (English किंवा मराठीत)",
            "ta": "1. கிராமம், வட்டாரம் அல்லது மாவட்டம் தேடுங்கள்",
            "te": "1. గ్రామం, మండలం లేదా జిల్లాను వెతకండి",
        },
        "state": {"hi": "राज्य", "gu": "રાજ્ય", "bn": "রাজ্য", "mr": "राज्य", "ta": "மாநிலம்", "te": "రాష్ట్రం"},
        "district": {"hi": "ज़िला", "gu": "જિલ્લો", "bn": "জেলা", "mr": "जिल्हा", "ta": "மாவட்டம்", "te": "జిల్లా"},
        "block": {"hi": "प्रखंड / तहसील", "gu": "તાલુકો / બ્લોક", "bn": "ব্লক / তহসিল", "mr": "तालुका", "ta": "வட்டாரம்", "te": "మండలం / బ్లాక్"},
        "village": {"hi": "गाँव चुनें", "gu": "ગામ પસંદ કરો", "bn": "গ্রাম নির্বাচন করুন", "mr": "गाव निवडा", "ta": "கிராமத்தைத் தேர்ந்தெடுக்கவும்", "te": "గ్రామాన్ని ఎంచుకోండి"},
        "survey_title": {
            "hi": "मिशन अंत्योदय 2020 — ग्राम विकास स्तर",
            "gu": "મિશન અંત્યોદય 2020 — ગામ વિકાસ સ્તર",
            "bn": "মিশন অন্ত্যোদয় ২০২০ — গ্রাম উন্নয়ন স্তর",
            "mr": "मिशन अंत्योदय 2020 — ग्राम विकास स्तर",
            "ta": "மிஷன் அந்த்யோதயா 2020 — கிராம வளர்ச்சி நிலை",
            "te": "మిషన్ అంత్యోదయ 2020 — గ్రామ అభివృద్ధి స్థాయి",
        },
        "fac_title": {
            "hi": "नज़दीकी सार्वजनिक सुविधाओं की दूरी (किमी)",
            "gu": "નજીકની જાહેર સુવિધાઓનું અંતર (કિમી)",
            "bn": "নিকটবর্তী সরকারি সুবিধার দূরত্ব (কিমি)",
            "mr": "जवळच्या सार्वजनिक सुविधांचे अंतर (किमी)",
            "ta": "அருகிலுள்ள பொது வசதிகளுக்கான தூரம் (கி.மீ)",
            "te": "సమీప ప్రభుత్వ సౌకర్యాల దూరం (కి.మీ)",
        },
        "liv_title": {
            "hi": "गाँव में पशुधन संख्या (20वीं पशुधन गणना)",
            "gu": "ગામની પશુધન વસ્તી (20મી પશુધન ગણતરી)",
            "bn": "গ্রামের পশুসম্পদ সংখ্যা (২০তম পশুগণনা)",
            "mr": "गावातील पशुधन संख्या (20 वी पशुगणना)",
            "ta": "கிராம கால்நடை எண்ணிக்கை (20வது கணக்கெடுப்பு)",
            "te": "గ్రామ పశుసంపద సంఖ్య (20వ గణన)",
        },
        "high": {"hi": "उच्च", "gu": "ઉચ્ચ", "bn": "উচ্চ", "mr": "उच्च", "ta": "உயர்", "te": "అధికం"},
        "medium": {"hi": "मध्यम", "gu": "મધ્યમ", "bn": "মধ্যম", "mr": "मध्यम", "ta": "நடுத்தர", "te": "మధ్యస్థం"},
        "low": {"hi": "निम्न", "gu": "નીચું", "bn": "নিম্ন", "mr": "कमी", "ta": "குறைந்த", "te": "తక్కువ"},
    }

    TERM_HI = {
        "institutionalization": "संस्थागत व्यवस्था",
        "social protection": "सामाजिक सुरक्षा",
        "civic infrastructure": "नागरिक बुनियादी ढाँचा",
        "financial inclusion": "वित्तीय समावेशन",
        "energy access": "ऊर्जा और बिजली",
        "road connectivity": "सड़क संपर्क",
        "housing quality": "आवास गुणवत्ता",
        "maternal child health": "मातृ एवं शिशु स्वास्थ्य",
        "water sanitation": "पेयजल एवं स्वच्छता",
        "agriculture": "कृषि",
        "livelihoods": "आजीविका",
        "employment": "रोज़गार",
        "education": "शिक्षा",
        "essential education": "बुनियादी शिक्षा (स्कूल)",
        "higher education": "उच्च शिक्षा",
        "primary health": "प्राथमिक स्वास्थ्य केंद्र",
        "community health": "सामुदायिक स्वास्थ्य",
        "banking access": "बैंक / वित्तीय केंद्र",
        "agri market": "कृषि मंडी",
        "food security": "खाद्य सुरक्षा / राशन",
        "cattle": "गाय-बैल",
        "buffalo": "भैंस",
        "goat": "बकरी",
        "sheep": "भेड़",
        "pig": "सूअर",
        "poultry": "मुर्गीपालन",
        "horses": "घोड़े",
        "donkeys": "गधे",
        "camels": "ऊँट",
    }

    STATES_NATIVE = {
        "andhra pradesh": {"hi": "आंध्र प्रदेश", "te": "ఆంధ్రప్రదేశ్", "ta": "ஆந்திரப் பிரதேசம்", "gu": "આંધ્ર પ્રદેશ", "bn": "অন্ধ্রপ্রদেশ", "mr": "आंध्र प्रदेश"},
        "arunachal pradesh": {"hi": "अरुणाचल प्रदेश", "bn": "অরুণাচল প্রদেশ", "gu": "અરુણાચલ પ્રદેશ", "mr": "अरुणाचल प्रदेश", "ta": "அருணாச்சலப் பிரதேசம்", "te": "అరుణాచల్ ప్రదేశ్"},
        "assam": {"hi": "असम", "bn": "আসাম", "gu": "આસામ", "mr": "आसाम", "ta": "அசாம்", "te": "అసోం"},
        "bihar": {"hi": "बिहार", "bn": "বিহার", "gu": "બિહાર", "mr": "बिहार", "ta": "பீகார்", "te": "బీహార్"},
        "chhattisgarh": {"hi": "छत्तीसगढ़", "bn": "ছত্তিশগড়", "gu": "છત્તીસગઢ", "mr": "छत्तीसगड", "ta": "சத்தீஸ்கர்", "te": "ఛత్తీస్‌గఢ్"},
        "delhi": {"hi": "दिल्ली", "bn": "দিল্লি", "gu": "દિલ્હી", "mr": "दिल्ली", "ta": "டெல்லி", "te": "ఢిల్లీ"},
        "goa": {"hi": "गोवा", "bn": "গোয়া", "gu": "ગોવા", "mr": "गोवा", "ta": "கோவா", "te": "గోవా"},
        "gujarat": {"hi": "गुजरात", "gu": "ગુજરાત", "bn": "গুজরাট", "mr": "गुजरात", "ta": "குஜராத்", "te": "గుజరాత్"},
        "haryana": {"hi": "हरियाणा", "gu": "હરિયાણા", "bn": "হরিয়ানা", "mr": "हरियाणा", "ta": "ஹரியானா", "te": "హర్యానా"},
        "himachal pradesh": {"hi": "हिमाचल प्रदेश", "gu": "હિમાચલ પ્રદેશ", "bn": "হিমাচল প্রদেশ", "mr": "हिमाचल प्रदेश", "ta": "இமாச்சலப் பிரதேசம்", "te": "హిమాచల్ ప్రదేశ్"},
        "jharkhand": {"hi": "झारखंड", "gu": "ઝારખંડ", "bn": "ঝাড়খণ্ড", "mr": "झारखंड", "ta": "ஜார்க்கண்ட்", "te": "జార్ఖండ్"},
        "karnataka": {"hi": "कर्नाटक", "gu": "કર્ણાટક", "bn": "কর্ণাটক", "mr": "कर्नाटक", "ta": "கர்நாடகா", "te": "కర్ణాటక"},
        "kerala": {"hi": "केरल", "gu": "કેરળ", "bn": "কেরালা", "mr": "केरळ", "ta": "கேரளா", "te": "కేరళ"},
        "madhya pradesh": {"hi": "मध्य प्रदेश", "gu": "મધ્ય પ્રદેશ", "bn": "মধ্যপ্রদেশ", "mr": "मध्य प्रदेश", "ta": "மத்தியப் பிரதேசம்", "te": "మధ్యప్రదేశ్"},
        "maharashtra": {"hi": "महाराष्ट्र", "mr": "महाराष्ट्र", "gu": "મહારાષ્ટ્ર", "bn": "মহারাষ্ট্র", "ta": "மகாராஷ்டிரா", "te": "మహారాష్ట్ర"},
        "manipur": {"hi": "मणिपुर", "gu": "મણિપુર", "bn": "মণিপুর", "mr": "मणिपूर", "ta": "மணிப்பூர்", "te": "మణిపూర్"},
        "meghalaya": {"hi": "मेघालय", "gu": "મેઘાલય", "bn": "মেঘালয়", "mr": "मेघालय", "ta": "மேகாலயா", "te": "మేఘాలయ"},
        "nagaland": {"hi": "नागालैंड", "gu": "નાગાલેન્ડ", "bn": "নাগাল্যান্ড", "mr": "नागालँड", "ta": "நாகாலாந்து", "te": "నాగాలాండ్"},
        "odisha": {"hi": "ओडिशा", "gu": "ઓડિશા", "bn": "ওড়িশা", "mr": "ओडिशा", "ta": "ஒடிசா", "te": "ఒడిశా"},
        "punjab": {"hi": "पंजाब", "gu": "પંજાબ", "bn": "পাঞ্জাব", "mr": "पंजाब", "ta": "பஞ்சாப்", "te": "పంజాబ్"},
        "rajasthan": {"hi": "राजस्थान", "gu": "રાજસ્થાન", "bn": "রাজস্থান", "mr": "राजस्थान", "ta": "ராஜஸ்தான்", "te": "రాజస్థాన్"},
        "tamil nadu": {"hi": "तमिलनाडु", "ta": "தமிழ்நாடு", "gu": "તમિલનાડુ", "bn": "তামিলনাড়ু", "mr": "तामिळनाडू", "te": "తమిళనాడు"},
        "telangana": {"hi": "तेलंगाना", "te": "తెలంగాణ", "gu": "તેલંગાણા", "bn": "তেলেঙ্গানা", "mr": "तेलंगणा", "ta": "தெலங்கானா"},
        "uttar pradesh": {"hi": "उत्तर प्रदेश", "gu": "ઉત્તર પ્રદેશ", "bn": "উত্তরপ্রদেশ", "mr": "उत्तर प्रदेश", "ta": "உத்தரப் பிரதேசம்", "te": "ఉత్తరప్రదేశ్"},
        "west bengal": {"hi": "पश्चिम बंगाल", "bn": "পশ্চিমবঙ্গ", "gu": "પશ્ચિમ બંગાળ", "mr": "पश्चिम बंगाल", "ta": "மேற்கு வங்காளம்", "te": "పశ్చిమ బెంగాల్"},
    }

    _SCRIPT_BASES = [
        (0x0900, 0x097F, 0x0900), (0x0980, 0x09FF, 0x0980), (0x0A00, 0x0A7F, 0x0A00),
        (0x0A80, 0x0AFF, 0x0A80), (0x0B00, 0x0B7F, 0x0B00), (0x0B80, 0x0BFF, 0x0B80),
        (0x0C00, 0x0C7F, 0x0C00), (0x0C80, 0x0CFF, 0x0C80), (0x0D00, 0x0D7F, 0x0D00),
    ]
    _DEV_INDEP = {0x05:"a",0x06:"aa",0x07:"i",0x08:"ee",0x09:"u",0x0A:"oo",0x0B:"ri",0x0E:"e",0x0F:"e",0x10:"ai",0x12:"o",0x13:"o",0x14:"au"}
    _DEV_CONS = {
        0x15:"k",0x16:"kh",0x17:"g",0x18:"gh",0x19:"ng",0x1A:"ch",0x1B:"chh",0x1C:"j",0x1D:"jh",0x1E:"ny",
        0x1F:"t",0x20:"th",0x21:"d",0x22:"dh",0x23:"n",0x24:"t",0x25:"th",0x26:"d",0x27:"dh",0x28:"n",0x29:"n",
        0x2A:"p",0x2B:"ph",0x2C:"b",0x2D:"bh",0x2E:"m",0x2F:"y",0x30:"r",0x31:"r",0x32:"l",0x33:"l",0x34:"l",
        0x35:"v",0x36:"sh",0x37:"sh",0x38:"s",0x39:"h",0x58:"q",0x59:"kh",0x5A:"g",0x5B:"z",0x5C:"d",0x5D:"dh",0x5E:"f",0x5F:"y",
    }
    _DEV_MATRA = {0x3E:"a",0x3F:"i",0x40:"i",0x41:"u",0x42:"u",0x43:"ri",0x46:"e",0x47:"e",0x48:"ai",0x4A:"o",0x4B:"o",0x4C:"au"}
    _WORD_HI = {
        "khurd":"खुर्द","kalan":"कलां","buzurg":"बुज़ुर्ग","pur":"पुर","pura":"पुरा","nagar":"नगर","ganj":"गंज",
        "garh":"गढ़","gaon":"गाँव","gram":"ग्राम","bazar":"बाज़ार","chak":"चक","tola":"टोला","dih":"डीह",
        "lucknow":"लखनऊ","kanpur":"कानपुर","dehat":"देहात","jamui":"जमुई","banka":"बांका","nalanda":"नालंदा",
        "hilsa":"हिलसा","masalia":"मसलिया","bela":"बेला","tharad":"थराद","abdasa":"अबड़ासा","bhadohi":"भदोही",
        "jaunpur":"जौनपुर","mirzapur":"मिर्ज़ापुर","fatehpur":"फतेहपुर","deoria":"देवरिया","basti":"बस्ती",
        "ballia":"बलिया","jhansi":"झाँसी","dumka":"दुमका","aurai":"औराई","mau":"मऊ","chitrakoot":"चित्रकूट",
    }
    _LAT_CONS = [
        ("chh","छ"),("kh","ख"),("gh","घ"),("ch","च"),("jh","झ"),("th","थ"),("dh","ध"),
        ("ph","फ"),("bh","भ"),("sh","श"),("ny","ञ"),("ng","ङ"),("ks","क्ष"),("gy","ज्ञ"),
        ("k","क"),("g","ग"),("c","क"),("j","ज"),("z","ज़"),("t","त"),("d","द"),("n","न"),
        ("p","प"),("f","फ़"),("b","ब"),("m","म"),("y","य"),("r","र"),("l","ल"),("v","व"),("w","व"),("s","स"),("h","ह"),("q","क"),("x","क्स"),
    ]
    _LAT_VOW_INIT = [("aa","आ"),("ai","ऐ"),("au","औ"),("ee","ई"),("oo","ऊ"),("ri","ऋ"),("a","अ"),("i","इ"),("u","उ"),("e","ए"),("o","ओ")]
    _LAT_VOW_MATRA = [("aa","ा"),("ai","ै"),("au","ौ"),("ee","ी"),("oo","ू"),("a",""),("i","ि"),("u","ु"),("e","े"),("o","ो")]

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
                c_str = _DEV_CONS[off]
                nxt = i + 1
                if nxt < n and ord(text[nxt]) - base == 0x3C:
                    nxt += 1
                if nxt < n:
                    noff = ord(text[nxt]) - base
                    if noff == 0x4D:
                        out.append(c_str); i = nxt + 1; continue
                    if noff in _DEV_MATRA:
                        out.append(c_str + _DEV_MATRA[noff]); i = nxt + 1; continue
                at_end = nxt >= n or not any(lo <= ord(text[nxt]) <= hi for lo, hi, _ in _SCRIPT_BASES)
                out.append(c_str if at_end else c_str + "a")
                i = nxt
            elif off in (0x01, 0x02):
                out.append("n"); i += 1
            elif off == 0x03:
                out.append("h"); i += 1
            else:
                i += 1
        return "".join(out)

    def _dev_to_script(dev: str, lang: str) -> str:
        if lang in ("hi", "mr"):
            return dev
        offsets = {"bn": 0x0080, "gu": 0x0180, "ta": 0x0280, "te": 0x0300}
        off = offsets.get(lang, 0)
        if not off:
            return dev
        ta_fold = {
            0x16:0x15,0x17:0x15,0x18:0x15,0x1B:0x1A,0x1D:0x1C,0x20:0x1F,0x21:0x1F,0x22:0x1F,
            0x25:0x24,0x26:0x24,0x27:0x24,0x2B:0x2A,0x2C:0x2A,0x2D:0x2A,0x36:0x38,0x02:0x29,0x01:0x29,0x3C:None,
            0x0B:0x07,0x43:0x3F,
        }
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
                        rel = {0x58:0x15,0x59:0x15,0x5A:0x15,0x5B:0x1C,0x5C:0x1F,0x5D:0x1F,0x5E:0x2A,0x5F:0x2F}.get(rel, 0x15)
                elif lang == "bn" and rel in bn_fold:
                    rel = bn_fold[rel]
                elif rel == 0x3C:
                    continue
                elif rel >= 0x58:
                    rel = {0x58:0x15,0x59:0x16,0x5A:0x17,0x5B:0x1C,0x5C:0x21,0x5D:0x22,0x5E:0x2B,0x5F:0x2F}.get(rel, rel)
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
            if i == 0 or not res or res[-1] in (" ", "-", "/"):
                hit_v = False
                for k, v in _LAT_VOW_INIT:
                    if wl.startswith(k, i):
                        res.append(v); i += len(k); hit_v = True; break
                if hit_v:
                    continue
            hit_c = False
            for k, c in _LAT_CONS:
                if wl.startswith(k, i):
                    i += len(k)
                    if k == "n" and i < n and wl[i] in "kgcjtdpb":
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
                    res.append(v); i += len(k); hit_v = True; break
            if not hit_v:
                res.append(wl[i]); i += 1
        return "".join(res)

    def latin_to_indic(text: str, lang: str = "hi") -> str:
        if lang == "en" or not text:
            return ""
        tl = text.strip().lower().replace("_", " ")
        if tl in STATES_NATIVE and lang in STATES_NATIVE[tl]:
            return STATES_NATIVE[tl][lang]
        if tl in _WORD_HI:
            return _dev_to_script(_WORD_HI[tl], lang)
        dev = " ".join(_word_to_dev(w) for w in tl.split())
        return _dev_to_script(dev, lang)

    def bi_place(name: str, lang: str) -> str:
        clean = name.replace("_", " ").strip().title()
        if lang == "en":
            return clean
        tr = latin_to_indic(clean, lang)
        return f"{clean} · {tr}" if tr and tr.lower() != clean.lower() else clean

    def bi_ui(key: str, en_text: str, lang: str) -> str:
        if lang == "en":
            return en_text
        tr = UI_DICT.get(key, {}).get(lang)
        return f"{en_text} · {tr}" if tr else en_text

    def bi_term(en_label: str, lang: str) -> str:
        if lang == "en":
            return en_label
        low = en_label.lower()
        for k, hi_v in TERM_HI.items():
            if k in low:
                return f"{en_label} · {_dev_to_script(hi_v, lang)}"
        return f"{en_label} · {latin_to_indic(en_label, lang)}"

    _INDIC_TO_EN = {}
    for _en_w, _hi_w in _WORD_HI.items():
        for _lg in ("hi", "gu", "bn", "mr", "ta", "te"):
            _INDIC_TO_EN[_dev_to_script(_hi_w, _lg)] = _en_w
    for _en_s, _mp in STATES_NATIVE.items():
        for _nat in _mp.values():
            _INDIC_TO_EN[_nat] = _en_s

    def phonetic_norm(text: str) -> str:
        raw = (text or "").strip()
        if raw in _INDIC_TO_EN:
            raw = _INDIC_TO_EN[raw]
        else:
            raw = " ".join(_INDIC_TO_EN.get(tok, tok) for tok in raw.split())
        s = indic_to_latin(raw).lower()
        s = re.sub(r"[^a-z0-9]+", " ", s).strip()
        for a, b in [
            ("chh", "@"), ("ch", "@"), ("kh", "k"), ("gh", "g"), ("jh", "j"), ("th", "t"), ("dh", "d"),
            ("ph", "f"), ("bh", "b"), ("sh", "s"), ("ck", "k"), ("q", "k"), ("c", "k"), ("@", "ch"),
            ("iya", "ia"), ("ow", "u"), ("au", "u"), ("ou", "u"), ("ee", "i"), ("ii", "i"), ("oo", "u"), ("uu", "u"),
            ("aa", "a"), ("v", "w"), ("z", "j"),
        ]:
            s = s.replace(a, b)
        return re.sub(r"(.)\1+", r"\1", s)

    def skel_norm(text: str) -> str:
        pk = phonetic_norm(text)
        return " ".join(w[0] + re.sub(r"[aeiou]", "", w[1:]) if len(w) > 1 else w for w in pk.split())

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
        qs, cs = skel_norm(qn), skel_norm(cn)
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
            t_sc = [max(0.45 * _damerau(q1, c1) + 0.25 * _ngram(q1, c1, 2) + 0.30 * _damerau(skel_norm(q1), skel_norm(c1)) for c1 in ct) for q1 in qt]
            if t_sc: base = max(base, (sum(t_sc) / len(t_sc)) * 0.96)
        return round(min(1.0, base), 4)

    return LANG_OPTIONS, bi_place, bi_term, bi_ui, fuzzy_score, indic_to_latin, latin_to_indic, phonetic_norm, skel_norm


@app.cell
def _(re, requests):
    # Fetch complete live index of all 600+ published CoRE Stack blocks across 24+ Indian states
    FALLBACK_BLOCKS = [
        ("bihar", "jamui", "jamui"),
        ("bihar", "banka", "banka"),
        ("bihar", "nalanda", "hilsa"),
        ("jharkhand", "dumka", "masalia"),
        ("uttar_pradesh", "lucknow", "lucknow"),
        ("uttar_pradesh", "bhadohi", "aurai"),
        ("uttar_pradesh", "jaunpur", "badlapur"),
        ("uttar_pradesh", "fatehpur", "binki"),
        ("gujarat", "dangs", "aahva"),
        ("rajasthan", "sirohi", "abu_road"),
        ("maharashtra", "amaravati", "achalpur"),
        ("tamil_nadu", "virudhunagar", "aruppukkottai"),
    ]
    blocks_catalog = []
    try:
        r_cat = requests.get("https://api.stac.core-stack.org/collections?limit=1000", timeout=20)
        r_cat.raise_for_status()
        for _c in r_cat.json().get("collections", []):
            _desc = _c.get("description") or ""
            _m = re.search(r"for\s+(.+?)\s+block\s+data\s+in\s+(.+?),\s+(.+)$", _desc, re.I)
            if _m:
                _th, _dt, _st = [x.strip().lower().replace(" ", "_") for x in (_m.group(1), _m.group(2), _m.group(3))]
                blocks_catalog.append((_st, _dt, _th))
    except Exception:
        pass
    if not blocks_catalog:
        blocks_catalog = list(FALLBACK_BLOCKS)
    blocks_catalog = sorted(set(blocks_catalog))
    catalog_tree = {}
    for _st, _dt, _th in blocks_catalog:
        catalog_tree.setdefault(_st, {}).setdefault(_dt, []).append(_th)
    return blocks_catalog, catalog_tree


@app.cell
def _(LANG_OPTIONS, mo):
    lang_picker = mo.ui.dropdown(
        options=LANG_OPTIONS,
        value="English + हिन्दी (Hindi)",
        label="Language · भाषा",
    )
    place_search = mo.ui.text(
        value="",
        placeholder="Type a village, block, or district in English or हिन्दी / Indian script (e.g. Bela, बेला, Lucknow, लखनऊ, Banka)...",
        label="Search Village, Block, or District · गाँव / प्रखंड / ज़िला खोजें",
        full_width=True,
    )
    return lang_picker, place_search


@app.cell
def _(bi_place, bi_ui, blocks_catalog, catalog_tree, lang_picker, mo, place_search, sys):
    lang = lang_picker.value
    is_wasm = sys.platform == "emscripten"
    is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    code_link = (
        ' <a href="./corestack_04_know_your_village.html" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (is_wasm and is_edit)
        else (
            ' <a href="./corestack_04_know_your_village_code.html" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>'
            if is_wasm
            else ""
        )
    )
    n_states = len(catalog_tree)
    n_blocks = len(blocks_catalog)
    mo.vstack(
        [
            mo.md(
                f"# {bi_ui('title', 'Know Your Village', lang)}\n"
                f"{bi_ui('subtitle', f'Explore public facilities, Mission Antyodaya development tiers, livestock, and maps across {n_blocks} published Indian blocks in {n_states} states.', lang)} {code_link}"
            ),
            mo.hstack([lang_picker, place_search], widths=[0.85, 2.2], align="end", wrap=True, gap=1),
        ],
        gap=0.5,
    )
    return (lang,)


@app.cell
def _(bi_place, bi_ui, catalog_tree, lang, mo):
    state_opts = {f"{bi_place(st, lang)} ({sum(len(v) for v in catalog_tree[st].values())} blocks)": st for st in sorted(catalog_tree.keys())}
    default_st_key = next((k for k, v in state_opts.items() if v == "bihar"), next(iter(state_opts.keys())))
    state_picker = mo.ui.dropdown(
        options=state_opts,
        value=default_st_key,
        label=f"1. {bi_ui('state', 'State', lang)}",
    )
    return (state_picker,)


@app.cell
def _(bi_place, bi_ui, catalog_tree, lang, mo, state_picker):
    sel_st = state_picker.value
    dists = sorted(catalog_tree.get(sel_st, {}).keys())
    dist_opts = {bi_place(dt, lang): dt for dt in dists}
    default_dt_key = next((k for k, v in dist_opts.items() if v == "jamui"), next(iter(dist_opts.keys())))
    district_picker = mo.ui.dropdown(
        options=dist_opts,
        value=default_dt_key,
        label=f"2. {bi_ui('district', 'District', lang)}",
    )
    return district_picker, sel_st


@app.cell
def _(bi_place, bi_ui, catalog_tree, district_picker, lang, mo, sel_st, state_picker):
    sel_dt = district_picker.value
    tehsils = sorted(catalog_tree.get(sel_st, {}).get(sel_dt, []))
    th_opts = {bi_place(th, lang): th for th in tehsils}
    default_th_key = next((k for k, v in th_opts.items() if v == "jamui"), next(iter(th_opts.keys())))
    block_picker = mo.ui.dropdown(
        options=th_opts,
        value=default_th_key,
        label=f"3. {bi_ui('block', 'Block / Tehsil', lang)}",
    )
    mo.hstack([state_picker, district_picker, block_picker], justify="start", wrap=True, gap=1)
    return block_picker, sel_dt


@app.cell
def _(
    bi_place,
    block_picker,
    blocks_catalog,
    catalog_tree,
    difflib,
    fuzzy_score,
    indic_to_latin,
    lang,
    pd,
    phonetic_norm,
    place_search,
    quote,
    re,
    requests,
    sel_dt,
    sel_st,
    skel_norm,
    urljoin,
):
    STAC_BASE = "https://spatio-temporal-asset-catalog.s3.ap-south-1.amazonaws.com/CorestackCatalogs_merged_collection/tehsil_wise/"
    query_raw = place_search.value.strip()
    query_lat = indic_to_latin(query_raw).strip()
    q_norm = phonetic_norm(query_raw)
    q_skel = skel_norm(query_raw)

    active_st, active_dt, active_th = sel_st, sel_dt, block_picker.value
    search_jump_note = None
    external_lookup = None
    direct_block_jump = False

    if query_raw and len(q_norm) >= 2:
        block_hits = []
        for _bst, _bdt, _bth in blocks_catalog:
            b_th_n, b_dt_n = phonetic_norm(_bth), phonetic_norm(_bdt)
            b_th_s, b_dt_s = skel_norm(_bth), skel_norm(_bdt)
            if q_norm == b_th_n:
                block_hits.append((0, _bst, _bdt, _bth))
            elif len(q_skel) >= 3 and q_skel == b_th_s and difflib.SequenceMatcher(None, q_norm, b_th_n).ratio() >= 0.60:
                block_hits.append((1, _bst, _bdt, _bth))
            elif q_norm == b_dt_n:
                block_hits.append((2, _bst, _bdt, _bth))
            elif len(q_skel) >= 3 and q_skel == b_dt_s and difflib.SequenceMatcher(None, q_norm, b_dt_n).ratio() >= 0.60:
                block_hits.append((3, _bst, _bdt, _bth))
            elif len(q_norm) >= 5 and (q_norm in b_th_n or q_norm in b_dt_n):
                block_hits.append((4, _bst, _bdt, _bth))
            elif len(q_norm) >= 4:
                _fth = fuzzy_score(query_raw, _bth)
                _fdt = fuzzy_score(query_raw, _bdt)
                if _fth >= 0.74:
                    block_hits.append((5 - _fth, _bst, _bdt, _bth))
                elif _fdt >= 0.76:
                    block_hits.append((6 - _fdt, _bst, _bdt, _bth))
        if block_hits:
            block_hits.sort()
            _, active_st, active_dt, active_th = block_hits[0]
            direct_block_jump = True
            search_jump_note = f"Matched published CoRE Stack block: **{bi_place(active_th, lang)}**, {bi_place(active_dt, lang)}, {bi_place(active_st, lang)}"

    def _fetch_block(st_k: str, dt_k: str, th_k: str):
        pfx = f"{st_k}_{dt_k}_{th_k}"
        c_url = urljoin(STAC_BASE, f"{st_k}/{dt_k}/{th_k}/")

        def _wfs(suffix: str, limit: int = 500):
            iname = f"{pfx}_{suffix}"
            r_m = requests.get(urljoin(c_url, f"{iname}/{iname}.json"), timeout=20)
            r_m.raise_for_status()
            href = (r_m.json().get("assets") or {}).get("data", {}).get("href", "")
            if not href:
                return {"features": []}
            sep = "&" if "?" in href else "?"
            w_url = href if "maxFeatures=" in href else f"{href}{sep}maxFeatures={limit}"
            r_w = requests.get(w_url, timeout=30)
            r_w.raise_for_status()
            return r_w.json()

        a_f, f_r, l_r = [], [], []
        live_ok = False
        try:
            a_gj = _wfs("antyodaya_2020_vector", 500)
            a_f = [f for f in a_gj.get("features", []) if isinstance(f, dict) and isinstance(f.get("properties"), dict)]
            if a_f:
                for suf, bucket in [("facilities_proximity_vector", f_r), ("livestocks_vector", l_r)]:
                    try:
                        gj_s = _wfs(suf, 500)
                        bucket.extend(
                            (f.get("properties") or {})
                            for f in gj_s.get("features", [])
                            if isinstance(f, dict) and isinstance(f.get("properties"), dict)
                        )
                    except Exception:
                        pass
                live_ok = True
        except Exception:
            pass
        return a_f, f_r, l_r, live_ok

    def _index_villages(a_f, f_r, do_match: bool):
        f_df = pd.DataFrame(f_r)
        f_vids = set(f_df["village_id"].dropna().astype(str)) if (not f_df.empty and "village_id" in f_df.columns) else set()
        v_map, m_lbls, p_lbls, u_lbls = {}, [], [], []
        for idx, feat_item in enumerate(a_f):
            p = feat_item.get("properties") or {}
            raw_vid = p.get("village_id")
            has_vid = raw_vid is not None and str(raw_vid).strip() != "" and str(raw_vid).strip().lower() != "none"
            v_id_s = str(raw_vid).strip() if has_vid else f"idx_{idx}"
            vname = str(p.get("village_name") or f"Village {v_id_s}").strip()
            n_tiers = sum(1 for k, v in p.items() if k.endswith("_cat_cluster") and v is not None and str(v).strip() != "")
            has_rich = has_vid and (n_tiers > 0 or v_id_s in f_vids)
            v_bi = bi_place(vname, lang)
            base_label = f"{v_bi} ({v_id_s})" if has_vid else f"{v_bi} [no census ID #{idx}]"
            label = base_label if base_label not in v_map else f"{base_label} · #{idx}"
            v_map[label] = (v_id_s, feat_item, idx, vname)
            is_q_match = False
            if do_match and query_raw:
                vn_norm, vn_skel = phonetic_norm(vname), skel_norm(vname)
                if (
                    (q_norm and (q_norm in vn_norm or vn_norm in q_norm))
                    or (q_skel and q_skel == vn_skel)
                    or (query_raw == v_id_s)
                    or (len(q_norm) >= 4 and fuzzy_score(query_raw, vname) >= 0.68)
                ):
                    is_q_match = True
            if is_q_match:
                m_lbls.append(label)
            elif has_rich:
                p_lbls.append(label)
            else:
                u_lbls.append(label)
        return f_df, v_map, m_lbls, p_lbls, u_lbls

    def _lookup_india_place(q_orig: str, q_latin: str):
        # 1. Exact OpenStreetMap Nominatim India search
        for q_try in [q_orig, q_latin]:
            if not q_try or len(q_try) < 2:
                continue
            try:
                r_osm = requests.get(
                    f"https://nominatim.openstreetmap.org/search?q={quote(q_try)}&countrycodes=in&format=json&addressdetails=1&limit=3",
                    timeout=8,
                )
                if r_osm.status_code == 200 and r_osm.json():
                    h0 = r_osm.json()[0]
                    ad = h0.get("address") or {}
                    return {
                        "display_name": h0.get("display_name"),
                        "state": ad.get("state"),
                        "district": ad.get("state_district") or ad.get("county") or ad.get("city"),
                        "tehsil": ad.get("county") or ad.get("suburb") or ad.get("town") or ad.get("city"),
                        "postcode": ad.get("postcode"),
                    }
            except Exception:
                pass
        # 2. Fuzzy India place lookup via Photon (handles rural spelling variants and suffixes like Khurd / Kalan)
        _SUFFIXES = {"khurd", "kalan", "buzurg", "patti", "chak", "majra", "tola", "dih", "gaon", "gram", "village"}
        lat_tokens = [t for t in re.findall(r"[a-z]+", (q_latin or q_orig).lower()) if len(t) >= 2]
        core_tokens = [t for t in lat_tokens if t not in _SUFFIXES] or lat_tokens
        core_q = " ".join(core_tokens[:2]).strip()
        core_skel = skel_norm(core_tokens[0]) if core_tokens else ""
        if core_q and len(core_skel) >= 3:
            try:
                r_ph = requests.get(f"https://photon.komoot.io/api/?q={quote(core_q + ' india')}&limit=6", timeout=8)
                if r_ph.status_code == 200:
                    best_hit, best_sc = None, 0.0
                    for feat in r_ph.json().get("features", []):
                        pr = feat.get("properties") or {}
                        if str(pr.get("countrycode") or "").upper() != "IN":
                            continue
                        nm = str(pr.get("name") or "")
                        cand_words = re.findall(r"[a-z]+", nm.lower())
                        sc = max((difflib.SequenceMatcher(None, core_skel, skel_norm(w)).ratio() for w in cand_words if len(w) >= 3), default=0.0)
                        if sc > best_sc:
                            best_sc, best_hit = sc, pr
                    if best_hit and best_sc >= 0.65:
                        parts = [
                            best_hit.get("name"),
                            best_hit.get("city") or best_hit.get("county"),
                            best_hit.get("state"),
                            f"PIN {best_hit['postcode']}" if best_hit.get("postcode") else None,
                            "India",
                        ]
                        disp = ", ".join(dict.fromkeys(str(p) for p in parts if p))
                        return {
                            "display_name": disp,
                            "state": best_hit.get("state"),
                            "district": best_hit.get("county") or best_hit.get("city"),
                            "tehsil": best_hit.get("city") or best_hit.get("county"),
                            "postcode": best_hit.get("postcode"),
                        }
            except Exception:
                pass
        return None

    ant_feats, fac_rows, live_rows, data_is_live = _fetch_block(active_st, active_dt, active_th)
    data_status = (
        f"Live CoRE Stack data · {bi_place(active_th, lang)}, {bi_place(active_dt, lang)}, {bi_place(active_st, lang)} ({len(ant_feats)} village polygons)"
        if data_is_live
        else "Showing sample village dataset"
    )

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
                    "geometry": {"type": "Polygon", "coordinates": [[[x0, y0], [x0 + 0.025, y0], [x0 + 0.025, y0 + 0.022], [x0, y0 + 0.022], [x0, y0]]]},
                }
            )
            fac_rows.append({"village_id": v_code, "village_name": vname, "l2_essential_education_distance_km": d_ed, "l2_primary_health_distance_km": d_hl, "l2_banking_access_distance_km": d_fn, "l2_agri_market_distance_km": d_ag})
            live_rows.append({"village_id": v_code, "village_name": vname, "all_livestock_total": all_l, "cattle_total": cat_t, "buffalo_total": buf_t, "goat_total": goa_t})

    fac_df, villages_by_key, matched_labels, populated_labels, uncoded_labels = _index_villages(
        ant_feats, fac_rows, do_match=not direct_block_jump
    )
    live_df = pd.DataFrame(live_rows)

    # If searched village wasn't in the selected block, locate it across India via OpenStreetMap / Photon:
    # if its district or tehsil IS published on CoRE Stack, auto-jump straight there; otherwise guide clearly!
    if query_raw and not matched_labels and not direct_block_jump:
        geo_hit = _lookup_india_place(query_raw, query_lat)
        jumped_via_geo = False
        if geo_hit and geo_hit.get("state"):
            g_st_key = geo_hit["state"].strip().lower().replace(" ", "_")
            if g_st_key in catalog_tree:
                geo_terms = [
                    phonetic_norm(x)
                    for x in [geo_hit.get("tehsil") or "", geo_hit.get("district") or ""]
                    if x and len(phonetic_norm(x)) >= 3
                ]
                geo_cand = []
                for dt_k, th_list in catalog_tree[g_st_key].items():
                    dt_n = phonetic_norm(dt_k)
                    for th_k in th_list:
                        th_n = phonetic_norm(th_k)
                        if any(gt == th_n for gt in geo_terms):
                            geo_cand.append((0, g_st_key, dt_k, th_k))
                        elif any(gt == dt_n or (len(gt) >= 4 and (gt in dt_n or dt_n in gt)) for gt in geo_terms):
                            geo_cand.append((1, g_st_key, dt_k, th_k))
                if geo_cand:
                    geo_cand.sort()
                    _, active_st, active_dt, active_th = geo_cand[0]
                    ant2, fac2, live2, live_ok2 = _fetch_block(active_st, active_dt, active_th)
                    if ant2:
                        ant_feats, fac_rows, live_rows, data_is_live = ant2, fac2, live2, live_ok2
                        data_status = f"Live CoRE Stack data · {bi_place(active_th, lang)}, {bi_place(active_dt, lang)}, {bi_place(active_st, lang)} ({len(ant_feats)} village polygons)"
                        fac_df, villages_by_key, matched_labels, populated_labels, uncoded_labels = _index_villages(
                            ant_feats, fac_rows, do_match=True
                        )
                        live_df = pd.DataFrame(live_rows)
                        jumped_via_geo = True
                        search_jump_note = (
                            f"Located **{bi_place(query_lat or query_raw, lang)}** in **{bi_place(active_dt, lang)}, {bi_place(active_st, lang)}** "
                            f"— switched to published CoRE Stack block **{bi_place(active_th, lang)}**"
                        )
        if not jumped_via_geo:
            external_lookup = {
                "query": query_raw,
                "query_bi": bi_place(query_lat or query_raw, lang),
                "osm_name": geo_hit.get("display_name") if geo_hit else None,
                "osm_state": geo_hit.get("state") if geo_hit else None,
                "osm_district": geo_hit.get("district") if geo_hit else None,
                "osm_tehsil": geo_hit.get("tehsil") if geo_hit else None,
                "state_published_districts": sorted(catalog_tree.get(active_st, {}).keys()),
            }

    ordered_labels = sorted(matched_labels) + sorted(populated_labels) + sorted(uncoded_labels)
    return (
        active_dt,
        active_st,
        active_th,
        ant_feats,
        data_is_live,
        data_status,
        external_lookup,
        fac_df,
        live_df,
        matched_labels,
        ordered_labels,
        search_jump_note,
        villages_by_key,
    )


@app.cell
def _(bi_ui, lang, matched_labels, mo, ordered_labels):
    lbl_prefix = f"4. {bi_ui('village', 'Choose Village', lang)}"
    if matched_labels:
        lbl_prefix = f"4. {bi_ui('village', 'Matching Villages Found', lang)} ({len(matched_labels)})"
    village_picker = mo.ui.dropdown(
        options=ordered_labels,
        value=ordered_labels[0],
        label=lbl_prefix,
        full_width=True,
    )
    village_picker
    return (village_picker,)


@app.cell
def _(
    PolyCollection,
    active_st,
    ant_feats,
    bi_place,
    bi_term,
    bi_ui,
    blocks_catalog,
    catalog_tree,
    data_is_live,
    data_status,
    external_lookup,
    fac_df,
    json,
    lang,
    live_df,
    mo,
    np,
    pd,
    plt,
    search_jump_note,
    village_picker,
    villages_by_key,
):
    plt.close("all")

    sel_label = village_picker.value
    vid, v_feat, v_feat_idx, raw_vname = villages_by_key.get(sel_label) or next(iter(villages_by_key.values()))
    v_props = v_feat.get("properties") or {}

    def _tr_tier(val_s: str) -> str:
        low = val_s.strip().lower()
        if low in ("high", "medium", "low"):
            return bi_ui(low, val_s.strip().title(), lang)
        return val_s

    cluster_rows = [
        {
            "Dimension · विषय": bi_term(k.replace("_cat_cluster", "").replace("_", " ").title(), lang),
            "Tier · स्तर": _tr_tier(str(v)),
        }
        for k, v in v_props.items()
        if k.endswith("_cat_cluster") and v is not None and str(v).strip() != ""
    ]
    cluster_df = pd.DataFrame(cluster_rows)

    def _match_village(df):
        if df.empty:
            return pd.DataFrame()
        if "village_id" in df.columns and not vid.startswith("idx_"):
            m = df[df["village_id"].astype(str) == vid]
            if not m.empty:
                return m
        if "index" in df.columns and v_props.get("index") is not None:
            m = df[df["index"] == v_props.get("index")]
            if not m.empty:
                return m
        return pd.DataFrame()

    f_match = _match_village(fac_df)
    dist_items = []
    if not f_match.empty:
        fr = f_match.iloc[0]
        l2_items, l3_items = [], []
        for k, v in fr.items():
            if k.endswith("_distance_km"):
                val = pd.to_numeric(v, errors="coerce")
                if pd.notna(val) and np.isfinite(float(val)):
                    lbl = k.replace("l2_", "").replace("l3_", "").replace("_distance_km", "").replace("_", " ").title()
                    (l2_items if k.startswith("l2_") else l3_items).append((lbl, float(val)))
        dist_items = sorted(l2_items or l3_items, key=lambda x: x[1])

    l_match = _match_village(live_df)
    liv_items = []
    if not l_match.empty:
        lr = l_match.iloc[0]
        for k, v in lr.items():
            if k.endswith("_total") and k not in ("all_livestock_total", "large_animals_total", "small_animals_total"):
                val = pd.to_numeric(v, errors="coerce")
                if pd.notna(val) and np.isfinite(float(val)) and float(val) > 0:
                    liv_items.append((k.replace("_total", "").replace("_", " ").title(), float(val)))
    liv_items.sort(key=lambda x: -x[1])

    # Keep Matplotlib axes labels in clean ASCII English (Pyodide DejaVu Sans has no Indic glyphs);
    # display rich side-by-side Indian translations in the tables and cards below.
    fig_prof, (axf, axl) = plt.subplots(1, 2, figsize=(10.5, 3.8))
    if dist_items:
        axf.barh([x[0] for x in dist_items[:10]], [x[1] for x in dist_items[:10]], color="#0ea5e9")
        axf.set_xlabel("Distance to nearest facility (km)")
        axf.set_title(f"Nearest Public Facilities ({raw_vname})")
    else:
        axf.text(0.5, 0.5, "No facility distance rows for this polygon", ha="center", va="center")
        axf.set_axis_off()

    if liv_items:
        axl.barh([x[0] for x in liv_items[:8]], [x[1] for x in liv_items[:8]], color="#10b981")
        axl.set_xlabel("Headcount (20th Livestock Census)")
        axl.set_title(f"Livestock Composition ({raw_vname})")
    else:
        axl.text(0.5, 0.5, "No livestock rows for this polygon", ha="center", va="center")
        axl.set_axis_off()
    fig_prof.tight_layout()

    def _rings(geom):
        if not geom:
            return []
        coords = geom.get("coordinates") or []
        if geom.get("type") == "Polygon":
            return [coords[0]] if coords else []
        if geom.get("type") == "MultiPolygon":
            return [p[0] for p in coords if p]
        return []

    polys, fcols, ecols = [], [], []
    xs_all, ys_all = [], []
    for idx_f, f in enumerate(ant_feats):
        fp = f.get("properties") or {}
        is_sel = (idx_f == v_feat_idx) or (not vid.startswith("idx_") and str(fp.get("village_id", "")) == vid)
        for r in _rings(f.get("geometry")):
            if len(r) >= 3:
                arr = np.asarray(r, dtype=float)[:, :2]
                polys.append(arr)
                fcols.append("#f59e0b" if is_sel else "#e2e8f0")
                ecols.append("#0f172a" if is_sel else "#94a3b8")
                xs_all.extend(arr[:, 0])
                ys_all.extend(arr[:, 1])

    fig_vmap, axm = plt.subplots(figsize=(7.2, 4.5))
    if polys and xs_all and ys_all:
        axm.add_collection(PolyCollection(polys, facecolors=fcols, edgecolors=ecols, linewidths=0.75, alpha=0.88))
        axm.set_xlim(min(xs_all), max(xs_all))
        axm.set_ylim(min(ys_all), max(ys_all))
        axm.set_aspect("equal")
    axm.set_title(f"Village Boundary Context: {raw_vname}")
    axm.set_axis_off()
    fig_vmap.tight_layout()

    geojson_bytes = json.dumps({"type": "FeatureCollection", "features": [v_feat]}, indent=2).encode("utf-8")

    blocks = []
    if search_jump_note:
        blocks.append(mo.callout(mo.md(search_jump_note), kind="success"))

    if external_lookup:
        q_bi = external_lookup["query_bi"]
        osm_line = ""
        det_st_key = None
        if external_lookup["osm_name"]:
            osm_line = f"\n- **Place located in India · स्थान पहचान:** `{external_lookup['osm_name']}`"
            if external_lookup["osm_state"]:
                cand_st = external_lookup["osm_state"].strip().lower().replace(" ", "_")
                if cand_st in catalog_tree:
                    det_st_key = cand_st
        st_for_list = det_st_key or active_st
        pub_dists = sorted(catalog_tree.get(st_for_list, {}).keys())
        dist_preview = ", ".join(bi_place(d, lang) for d in pub_dists[:12]) + ("…" if len(pub_dists) > 12 else "")
        _INDIC_EXPLAIN = {
            "hi": f"\n\n**हिन्दी में समझें:** **`{q_bi}`** का प्रखंड अभी CoRE Stack के **{len(blocks_catalog)} प्रकाशित प्रखंडों ({len(catalog_tree)} राज्यों)** में शामिल नहीं है। ऊपर दिए गए **1. राज्य → 2. ज़िला → 3. प्रखंड** से उपलब्ध प्रखंड चुनें (या किसी प्रकाशित ज़िले का नाम लिखें), अथवा नया प्रखंड जोड़ने के लिए [core-stack.org](https://core-stack.org) पर अनुरोध करें।",
            "gu": f"\n\n**ગુજરાતીમાં સમજો:** **`{q_bi}`** નો તાલુકો/બ્લોક હાલ CoRE Stack ના **{len(blocks_catalog)} પ્રકાશિત બ્લોક્સ ({len(catalog_tree)} રાજ્યો)** માં ઉપલબ્ધ નથી. ઉપરથી **1. રાજ્ય → 2. જિલ્લો → 3. તાલુકો** પસંદ કરો અથવા [core-stack.org](https://core-stack.org) પર વિનંતી કરો.",
            "bn": f"\n\n**বাংলায় বুঝুন:** **`{q_bi}`**-এর ব্লক এখনও CoRE Stack-এর **{len(blocks_catalog)}টি প্রকাশিত ব্লক ({len(catalog_tree)}টি রাজ্য)**-এর তালিকায় নেই। উপরের **1. রাজ্য → 2. জেলা → 3. ব্লক** থেকে উপলব্ধ ব্লক বেছে নিন অথবা [core-stack.org](https://core-stack.org)-এ অনুরোধ করুন।",
            "mr": f"\n\n**मराठीत समजून घ्या:** **`{q_bi}`** चा तालुका/गट सध्या CoRE Stack च्या **{len(blocks_catalog)} प्रकाशित गटांमध्ये ({len(catalog_tree)} राज्ये)** समाविष्ट नाही. वरील **1. राज्य → 2. जिल्हा → 3. तालुका** मधून उपलब्ध गट निवडा किंवा [core-stack.org](https://core-stack.org) वर विनंती करा.",
            "ta": f"\n\n**தமிழில்:** **`{q_bi}`** பகுதி இன்னும் CoRE Stack-இன் **{len(blocks_catalog)} வெளியிடப்பட்ட ஒன்றியங்களில் ({len(catalog_tree)} மாநிலங்கள்)** சேர்க்கப்படவில்லை. மேலே உள்ள **1. மாநிலம் → 2. மாவட்டம் → 3. ஒன்றியம்** வழியாகத் தேர்ந்தெடுக்கவும் அல்லது [core-stack.org](https://core-stack.org) இல் கோரிக்கை விடவும்.",
            "te": f"\n\n**తెలుగులో:** **`{q_bi}`** మండలం ఇంకా CoRE Stack యొక్క **{len(blocks_catalog)} ప్రచురిత బ్లాక్‌లలో ({len(catalog_tree)} రాష్ట్రాలు)** చేర్చబడలేదు. పైన **1. రాష్ట్రం → 2. జిల్లా → 3. మండలం** ఎంచుకోండి లేదా [core-stack.org](https://core-stack.org) లో అభ్యర్థించండి.",
        }
        indic_explain = _INDIC_EXPLAIN.get(lang, "")
        blocks.append(
            mo.callout(
                mo.md(
                    f"### Village / Place Not Yet in Selected Block: `{q_bi}`\n"
                    f"- **Why:** CoRE Stack currently publishes open village-level datasets for **{len(blocks_catalog)} blocks across {len(catalog_tree)} Indian states** — not every block in India is published yet.{osm_line}\n"
                    f"- **Published districts in {bi_place(st_for_list, lang)} ({len(pub_dists)}):** {dist_preview}\n"
                    f"- **What you can do:** Type any published district/block name above (or choose **1. State → 2. District → 3. Block**) to inspect live village data, or request a new block at [core-stack.org](https://core-stack.org).{indic_explain}\n\n"
                    f"*Reference block shown below is currently selected above — it is not `{q_bi}`.*"
                ),
                kind="warn",
            )
        )

    blocks.append(
        mo.callout(
            mo.md(
                f"**{data_status}**\n\n"
                f"**{bi_ui('village', 'Selected Village', lang)}:** `{sel_label}` · "
                f"Mission Antyodaya dimensions: `{len(cluster_df)}` · "
                f"Facility metrics: `{len(dist_items)}` · Livestock groups: `{len(liv_items)}`"
            ),
            kind="success" if data_is_live else "warn",
        )
    )
    blocks.append(fig_prof)

    # Bilingual side-by-side summary tables for Facilities & Livestock
    fac_df_bi = pd.DataFrame(
        [{"Facility · सुविधा": bi_term(nm, lang), "Distance (km) · दूरी": round(km, 2)} for nm, km in dist_items[:12]]
    )
    liv_df_bi = pd.DataFrame(
        [{"Livestock · पशुधन": bi_term(nm, lang), "Headcount · संख्या": int(round(cnt))} for nm, cnt in liv_items[:10]]
    )
    blocks.append(
        mo.hstack(
            [
                mo.vstack([mo.md(f"### {bi_ui('fac_title', 'Public Facility Proximity', lang)}"), mo.ui.table(fac_df_bi, selection=None) if not fac_df_bi.empty else mo.md("No facility distances recorded.")]),
                mo.vstack([mo.md(f"### {bi_ui('liv_title', 'Village Livestock Census', lang)}"), mo.ui.table(liv_df_bi, selection=None) if not liv_df_bi.empty else mo.md("No livestock data recorded.")]),
            ],
            widths=[1.15, 1.0],
            gap=1,
            wrap=True,
        )
    )

    blocks.append(
        mo.hstack(
            [
                fig_vmap,
                mo.vstack(
                    [
                        mo.md(f"### {bi_ui('survey_title', 'Mission Antyodaya 2020 Tiers', lang)}"),
                        mo.ui.table(cluster_df, selection=None) if not cluster_df.empty else mo.md("No thematic tiers recorded for this polygon."),
                        mo.download(
                            data=geojson_bytes,
                            filename=f"village_{vid}_boundary.geojson",
                            mimetype="application/geo+json",
                            label="Download Village Boundary (.geojson)",
                        ),
                    ]
                ),
            ],
            widths=[1.05, 1.15],
            gap=1,
            wrap=True,
        )
    )
    mo.vstack(blocks, gap=0.9)


if __name__ == "__main__":
    app.run()
