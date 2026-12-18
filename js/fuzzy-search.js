/**
 * Shared bilingual Indic-script + typo-tolerant fuzzy search engine.
 *
 * Mirrors CoRE Stack's Python fuzzy_score (9-script Indic transliteration,
 * Indian phonetic normalization, consonant skeleton, Damerau-Levenshtein
 * transposition similarity, and character bigram overlap) with fast-path
 * exact/prefix checks for responsive client-side filtering across places,
 * states, CoRE Stack blocks, portfolio works, essays, books, and courses.
 */

const SCRIPT_BASES = [
  [0x0900, 0x097f, 0x0900], // Devanagari (Hindi / Marathi)
  [0x0980, 0x09ff, 0x0980], // Bengali / Assamese
  [0x0a00, 0x0a7f, 0x0a00], // Gurmukhi
  [0x0a80, 0x0aff, 0x0a80], // Gujarati
  [0x0b00, 0x0b7f, 0x0b00], // Odia
  [0x0b80, 0x0bff, 0x0b80], // Tamil
  [0x0c00, 0x0c7f, 0x0c00], // Telugu
  [0x0c80, 0x0cff, 0x0c80], // Kannada
  [0x0d00, 0x0d7f, 0x0d00], // Malayalam
];

const DEV_INDEP = {
  0x05: "a", 0x06: "aa", 0x07: "i", 0x08: "ee", 0x09: "u", 0x0a: "oo",
  0x0b: "ri", 0x0e: "e", 0x0f: "e", 0x10: "ai", 0x12: "o", 0x13: "o", 0x14: "au",
};

const DEV_CONS = {
  0x15: "k", 0x16: "kh", 0x17: "g", 0x18: "gh", 0x19: "ng",
  0x1a: "ch", 0x1b: "chh", 0x1c: "j", 0x1d: "jh", 0x1e: "ny",
  0x1f: "t", 0x20: "th", 0x21: "d", 0x22: "dh", 0x23: "n",
  0x24: "t", 0x25: "th", 0x26: "d", 0x27: "dh", 0x28: "n", 0x29: "n",
  0x2a: "p", 0x2b: "ph", 0x2c: "b", 0x2d: "bh", 0x2e: "m",
  0x2f: "y", 0x30: "r", 0x31: "r", 0x32: "l", 0x33: "l", 0x34: "l",
  0x35: "v", 0x36: "sh", 0x37: "sh", 0x38: "s", 0x39: "h",
  0x58: "q", 0x59: "kh", 0x5a: "g", 0x5b: "z", 0x5c: "d", 0x5d: "dh", 0x5e: "f", 0x5f: "y",
};

const DEV_MATRA = {
  0x3e: "a", 0x3f: "i", 0x40: "i", 0x41: "u", 0x42: "u", 0x43: "ri",
  0x46: "e", 0x47: "e", 0x48: "ai", 0x4a: "o", 0x4b: "o", 0x4c: "au",
};

const INDIC_ALIASES = {
  lakhnau: "lucknow",
  lakhnow: "lucknow",
  "लखनऊ": "lucknow",
  "बिहार": "bihar",
  "ब बिहार": "bihar",
  "બિહાર": "bihar",
  "বিহার": "bihar",
  "பீகார்": "bihar",
  "బీహార్": "bihar",
  "गुजरात": "gujarat",
  "ગુજરાત": "gujarat",
  "গুজরাট": "gujarat",
  "குஜராத்": "gujarat",
  "గుజరాత్": "gujarat",
  "हिमाचल": "himachal",
  "हिमाचल प्रदेश": "himachal pradesh",
  "હિમાચલ પ્રદેશ": "himachal pradesh",
  "হিমাচল প্রদেশ": "himachal pradesh",
  "இமாச்சலப் பிரதேசம்": "himachal pradesh",
  "హిమాచల్ ప్రదేశ్": "himachal pradesh",
  "केरल": "kerala",
  "કેરળ": "kerala",
  "কেরালা": "kerala",
  "கேரளா": "kerala",
  "కేరళ": "kerala",
  "महाराष्ट्र": "maharashtra",
  "મહારાષ્ટ્ર": "maharashtra",
  "মহারাষ্ট্র": "maharashtra",
  "மகாராஷ்டிரா": "maharashtra",
  "మహారాష్ట్ర": "maharashtra",
  "तमिलनाडु": "tamil nadu",
  "તમિલનાડુ": "tamil nadu",
  "তামিলনাড়ু": "tamil nadu",
  "தமிழ்நாடு": "tamil nadu",
  "తమిళనాడు": "tamil nadu",
  "उत्तर प्रदेश": "uttar pradesh",
  "ઉત્તર પ્રદેશ": "uttar pradesh",
  "উত্তরপ্রদেশ": "uttar pradesh",
  "पश्चिम बंगाल": "west bengal",
  "પશ્ચિમ બંગાળ": "west bengal",
  "পশ্চিমবঙ্গ": "west bengal",
  "झारखंड": "jharkhand",
  "ઝારખંડ": "jharkhand",
  "ঝাড়খণ্ড": "jharkhand",
  "मध्य प्रदेश": "madhya pradesh",
  "राजस्थान": "rajasthan",
  "ओडिशा": "odisha",
  "कर्नाटक": "karnataka",
  "आंध्र प्रदेश": "andhra pradesh",
  "तेलंगाना": "telangana",
  "छत्तीसगढ़": "chhattisgarh",
  "असम": "assam",
  "पंजाब": "punjab",
  "हरियाणा": "haryana",
  "जमुई": "jamui",
  "बांका": "banka",
  "हिलसा": "hilsa",
  "नालंदा": "nalanda",
  "मसलिया": "masalia",
  "दुमका": "dumka",
  "झाँसी": "jhansi",
  "झांसी": "jhansi",
  "न्याय": "nyay",
  "अंत्योदय": "antyodaya",
  "गाँव": "village",
  "तालाब": "waterbodies",
};

const PHONETIC_RULES = [
  ["chh", "@"], ["ch", "@"], ["kh", "k"], ["gh", "g"], ["jh", "j"],
  ["th", "t"], ["dh", "d"], ["ph", "f"], ["bh", "b"], ["sh", "s"],
  ["ck", "k"], ["q", "k"], ["c", "k"], ["@", "ch"],
  ["iya", "ia"], ["ow", "u"], ["au", "u"], ["ou", "u"],
  ["ee", "i"], ["ii", "i"], ["oo", "u"], ["uu", "u"], ["aa", "a"],
  ["v", "w"], ["z", "j"],
];

function scriptBaseFor(cp) {
  for (let i = 0; i < SCRIPT_BASES.length; i += 1) {
    const [lo, hi, base] = SCRIPT_BASES[i];
    if (cp >= lo && cp <= hi) return base;
  }
  return null;
}

export function indicToLatin(text) {
  const s = String(text ?? "");
  let out = "";
  const n = s.length;
  for (let i = 0; i < n; ) {
    const cp = s.charCodeAt(i);
    const base = scriptBaseFor(cp);
    if (base === null) {
      out += s[i];
      i += 1;
      continue;
    }
    const off = cp - base;
    if (off >= 0x66 && off <= 0x6f) {
      out += String(off - 0x66);
      i += 1;
    } else if (DEV_INDEP[off]) {
      out += DEV_INDEP[off];
      i += 1;
    } else if (DEV_CONS[off]) {
      const cStr = DEV_CONS[off];
      let nxt = i + 1;
      if (nxt < n && s.charCodeAt(nxt) - base === 0x3c) nxt += 1;
      if (nxt < n) {
        const noff = s.charCodeAt(nxt) - base;
        if (noff === 0x4d) {
          out += cStr;
          i = nxt + 1;
          continue;
        }
        if (DEV_MATRA[noff]) {
          out += cStr + DEV_MATRA[noff];
          i = nxt + 1;
          continue;
        }
      }
      const atEnd = nxt >= n || scriptBaseFor(s.charCodeAt(nxt)) === null;
      out += atEnd ? cStr : `${cStr}a`;
      i = nxt;
    } else if (off === 0x01 || off === 0x02) {
      out += "n";
      i += 1;
    } else {
      i += 1;
    }
  }
  return out;
}

export function normalizeLatin(text) {
  let raw = String(text ?? "").trim();
  if (!raw) return "";
  const lowerRaw = raw.toLowerCase();
  if (INDIC_ALIASES[lowerRaw]) {
    raw = INDIC_ALIASES[lowerRaw];
  } else if (INDIC_ALIASES[raw]) {
    raw = INDIC_ALIASES[raw];
  } else {
    raw = raw
      .split(/\s+/)
      .map((tok) => INDIC_ALIASES[tok] || INDIC_ALIASES[tok.toLowerCase()] || tok)
      .join(" ");
  }
  return indicToLatin(raw)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9#]+/g, " ")
    .trim();
}

export function phoneticNorm(text) {
  let s = normalizeLatin(text).replace(/#/g, "");
  if (!s) return "";
  for (let i = 0; i < PHONETIC_RULES.length; i += 1) {
    s = s.replaceAll(PHONETIC_RULES[i][0], PHONETIC_RULES[i][1]);
  }
  return s.replace(/(.)\1+/g, "$1").trim();
}

export function consonantSkeleton(s) {
  return String(s ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 1 ? w[0] + w.slice(1).replace(/[aeiou]/g, "") : w))
    .join(" ");
}

export function damerauSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const la = a.length;
  const lb = b.length;
  const maxLen = Math.max(la, lb);
  const d = Array.from({ length: la + 1 }, () => new Uint16Array(lb + 1));
  for (let i = 0; i <= la; i += 1) d[i][0] = i;
  for (let j = 0; j <= lb; j += 1) d[0][j] = j;
  for (let i = 1; i <= la; i += 1) {
    for (let j = 1; j <= lb; j += 1) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let val = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (
        i > 1 &&
        j > 1 &&
        a.charCodeAt(i - 1) === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === b.charCodeAt(j - 1)
      ) {
        val = Math.min(val, d[i - 2][j - 2] + 1);
      }
      d[i][j] = val;
    }
  }
  return 1 - d[la][lb] / maxLen;
}

export function ngramSimilarity(a, b, n = 2) {
  if (a.length < n || b.length < n) return a === b ? 1 : 0;
  const sa = new Set();
  for (let i = 0; i <= a.length - n; i += 1) sa.add(a.slice(i, i + n));
  const sb = new Set();
  let overlap = 0;
  for (let i = 0; i <= b.length - n; i += 1) {
    const g = b.slice(i, i + n);
    if (!sb.has(g)) {
      sb.add(g);
      if (sa.has(g)) overlap += 1;
    }
  }
  return (2 * overlap) / (sa.size + sb.size);
}

/**
 * Place / entity similarity score [0..1] mirroring CoRE Stack's Python fuzzy_score.
 */
export function fuzzyScore(qRaw, candRaw) {
  const qn = phoneticNorm(qRaw);
  const cn = phoneticNorm(candRaw);
  if (!qn || !cn) return 0;
  if (qn === cn) return 1;
  const qs = consonantSkeleton(qn);
  const cs = consonantSkeleton(cn);
  const dl = damerauSimilarity(qn, cn);
  const ng = ngramSimilarity(qn, cn, 2);
  const sk = qs.length >= 2 && cs.length >= 2 ? damerauSimilarity(qs, cs) : dl;
  let base = 0.42 * dl + 0.28 * ng + 0.3 * sk;
  if (cn.startsWith(qn) || qn.startsWith(cn)) {
    base = Math.max(base, Math.min(qn.length, cn.length) >= 3 ? 0.88 : 0.72);
  } else if (qn.length >= 3 && cn.includes(qn)) {
    base = Math.max(base, 0.85);
  }
  const qt = qn.split(/\s+/).filter((t) => t.length >= 2);
  const ct = cn.split(/\s+/).filter((t) => t.length >= 2);
  if (qt.length > 1 || ct.length > 1) {
    let sum = 0;
    for (let i = 0; i < qt.length; i += 1) {
      let best = 0;
      const q1 = qt[i];
      const q1s = consonantSkeleton(q1);
      for (let j = 0; j < ct.length; j += 1) {
        const c1 = ct[j];
        const sc =
          0.45 * damerauSimilarity(q1, c1) +
          0.25 * ngramSimilarity(q1, c1, 2) +
          0.3 * damerauSimilarity(q1s, consonantSkeleton(c1));
        if (sc > best) best = sc;
      }
      sum += best;
    }
    if (qt.length) base = Math.max(base, (sum / qt.length) * 0.96);
  }
  return Math.round(Math.min(1, base) * 10000) / 10000;
}

/**
 * Fast, typo-tolerant multi-token document search scorer [0..1].
 * Returns 0 when any query token fails to match, or a relevance score > 0
 * when all query tokens match (exact, prefix, Indic transliterated, phonetic,
 * or Damerau-Levenshtein + bigram + skeleton fuzzy match).
 */
export function fuzzyTextScore(queryRaw, haystack) {
  const qNorm = normalizeLatin(queryRaw);
  if (!qNorm) return 1;
  const hayNorm = normalizeLatin(haystack);
  if (!hayNorm) return 0;

  const tokens = qNorm.split(/\s+/).filter(Boolean);
  if (!tokens.length) return 1;

  // Lazy-computed words & phonetic haystack only when fast exact substring misses
  let hayWords = null;
  let hayPhon = null;
  let hayPhonWords = null;
  let total = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (hayNorm.includes(tok)) {
      const atBoundary = hayNorm.startsWith(tok) || hayNorm.includes(` ${tok}`);
      total += atBoundary ? 1.0 : 0.92;
      continue;
    }

    const pTok = phoneticNorm(tok);
    if (pTok && pTok.length >= 3) {
      if (hayPhon === null) hayPhon = phoneticNorm(hayNorm);
      if (hayPhon.includes(pTok)) {
        const atBoundary = hayPhon.startsWith(pTok) || hayPhon.includes(` ${pTok}`);
        total += atBoundary ? 0.9 : 0.84;
        continue;
      }
    }

    if (tok.length < 4) return 0;

    if (hayWords === null) {
      hayWords = [...new Set(hayNorm.split(/\s+/).filter((w) => w.length >= 3))];
    }
    if (hayPhonWords === null && pTok && pTok.length >= 3) {
      if (hayPhon === null) hayPhon = phoneticNorm(hayNorm);
      hayPhonWords = [...new Set(hayPhon.split(/\s+/).filter((w) => w.length >= 3))];
    }

    const threshold = tok.length <= 5 ? 0.72 : 0.68;
    const tokSkel = consonantSkeleton(pTok || tok);
    let best = 0;

    for (let j = 0; j < hayWords.length; j += 1) {
      const w = hayWords[j];
      if (Math.abs(w.length - tok.length) > 3) continue;
      const dl = damerauSimilarity(tok, w);
      if (dl < 0.45) continue;
      const ng = ngramSimilarity(tok, w, 2);
      const sc = 0.65 * dl + 0.35 * ng;
      if (sc > best) best = sc;
      if (best >= 0.95) break;
    }

    if (best < threshold && hayPhonWords && pTok && pTok.length >= 3) {
      for (let j = 0; j < hayPhonWords.length; j += 1) {
        const pw = hayPhonWords[j];
        if (Math.abs(pw.length - pTok.length) > 3) continue;
        const dl = damerauSimilarity(pTok, pw);
        if (dl < 0.48) continue;
        const ng = ngramSimilarity(pTok, pw, 2);
        const sk = tokSkel.length >= 2 ? damerauSimilarity(tokSkel, consonantSkeleton(pw)) : dl;
        const sc = 0.48 * dl + 0.27 * ng + 0.25 * sk;
        if (sc > best) best = sc;
        if (best >= 0.92) break;
      }
    }

    if (best < threshold) return 0;
    total += best * 0.88;
  }

  let score = total / tokens.length;
  if (hayNorm.includes(qNorm)) score = Math.min(1, score + 0.08);
  return Math.round(score * 10000) / 10000;
}

export function fuzzyMatchText(queryRaw, haystack) {
  return fuzzyTextScore(queryRaw, haystack) > 0;
}
