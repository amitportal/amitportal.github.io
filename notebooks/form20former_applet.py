# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "marimo",
#     "numpy",
#     "pandas",
#     "Pillow",
#     "PyMuPDF",
#     "opencv-python",
#     "pyodide-http",
# ]
# ///

import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="full",
    app_title="Form20Former v2 — Live Digitisation Applet",
)


@app.cell
def _():
    import asyncio
    import base64
    import collections
    import csv
    import functools
    import hashlib
    import io
    import itertools
    import json
    import math
    import re
    import struct
    import sys
    import time
    import urllib.request
    import zlib

    import cv2
    import marimo as mo
    import numpy as np
    import pandas as pd
    import pymupdf
    from PIL import Image

    try:
        import pyodide_http

        pyodide_http.patch_all()
    except ImportError:
        pass
    return (
        Image,
        asyncio,
        base64,
        collections,
        csv,
        cv2,
        functools,
        hashlib,
        io,
        itertools,
        json,
        math,
        mo,
        np,
        pd,
        pymupdf,
        re,
        struct,
        sys,
        time,
        urllib,
        zlib,
    )


@app.cell
def _(
    Image,
    asyncio,
    base64,
    collections,
    cv2,
    functools,
    hashlib,
    io,
    itertools,
    json,
    math,
    np,
    pymupdf,
    re,
    struct,
    sys,
    urllib,
):
    HF_BASE_URL = "https://huggingface.co/amitportal/india-boothresults/resolve/main"
    NANO_NPZ_URL = f"{HF_BASE_URL}/pollsheet_former_nano_fp16.npz"
    CELL_ST_URL = f"{HF_BASE_URL}/form20_visual_cell_v2_fp16.safetensors"
    EN_PPOCR_ONNX_URL = "https://huggingface.co/SWHL/RapidOCR/resolve/main/PP-OCRv3/en_PP-OCRv3_rec_infer.onnx"
    ORT_WEB_CDN_BASE = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/"
    EN_OCR_CHARS = (
        ["blank"]
        + [
            "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
            ":", ";", "<", "=", ">", "?", "@",
            "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
            "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
            "[", "\\", "]", "^", "_", "`",
            "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m",
            "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z",
            "{", "|", "}", "~", "!", '"', "#", "$", "%", "&", "'", "(", ")",
            "*", "+", ",", "-", ".", "/", " ",
        ]
        + [" "]
    )
    EN_OCR_DIGIT_INDICES = [EN_OCR_CHARS.index(d) for d in "0123456789"]
    _EN_OCR_HOMOGLYPHS = {
        "0": ["O", "o", "D", "Q"],
        "1": ["I", "l", "|", "i", "!", "]"],
        "2": ["Z", "z"],
        "5": ["S", "s"],
        "6": ["b", "G"],
        "8": ["B"],
        "9": ["g", "q"],
    }
    EN_OCR_FOLD_MAP = {
        d_i: [EN_OCR_CHARS.index(d)] + [EN_OCR_CHARS.index(h) for h in _EN_OCR_HOMOGLYPHS.get(d, []) if h in EN_OCR_CHARS]
        for d_i, d in enumerate("0123456789")
    }

    COL_ROLES_V2 = (
        "serial_no",
        "booth_id",
        "station_name",
        "turnout_electors",
        "candidate_votes",
        "candidate_share_pct",
        "nota",
        "valid_votes",
        "rejected_votes",
        "vvpat_test_votes",
        "total_votes",
        "tendered_votes",
        "empty_padding",
        "counting_round_or_table",
        "dummy_placeholder_candidate",
    )
    COL_ROLE_V2_TO_ID = {name: idx for idx, name in enumerate(COL_ROLES_V2)}

    ROW_ROLES = (
        "preamble_banner",
        "header",
        "party_or_subheader",
        "column_guide",
        "booth_data",
        "partial_edge_booth",
        "page_subtotal",
        "evm_total",
        "postal_total",
        "grand_total",
    )
    CELL_ANOMALIES = (
        "clean",
        "digit_corruption",
        "blank_to_zero_fabrication",
        "column_shift",
        "missing_or_merged",
        "ro_formula_truncation",
    )

    VISION_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ/-()., "
    VISION_IDX_TO_CHAR = {i + 1: ch for i, ch in enumerate(VISION_CHARS)}
    VISION_NUM_IDXS = list(range(11))

    STAT_CELL_DIM = 48
    TRIGRAM_CELL_DIM = 208
    CELL_INPUT_DIM = STAT_CELL_DIM + TRIGRAM_CELL_DIM
    MAX_ROWS = 64
    MAX_COLS = 52

    INDIC_DIGIT_TRANS = str.maketrans(
        "०१२३४५६७८९"
        "૦૧૨૩૪૫૬૭૮૯"
        "০১২৩৪৫৬৭৮৯"
        "੦੧੨੩੪੫੬੭੮੯"
        "୦୧୨୩୪୫୬୭୮୯"
        "௦௧௨௩௪௫௬௭௮௯"
        "౦౧౨౩౪౫౬౭౮౯"
        "೦೧೨೩೪೫೬೭೮೯"
        "൦൧൨൩൪൫൬൭൮൯",
        "0123456789" * 9,
    )

    _INT_RE = re.compile(r"^(?:\d+|\d{1,3}(?:,\d{2,3})+)$")
    _DEC_RE = re.compile(r"^\d+\.\d{1,3}%?$")
    _AUX_RE = re.compile(r"^\d+\s*(?:/\s*\d+|[-/]\s*[A-Za-z]{1,2}|\([A-Za-z]{1,2}\)|[A-Za-z]{1,2})$")
    _COMB_ID_RE = re.compile(r"^\d+[A-Za-z]?\s*[-–‐—:]\s*[A-Za-z\u0900-\u0d7f]{2,}")
    _INDIC_RE = re.compile(r"[\u0900-\u0d7f]")
    _ALPHA_RE = re.compile(r"[A-Za-z]{2,}")
    _DUMMY_HDR_RE = re.compile(r"^[A-Z]$")
    _PREAMBLE_RE = re.compile(
        r"form\s*[-:]?\s*20|final\s+result|see\s+rule|part\s*[-:]?\s*i|annexure|elector",
        re.IGNORECASE,
    )
    _INLINE_PARTY_RE = re.compile(
        r"\s*\((?:BJP|INC|IND|BSP|AAP|NCP|SHS|SP|JD[US]?|CPI[M]?|TMC|AITC|DMK|AIADMK|BJD|RJD|LJP|SAD|JMM|BRS|TRS|YSRCP|TDP|RPI[A]?|AIMIM|BTP|MNS|NOTA)\)\s*$",
        re.IGNORECASE,
    )
    _REVERSED_METRIC_MAP = {
        "latot": "Total",
        ")aton(": "NOTA",
        "aton": "NOTA",
        "setovdilavfolatot": "Total of Valid Votes",
        "setovdetcejerfoon": "No. of Rejected Votes",
        "setovderednetfoon": "No. of Tendered Votes",
    }
    _METRIC_HDR_RE = re.compile(
        r"(?:^|\b)(?:sr\.?\s*no\.?|serial|polling|station|valid|rejected|total|tendered|nota|"
        r"none\s+of\s+the\s+above|favou?r|votes?\s+cast|round\s*no|table\s*no|elector|vvpat)(?:\b|$)",
        re.IGNORECASE,
    )
    _SUMMARY_LABEL_RE = re.compile(
        r"\b(?:total|postal|grand|subtotal|sub\s*total|evm\s*votes|round\s*total|carried|brought)\b"
        r"|યોગ|કુલ|ટપાલ|योग|कुल|डाक",
        re.IGNORECASE,
    )
    _STATION_LEAD_RE = re.compile(r"sr|serial|polling|station|booth|ક્રમ|મતદાન|बूथ", re.IGNORECASE)
    _UNDERSCORE_RE = re.compile(r"^[_=\-—–]{4,}$")
    _INT_TOKEN_RE = re.compile(r"^\d{1,6}(?:,\d{2,3})*$")
    _BOOTH_LEAD_RE = re.compile(r"^\d{1,4}(?:[-/]?[A-Za-z]{1,2}|\([A-Za-z]{1,2}\))?$")

    def normalize_digits(val) -> str:
        return str(val or "").translate(INDIC_DIGIT_TRANS)

    def _parse_int(val):
        s = " ".join(normalize_digits(val).split())
        if not s or not _INT_RE.fullmatch(s):
            return None
        return int(s.replace(",", ""))

    def _base_booth_int(val):
        s = " ".join(normalize_digits(val).split())
        m = re.match(r"^(\d+)", s)
        return int(m.group(1)) if m else None

    def detect_backwards_vertical_text(text):
        raw = " ".join(str(text or "").split())
        if not raw:
            return None
        slug = re.sub(r"[^a-z()]", "", raw.lower())
        if slug in _REVERSED_METRIC_MAP:
            return _REVERSED_METRIC_MAP[slug]
        slug_alpha = re.sub(r"[^a-z]", "", raw.lower())
        return _REVERSED_METRIC_MAP.get(slug_alpha)

    def normalize_inline_party_tag(name):
        cleaned = " ".join(str(name or "").split())
        m = _INLINE_PARTY_RE.search(cleaned)
        if not m:
            return cleaned, None
        party = m.group(0).strip().strip("()").upper()
        base = cleaned[: m.start()].strip()
        return base or cleaned, party

    def _is_column_number_guide_row(row):
        non_empty = [" ".join(normalize_digits(c).split()) for c in row if str(c or "").strip()]
        if len(non_empty) < 5:
            return False
        check_cells = non_empty[1:] if _STATION_LEAD_RE.search(non_empty[0]) else non_empty
        tokens = [tok for v in check_cells for tok in v.split()]
        if len(tokens) < 5:
            return False
        nums = []
        for tok in tokens:
            stripped = re.sub(r"^[\[(]+|[\]).]+$", "", tok)
            if re.fullmatch(r"\d{1,3}", stripped):
                nums.append(int(stripped))
        if len(nums) < max(5, int(len(tokens) * 0.7)):
            return False
        return (
            nums[0] in (1, 2)
            and all(nums[i] <= nums[i + 1] <= nums[i] + 3 for i in range(len(nums) - 1))
            and nums[-1] <= len(row) + 6
        )

    def _looks_like_data_row(row):
        non_empty = [" ".join(normalize_digits(c).split()) for c in row if str(c or "").strip()]
        if len(non_empty) < 5:
            return False
        digits = sum(1 for v in non_empty if re.fullmatch(r"\d[\d,]*", v))
        return digits >= max(4, len(non_empty) // 2) and bool(
            re.match(
                r"^\d+(?:\s*[-/.]\s*\S+|\s*\([A-Za-z0-9]+\)|[A-Za-z])?$",
                normalize_digits(row[0]).strip(),
            )
        )

    def _hash_cell_trigrams(text: str, dims: int = TRIGRAM_CELL_DIM) -> np.ndarray:
        vec = np.zeros(dims, dtype=np.float32)
        cleaned = " ".join(str(text or "").casefold().split())
        if not cleaned:
            return vec
        if len(cleaned) > 48:
            cleaned = cleaned[:48]
        padded = f"^{cleaned}$"
        for i in range(max(0, len(padded) - 2)):
            tri = padded[i : i + 3]
            h = int.from_bytes(hashlib.blake2b(tri.encode("utf-8"), digest_size=4).digest(), "little")
            vec[h % dims] += 1.0
        norm = float(np.linalg.norm(vec))
        if norm > 0:
            vec /= norm
        return vec

    def extract_2d_cell_features(rows, *, mask_headers=False, visual_blank_mask=None):
        if not rows or not rows[0]:
            return np.zeros((0, 0, CELL_INPUT_DIM), dtype=np.float32)
        n_r = min(len(rows), MAX_ROWS)
        n_c = min(len(rows[0]), MAX_COLS)
        grid = [[(r[c] if c < len(r) else None) for c in range(n_c)] for r in rows[:n_r]]
        int_grid = [[_parse_int(grid[r][c]) for c in range(n_c)] for r in range(n_r)]

        row_max = [1.0] * n_r
        row_num_dens = [0.0] * n_r
        row_emp_dens = [0.0] * n_r
        row_nonempty_cnt = [0] * n_r
        for r in range(n_r):
            vals = [v for v in int_grid[r] if v is not None]
            if vals:
                row_max[r] = max(1.0, float(max(vals)))
            row_num_dens[r] = len(vals) / max(1, n_c)
            ne = sum(1 for c in range(n_c) if str(grid[r][c] or "").strip())
            row_nonempty_cnt[r] = ne
            row_emp_dens[r] = 1.0 - (ne / max(1, n_c))

        col_mean = [1.0] * n_c
        col_sum_body = [0.0] * n_c
        col_num_dens = [0.0] * n_c
        col_emp_dens = [0.0] * n_c
        col_zero_rate = [0.0] * n_c
        col_reset_rate = [0.0] * n_c
        col_all_blank_body = [0.0] * n_c
        body_r0 = min(2, n_r)
        for c in range(n_c):
            vals = [int_grid[r][c] for r in range(n_r) if int_grid[r][c] is not None]
            if vals:
                col_mean[c] = max(1.0, float(np.mean(vals)))
                col_zero_rate[c] = sum(1 for v in vals if v == 0) / len(vals)
            b_vals = [int_grid[r][c] for r in range(body_r0, max(body_r0, n_r - 2)) if int_grid[r][c] is not None]
            col_sum_body[c] = float(sum(b_vals))
            col_num_dens[c] = len(vals) / max(1, n_r)
            col_emp_dens[c] = sum(1 for r in range(n_r) if not str(grid[r][c] or "").strip()) / max(1, n_r)
            if n_r > body_r0 + 2:
                col_all_blank_body[c] = (
                    1.0 if all(not str(grid[r][c] or "").strip() for r in range(body_r0, n_r)) else 0.0
                )
            resets = 0
            steps = 0
            for r in range(body_r0 + 1, n_r):
                a, b = int_grid[r - 1][c], int_grid[r][c]
                if a is not None and b is not None:
                    steps += 1
                    if a >= 6 and b == 1:
                        resets += 1
            col_reset_rate[c] = resets / max(1, steps)

        feats = np.zeros((n_r, n_c, CELL_INPUT_DIM), dtype=np.float32)
        for r in range(n_r):
            s0 = int_grid[r][0]
            b1 = _base_booth_int(grid[r][1]) if n_c > 1 else None
            aux_delta = (
                min(1.0, max(0.0, (s0 - b1) / 20.0))
                if (s0 is not None and b1 is not None and 0 <= s0 - b1 <= 40)
                else 0.0
            )
            row_joined = " ".join(str(x or "") for x in grid[r])
            is_preamble_row = (
                1.0 if (r < 6 and (row_nonempty_cnt[r] <= 2 or bool(_PREAMBLE_RE.search(row_joined)))) else 0.0
            )

            for c in range(n_c):
                raw_s = " ".join(str(grid[r][c] or "").split())
                norm_s = normalize_digits(raw_s)
                iv = int_grid[r][c]
                is_blank = 1.0 if not raw_s else 0.0
                vis_blank = (
                    1.0
                    if (
                        visual_blank_mask
                        and r < len(visual_blank_mask)
                        and c < len(visual_blank_mask[r])
                        and visual_blank_mask[r][c]
                    )
                    else is_blank
                )
                is_zero = 1.0 if iv == 0 else 0.0
                is_pos = 1.0 if (iv is not None and iv > 0) else 0.0
                is_single_digit = 1.0 if (iv is not None and 1 <= iv <= 9) else 0.0
                is_small = 1.0 if (iv is not None and 10 <= iv <= 50) else 0.0
                is_mid = 1.0 if (iv is not None and 51 <= iv <= 2500) else 0.0
                is_large = 1.0 if (iv is not None and iv > 2500) else 0.0
                is_dec = 1.0 if (norm_s and _DEC_RE.fullmatch(norm_s)) else 0.0
                is_aux = 1.0 if (norm_s and _AUX_RE.fullmatch(norm_s)) else 0.0
                is_comb = 1.0 if (norm_s and _COMB_ID_RE.match(norm_s)) else 0.0
                has_alpha = 1.0 if (raw_s and _ALPHA_RE.search(raw_s)) else 0.0
                has_indic = 1.0 if (raw_s and _INDIC_RE.search(raw_s)) else 0.0
                is_dummy_hdr = 1.0 if (r < 3 and _DUMMY_HDR_RE.fullmatch(raw_s)) else 0.0
                _, inline_party = normalize_inline_party_tag(raw_s)
                has_inline_party = 1.0 if (r < 3 and inline_party is not None) else 0.0
                has_rev_metric = 1.0 if (r < 3 and detect_backwards_vertical_text(raw_s) is not None) else 0.0

                prefix_hit_std = 0.0
                prefix_hit_20a = 0.0
                tot_hit = 0.0
                omitted_valid_tot_hit = 0.0
                ro_trunc_hit = 0.0
                eq_prev = 0.0
                if iv is not None and iv >= 5 and c >= 3:
                    for st in (1, 2, 3):
                        if st + 1 >= c:
                            continue
                        seg = int_grid[r][st:c]
                        if all(x is not None for x in seg):
                            if sum(seg) == iv:
                                prefix_hit_std = 1.0
                                break
                            if len(seg) >= 4:
                                run = 0
                                for m_idx in range(len(seg) - 1):
                                    run += seg[m_idx]
                                    if run == iv and m_idx >= 1 and sum(seg[m_idx + 1 :]) > 0:
                                        ro_trunc_hit = 1.0
                                        break
                        if c - 1 > st + 1 and all(x is not None for x in seg[:-1]) and sum(seg[:-1]) == iv:
                            prefix_hit_20a = 1.0
                        if c >= st + 3 and all(x is not None for x in seg) and sum(seg) == iv and c >= n_c - 2:
                            omitted_valid_tot_hit = 1.0

                    p1 = int_grid[r][c - 1]
                    p2 = int_grid[r][c - 2]
                    p3 = int_grid[r][c - 3] if c >= 3 else None
                    p4 = int_grid[r][c - 4] if c >= 4 else None
                    if (
                        (p1 is not None and p2 is not None and p3 is not None and p3 >= 5 and p1 + p2 + p3 == iv)
                        or (p1 is not None and p2 is not None and p2 >= 5 and p1 + p2 == iv)
                        or (p2 is not None and p3 is not None and p4 is not None and p4 >= 5 and p2 + p3 + p4 == iv)
                    ):
                        tot_hit = 1.0
                    if p1 is not None and p1 == iv and iv >= 10:
                        eq_prev = 1.0

                mono_hit = 0.0
                if (
                    c <= 2
                    and iv is not None
                    and (
                        (r > 0 and int_grid[r - 1][c] is not None and iv == int_grid[r - 1][c] + 1)
                        or (r + 1 < n_r and int_grid[r + 1][c] is not None and int_grid[r + 1][c] == iv + 1)
                    )
                ):
                    mono_hit = 1.0

                vert_sum_hit = 0.0
                if iv is not None and iv >= 20 and r >= n_r - 4 and col_sum_body[c] > 0:
                    ratio = iv / max(1.0, col_sum_body[c])
                    if 0.85 <= ratio <= 1.20:
                        vert_sum_hit = 1.0

                stat = np.array(
                    [
                        is_blank,
                        vis_blank,
                        is_zero,
                        is_pos,
                        is_single_digit,
                        is_small,
                        is_mid,
                        is_large,
                        is_dec,
                        is_aux,
                        is_comb,
                        has_alpha,
                        has_indic,
                        is_dummy_hdr,
                        has_inline_party,
                        has_rev_metric,
                        is_preamble_row,
                        math.log1p(min(iv, 10**12)) / 12.0 if iv is not None else 0.0,
                        min(1.0, len(re.sub(r"\D", "", norm_s)) / 6.0) if norm_s else 0.0,
                        min(2.0, min(iv, 10**12) / row_max[r]) if iv is not None else 0.0,
                        min(3.0, min(iv, 10**12) / col_mean[c]) if iv is not None else 0.0,
                        prefix_hit_std,
                        prefix_hit_20a,
                        tot_hit,
                        omitted_valid_tot_hit,
                        ro_trunc_hit,
                        eq_prev,
                        mono_hit,
                        vert_sum_hit,
                        aux_delta if c <= 1 else 0.0,
                        col_reset_rate[c],
                        col_all_blank_body[c],
                        row_num_dens[r],
                        row_emp_dens[r],
                        col_num_dens[c],
                        col_emp_dens[c],
                        col_zero_rate[c],
                        r / max(1.0, n_r - 1.0),
                        c / max(1.0, n_c - 1.0),
                        (n_c - 1.0 - c) / max(1.0, n_c - 1.0),
                        1.0 if r < 3 else 0.0,
                        1.0 if r < 6 else 0.0,
                        1.0 if r >= n_r - 4 else 0.0,
                        1.0 if c < 3 else 0.0,
                        1.0 if c >= n_c - 6 else 0.0,
                        min(1.0, n_c / 48.0),
                        min(1.0, n_r / 64.0),
                        1.0 if (r == 0 and c == 0 and not raw_s) else 0.0,
                    ],
                    dtype=np.float32,
                )
                feats[r, c, :STAT_CELL_DIM] = stat
                if not (mask_headers and r < 2):
                    rev_fix = detect_backwards_vertical_text(raw_s)
                    feats[r, c, STAT_CELL_DIM:] = _hash_cell_trigrams(rev_fix or raw_s)
        return feats

    def _np_layer_norm(x, w, b, eps=1e-5):
        mean = x.mean(axis=-1, keepdims=True)
        var = ((x - mean) ** 2).mean(axis=-1, keepdims=True)
        return (x - mean) / np.sqrt(var + eps) * w + b

    def _np_gelu(x):
        return 0.5 * x * (1.0 + np.tanh(math.sqrt(2.0 / math.pi) * (x + 0.044715 * (x**3))))

    def _np_softmax(x, axis=-1):
        xm = x - x.max(axis=axis, keepdims=True)
        ex = np.exp(xm)
        return ex / np.maximum(ex.sum(axis=axis, keepdims=True), 1e-12)

    def _np_sigmoid(x):
        return 1.0 / (1.0 + np.exp(-np.clip(x, -30.0, 30.0)))

    def _np_linear(x, w_t, b):
        shp = x.shape
        y = np.ascontiguousarray(x).reshape(-1, shp[-1]) @ w_t
        y += b
        return y.reshape(*shp[:-1], w_t.shape[1])

    def _np_mha(h, w_qkv_t, b_qkv, w_out_t, b_out, n_heads):
        bsz, seq, d_model = h.shape
        hd = d_model // n_heads
        qkv = _np_linear(h, w_qkv_t, b_qkv)
        q, k, v = np.split(qkv, 3, axis=-1)
        q = q.reshape(bsz, seq, n_heads, hd).transpose(0, 2, 1, 3)
        k = k.reshape(bsz, seq, n_heads, hd).transpose(0, 2, 1, 3)
        v = v.reshape(bsz, seq, n_heads, hd).transpose(0, 2, 1, 3)
        scores = (q @ k.transpose(0, 1, 3, 2)) * (1.0 / math.sqrt(float(hd)))
        attn = _np_softmax(scores, axis=-1)
        ctx = (attn @ v).transpose(0, 2, 1, 3).reshape(bsz, seq, d_model)
        return _np_linear(ctx, w_out_t, b_out)

    class NumpyPollSheetFormer:
        """Pure-NumPy 2D Axial RowxColumn Transformer runtime for Form20AxialFormer-Nano (7.03 MB FP16 .npz)."""

        def __init__(self, weights, *, n_heads=None, conformal_q=0.35):
            self.w = {k: np.ascontiguousarray(v.astype(np.float32, copy=False)) for k, v in weights.items()}
            self.wt = {
                k: (np.ascontiguousarray(v.T) if (k.endswith(".weight") and v.ndim == 2) else v)
                for k, v in self.w.items()
            }
            self.d_model = int(self.w["in_proj2.weight"].shape[0])
            self.n_heads = n_heads or (8 if self.d_model >= 256 else 6)
            self.n_layers = sum(1 for k in self.w if k.startswith("layers.") and k.endswith(".row_qkv.weight"))
            self.conformal_q = float(conformal_q)

        @classmethod
        def from_npz_bytes(cls, raw_bytes: bytes, conformal_q: float = 0.35):
            data = np.load(io.BytesIO(raw_bytes))
            return cls({k: data[k] for k in data.files}, conformal_q=conformal_q)

        def forward(self, x: np.ndarray) -> dict:
            n_r, n_c, _ = x.shape
            wt = self.wt
            h = _np_gelu(
                _np_layer_norm(
                    _np_linear(x, wt["in_proj1.weight"], wt["in_proj1.bias"]),
                    wt["in_norm.weight"],
                    wt["in_norm.bias"],
                )
            )
            h = _np_linear(h, wt["in_proj2.weight"], wt["in_proj2.bias"])
            h = h + wt["row_pos"][:n_r, None, :] + wt["col_pos"][None, :n_c, :]

            for li in range(self.n_layers):
                pf = f"layers.{li}."
                xr = _np_layer_norm(h, wt[pf + "row_norm1.weight"], wt[pf + "row_norm1.bias"])
                h = h + _np_mha(
                    xr,
                    wt[pf + "row_qkv.weight"],
                    wt[pf + "row_qkv.bias"],
                    wt[pf + "row_out.weight"],
                    wt[pf + "row_out.bias"],
                    self.n_heads,
                )
                xr2 = _np_layer_norm(h, wt[pf + "row_norm2.weight"], wt[pf + "row_norm2.bias"])
                h = h + _np_linear(
                    _np_gelu(_np_linear(xr2, wt[pf + "row_ff1.weight"], wt[pf + "row_ff1.bias"])),
                    wt[pf + "row_ff2.weight"],
                    wt[pf + "row_ff2.bias"],
                )

                ht = np.ascontiguousarray(h.transpose(1, 0, 2))
                xc = _np_layer_norm(ht, wt[pf + "col_norm1.weight"], wt[pf + "col_norm1.bias"])
                ht = ht + _np_mha(
                    xc,
                    wt[pf + "col_qkv.weight"],
                    wt[pf + "col_qkv.bias"],
                    wt[pf + "col_out.weight"],
                    wt[pf + "col_out.bias"],
                    self.n_heads,
                )
                xc2 = _np_layer_norm(ht, wt[pf + "col_norm2.weight"], wt[pf + "col_norm2.bias"])
                ht = ht + _np_linear(
                    _np_gelu(_np_linear(xc2, wt[pf + "col_ff1.weight"], wt[pf + "col_ff1.bias"])),
                    wt[pf + "col_ff2.weight"],
                    wt[pf + "col_ff2.bias"],
                )
                h = np.ascontiguousarray(ht.transpose(1, 0, 2))

            h = _np_layer_norm(h, wt["out_norm.weight"], wt["out_norm.bias"])
            col_pool = np.concatenate([h.mean(axis=0), h.max(axis=0)], axis=-1)
            row_pool = np.concatenate([h.mean(axis=1), h.max(axis=1)], axis=-1)
            doc_pool = np.concatenate([col_pool.mean(axis=0), row_pool.mean(axis=0)], axis=-1)

            col_logits = _np_linear(
                _np_gelu(_np_linear(col_pool, wt["col_head1.weight"], wt["col_head1.bias"])),
                wt["col_head2.weight"],
                wt["col_head2.bias"],
            )
            row_logits = _np_linear(
                _np_gelu(_np_linear(row_pool, wt["row_head1.weight"], wt["row_head1.bias"])),
                wt["row_head2.weight"],
                wt["row_head2.bias"],
            )
            anom_logits = _np_linear(
                _np_gelu(_np_linear(h, wt["anom_head1.weight"], wt["anom_head1.bias"])),
                wt["anom_head2.weight"],
                wt["anom_head2.bias"],
            )
            conf_logit = float(
                (
                    _np_gelu(doc_pool @ wt["conf_head1.weight"] + wt["conf_head1.bias"])
                    @ wt["conf_head2.weight"]
                    + wt["conf_head2.bias"]
                )[0]
            )
            return {
                "col_logits": col_logits,
                "row_logits": row_logits,
                "anom_logits": anom_logits,
                "conf_logit": np.array(conf_logit, dtype=np.float32),
            }

        def predict(self, rows, *, mask_headers=False, visual_blank_mask=None):
            feats = extract_2d_cell_features(rows, mask_headers=mask_headers, visual_blank_mask=visual_blank_mask)
            if feats.size == 0:
                return {"col_roles": [], "row_roles": [], "reliability": 0.0, "anomalies": []}
            out = self.forward(feats)
            col_probs = _np_softmax(out["col_logits"], axis=-1)
            row_probs = _np_softmax(out["row_logits"], axis=-1)
            anom_probs = _np_softmax(out["anom_logits"], axis=-1)
            reliability = float(_np_sigmoid(out["conf_logit"]))

            col_roles = [COL_ROLES_V2[int(i)] for i in col_probs.argmax(axis=-1)]
            row_roles = [ROW_ROLES[int(i)] for i in row_probs.argmax(axis=-1)]
            anomalies = []
            anom_ids = anom_probs.argmax(axis=-1)
            max_anom_p = 0.0
            for r in range(anom_ids.shape[0]):
                for c in range(anom_ids.shape[1]):
                    aid = int(anom_ids[r, c])
                    p_nonclean = float(1.0 - anom_probs[r, c, 0])
                    max_anom_p = max(max_anom_p, p_nonclean)
                    if aid != 0 and float(anom_probs[r, c, aid]) >= 0.55:
                        anomalies.append(
                            {
                                "row": r,
                                "col": c,
                                "type": CELL_ANOMALIES[aid],
                                "prob": round(float(anom_probs[r, c, aid]), 4),
                            }
                        )
            return {
                "col_roles": col_roles,
                "col_probs": col_probs,
                "row_roles": row_roles,
                "row_probs": row_probs,
                "anom_probs": anom_probs,
                "max_anom_prob": max_anom_p,
                "anomalies": anomalies,
                "reliability": reliability,
                "conformal_q": self.conformal_q,
            }

    def compute_nonconformity_score(reliability: float, pass_rate: float, max_anom_prob: float) -> float:
        return max(0.0, min(1.0, max(1.0 - float(reliability), 1.0 - float(pass_rate), float(max_anom_prob))))

    def detect_ro_formula_truncation(drows, cand_idxs, valid_c):
        """Detect official Returning Officer spreadsheet =SUM() truncation (e.g. 2007 AC 1 Abdasa).

        Checks whether printed valid_votes equals sum(candidate_votes[:m]) for a fixed prefix
        1 <= m < len(cand_idxs) across >= 85% of booths while candidates m..n-1 hold positive votes.
        Never mutates candidate votes (numeric_cells_changed = 0).
        """
        n_cands = len(cand_idxs)
        if valid_c is None or n_cands < 3 or len(drows) < 5:
            return None
        usable = []
        for r in drows:
            cv = [_parse_int(r[c]) for c in cand_idxs]
            vv = _parse_int(r[valid_c])
            if vv is not None and vv >= 0 and all(v is not None and v >= 0 for v in cv):
                usable.append((cv, vv))
        if len(usable) < 5:
            return None
        full_ok = sum(1 for cv, vv in usable if sum(cv) == vv)
        if full_ok / len(usable) >= 0.85:
            return None
        best = None
        for m in range(1, n_cands):
            tail_total = sum(sum(cv[m:]) for cv, _ in usable)
            if tail_total <= 0:
                continue
            pref_ok = sum(1 for cv, vv in usable if sum(cv[:m]) == vv)
            ratio = pref_ok / len(usable)
            if ratio >= 0.85 and (best is None or ratio > best["matching_row_ratio"]):
                best = {
                    "defect_code": f"ro_excel_truncated_valid_sum_first_{m}_of_{n_cands}",
                    "truncated_at_candidate": m,
                    "total_candidates": n_cands,
                    "matching_rows": pref_ok,
                    "checked_rows": len(usable),
                    "matching_row_ratio": round(ratio, 4),
                    "omitted_tail_votes": tail_total,
                }
        return best

    def decode_table_with_abstention(
        rows,
        net: NumpyPollSheetFormer,
        *,
        min_confidence: float = 0.55,
        conformal_q: float = 0.35,
        mask_headers: bool = False,
        visual_blank_mask=None,
    ) -> dict:
        if len(rows) < 4 or not rows[0]:
            return {"accepted": False, "abstained": True, "reason": "too_few_rows", "rows": None}
        width = len(rows[0])
        if width < 5 or width > MAX_COLS or not all(len(r) == width for r in rows):
            return {"accepted": False, "abstained": True, "reason": "unsupported_width", "rows": None}

        pred = net.predict(rows, mask_headers=mask_headers, visual_blank_mask=visual_blank_mask)
        col_roles = pred["col_roles"]
        col_probs = pred["col_probs"]
        row_roles = list(pred["row_roles"])
        reliability = pred["reliability"]
        anomalies = list(pred["anomalies"])

        first_data_r = next(
            (
                i
                for i in range(len(row_roles))
                if row_roles[i] in ("booth_data", "partial_edge_booth")
                or (_looks_like_data_row(rows[i]) and not _is_column_number_guide_row(rows[i]))
            ),
            None,
        )
        # Window rows beyond MAX_ROWS (64) with header prepended so tall sheets never bypass row_roles or anomaly checks
        if first_data_r is not None and len(rows) > MAX_ROWS:
            hdr_prefix = rows[:first_data_r]
            win_step = max(8, MAX_ROWS - len(hdr_prefix))
            extra_start = MAX_ROWS
            while extra_start < len(rows):
                chunk_rows = rows[extra_start : extra_start + win_step]
                chunk_bm = None
                if visual_blank_mask is not None and len(visual_blank_mask) >= extra_start + len(chunk_rows):
                    chunk_bm = list(visual_blank_mask[:first_data_r]) + list(
                        visual_blank_mask[extra_start : extra_start + len(chunk_rows)]
                    )
                sub_pred = net.predict(
                    list(hdr_prefix) + list(chunk_rows),
                    mask_headers=mask_headers,
                    visual_blank_mask=chunk_bm,
                )
                row_roles.extend(sub_pred["row_roles"][first_data_r : first_data_r + len(chunk_rows)])
                for an in sub_pred["anomalies"]:
                    if an["row"] >= first_data_r:
                        an_copy = dict(an)
                        an_copy["row"] = extra_start + (an["row"] - first_data_r)
                        anomalies.append(an_copy)
                reliability = min(reliability, sub_pred["reliability"])
                pred["max_anom_prob"] = max(pred["max_anom_prob"], sub_pred["max_anom_prob"])
                extra_start += win_step
            pred["row_roles"] = row_roles
            pred["anomalies"] = anomalies
        if first_data_r is None:
            return {
                "accepted": False,
                "abstained": True,
                "reason": "no_booth_data_rows_detected",
                "pred": pred,
                "reliability_score": round(reliability, 4),
                "nonconformity_score": 1.0,
                "conformal_q": round(conformal_q, 4),
                "conservation_passed": 0,
                "conservation_checked": 0,
                "row_audit": [],
                "rows": None,
                "anomalies": anomalies[:20],
            }

        hdr_slice = [rows[i] for i in range(first_data_r) if i < len(row_roles) and row_roles[i] != "preamble_banner"]
        raw_body = rows[first_data_r:]
        non_booth_roles = {
            "evm_total",
            "postal_total",
            "grand_total",
            "page_subtotal",
            "column_guide",
            "header",
            "party_or_subheader",
            "preamble_banner",
        }

        def _is_summary_lead(r):
            lead = " ".join(str(x or "") for x in r[: min(3, len(r))]).strip()
            return bool(_SUMMARY_LABEL_RE.search(lead))

        drows_indexed = [
            (first_data_r + idx, r)
            for idx, r in enumerate(raw_body)
            if _looks_like_data_row(r)
            and not _is_column_number_guide_row(r)
            and not _is_summary_lead(r)
            and (first_data_r + idx >= len(row_roles) or row_roles[first_data_r + idx] not in non_booth_roles)
        ]
        if len(drows_indexed) < 3:
            drows_indexed = [
                (first_data_r + idx, r)
                for idx, r in enumerate(raw_body)
                if _looks_like_data_row(r) and not _is_column_number_guide_row(r) and not _is_summary_lead(r)
            ]
        drows = [r for _, r in drows_indexed]
        if len(drows) < 3:
            return {
                "accepted": False,
                "abstained": True,
                "reason": "insufficient_booth_rows",
                "pred": pred,
                "reliability_score": round(reliability, 4),
                "nonconformity_score": 1.0,
                "conformal_q": round(conformal_q, 4),
                "conservation_passed": 0,
                "conservation_checked": len(drows),
                "row_audit": [],
                "rows": None,
                "anomalies": anomalies[:20],
            }

        valid_id = COL_ROLE_V2_TO_ID["valid_votes"]
        total_id = COL_ROLE_V2_TO_ID["total_votes"]
        cand_id = COL_ROLE_V2_TO_ID["candidate_votes"]
        nota_id = COL_ROLE_V2_TO_ID["nota"]
        rej_id = COL_ROLE_V2_TO_ID["rejected_votes"]

        dummy_cols = {
            c
            for c in range(width)
            if col_roles[c] == "dummy_placeholder_candidate"
            and all(not str(r[c] or "").strip() for r in drows)
        }
        start_cands = [c for c in (1, 2, 3) if c < width - 2]
        start_cands.sort(key=lambda c: -float(col_probs[c, cand_id]))

        top_valid_cols = [
            int(c) for c in np.argsort(-col_probs[:, valid_id])[:4] if c >= 3 and col_probs[c, valid_id] >= 0.08
        ]
        best_hyp = None
        fallback_hyp = None

        for valid_c in top_valid_cols:
            for start in start_cands:
                if valid_c - start < 2:
                    continue
                nota_options = [None]
                if valid_c - 1 > start + 1 and (
                    col_roles[valid_c - 1] == "nota" or col_probs[valid_c - 1, nota_id] >= 0.12
                ):
                    nota_options.append(valid_c - 1)
                for nota_before_c in nota_options:
                    cand_end = nota_before_c if nota_before_c is not None else valid_c
                    cand_idxs = [c for c in range(start, cand_end) if c not in dummy_cols]
                    if len(cand_idxs) < 2:
                        continue
                    if nota_before_c is not None:
                        # Test NOTA-inclusive vs NOTA-exclusive consistently across ALL rows (never mix modes row-by-row)
                        passed_incl = 0
                        nontrivial_incl = 0
                        passed_excl = 0
                        nontrivial_excl = 0
                        for r in drows:
                            cvals = [_parse_int(r[c]) for c in cand_idxs]
                            vv = _parse_int(r[valid_c])
                            nv = _parse_int(r[nota_before_c])
                            if any(v is None for v in cvals) or vv is None or vv < 0:
                                continue
                            s_c = sum(cvals)
                            if nv is not None and s_c + nv == vv:
                                passed_incl += 1
                                if vv >= 5:
                                    nontrivial_incl += 1
                            if s_c == vv:
                                passed_excl += 1
                                if vv >= 5:
                                    nontrivial_excl += 1
                        if passed_incl >= passed_excl:
                            passed, nontrivial = passed_incl, nontrivial_incl
                            aux_cols = (nota_before_c,)
                        else:
                            passed, nontrivial = passed_excl, nontrivial_excl
                            aux_cols = ()
                        nota_pref = float(col_probs[nota_before_c, nota_id]) - float(col_probs[nota_before_c, cand_id])
                    else:
                        passed = 0
                        nontrivial = 0
                        for r in drows:
                            cvals = [_parse_int(r[c]) for c in cand_idxs]
                            vv = _parse_int(r[valid_c])
                            if any(v is None for v in cvals) or vv is None or vv < 0:
                                continue
                            if sum(cvals) == vv:
                                passed += 1
                                if vv >= 5:
                                    nontrivial += 1
                        aux_cols = ()
                        nota_pref = 0.0
                    score = (
                        passed / max(1, len(drows)),
                        float(col_probs[valid_c, valid_id]) + float(col_probs[start, cand_id]) + 0.15 * nota_pref,
                    )
                    hyp = (score, "with_valid", start, cand_end, nota_before_c, valid_c, None, passed, cand_idxs, aux_cols)
                    if fallback_hyp is None or score > fallback_hyp[0]:
                        fallback_hyp = hyp
                    if nontrivial >= 3 and passed >= max(3, int(len(drows) * 0.65)):
                        if best_hyp is None or score > best_hyp[0]:
                            best_hyp = hyp

        if best_hyp is None:
            top_tot_cols = [
                int(c) for c in np.argsort(-col_probs[:, total_id])[:3] if c >= 3 and col_probs[c, total_id] >= 0.10
            ]
            for tot_c in top_tot_cols:
                for start in start_cands:
                    if tot_c - start < 3:
                        continue
                    aux_set = []
                    for ac in (tot_c - 2, tot_c - 1):
                        if ac > start + 1 and (
                            col_roles[ac] in ("nota", "rejected_votes")
                            or col_probs[ac, nota_id] >= 0.15
                            or col_probs[ac, rej_id] >= 0.15
                        ):
                            aux_set.append(ac)
                    cand_end = min(aux_set) if aux_set else tot_c
                    if cand_end - start < 2:
                        continue
                    cand_idxs = [c for c in range(start, cand_end) if c not in dummy_cols]
                    passed = 0
                    nontrivial = 0
                    for r in drows:
                        cvals = [_parse_int(r[c]) for c in cand_idxs]
                        tv = _parse_int(r[tot_c])
                        if any(v is None for v in cvals) or tv is None or tv < 0:
                            continue
                        aux_sum = 0
                        ok_aux = True
                        for ac in aux_set:
                            av = _parse_int(r[ac])
                            if av is None and str(r[ac] or "").strip():
                                ok_aux = False
                                break
                            aux_sum += av or 0
                        if ok_aux and sum(cvals) + aux_sum == tv:
                            passed += 1
                            if tv >= 5:
                                nontrivial += 1
                    score = (
                        passed / max(1, len(drows)),
                        float(col_probs[tot_c, total_id]) + float(col_probs[start, cand_id]),
                    )
                    hyp = (score, "omitted_valid", start, cand_end, None, None, tot_c, passed, cand_idxs, tuple(aux_set))
                    if fallback_hyp is None or score > fallback_hyp[0]:
                        fallback_hyp = hyp
                    if nontrivial >= 3 and passed >= max(3, int(len(drows) * 0.65)):
                        if best_hyp is None or score > best_hyp[0]:
                            best_hyp = hyp

        active_hyp = best_hyp or fallback_hyp
        row_audit = []
        if active_hyp is not None:
            _, mode_a, start_a, cand_end_a, nota_b_a, valid_c_a, omitted_t_a, passed_a, cand_idxs_a, aux_cols_a = active_hyp
            target_c = valid_c_a if valid_c_a is not None else omitted_t_a
            for r_idx, r in drows_indexed:
                cvals = [_parse_int(r[c]) for c in cand_idxs_a]
                c_sum = sum(v for v in cvals if v is not None) if all(v is not None for v in cvals) else None
                printed_t = _parse_int(r[target_c]) if target_c is not None else None
                aux_sum = 0
                ok_aux = True
                for ac in aux_cols_a:
                    av = _parse_int(r[ac])
                    if av is None and str(r[ac] or "").strip():
                        ok_aux = False
                        break
                    aux_sum += av or 0
                counted_total = (c_sum + aux_sum) if (c_sum is not None and ok_aux) else None
                ok = counted_total is not None and printed_t is not None and counted_total == printed_t
                delta = (counted_total - printed_t) if (counted_total is not None and printed_t is not None) else None
                row_audit.append(
                    {
                        "Row": r_idx,
                        "Booth": str(r[1] if start_a >= 2 else r[0]),
                        "Row Role": row_roles[r_idx] if r_idx < len(row_roles) else "booth_data",
                        "Counted Sum": counted_total,
                        "Printed Valid/Total": printed_t,
                        "Delta": delta,
                        "Status": "Exact Match" if ok else "CONSERVATION MISMATCH — HOLD",
                    }
                )
            audited_set = {r_idx for r_idx, _ in drows_indexed}
            for an in anomalies:
                ar = int(an["row"])
                if ar not in audited_set and 0 <= ar < len(rows) and (ar < len(row_roles) and row_roles[ar] in ("booth_data", "partial_edge_booth")):
                    audited_set.add(ar)
                    r = rows[ar]
                    cvals = [_parse_int(r[c]) for c in cand_idxs_a]
                    c_sum = sum(v for v in cvals if v is not None) if all(v is not None for v in cvals) else None
                    printed_t = _parse_int(r[target_c]) if target_c is not None else None
                    delta = (c_sum - printed_t) if (c_sum is not None and printed_t is not None) else None
                    row_audit.append(
                        {
                            "Row": ar,
                            "Booth": str(r[1] if start_a >= 2 else r[0]) or f"(row {ar})",
                            "Row Role": row_roles[ar],
                            "Counted Sum": c_sum,
                            "Printed Valid/Total": printed_t,
                            "Delta": delta,
                            "Status": "ANOMALY ON EDGE/STAMPED ROW — HOLD",
                        }
                    )

        def _try_ro_truncation_diagnosis():
            cand_pairs = []
            if active_hyp is not None and active_hyp[1] == "with_valid":
                cand_pairs.append((active_hyp[2], active_hyp[8], active_hyp[5]))
            for vc in top_valid_cols:
                for st in start_cands:
                    if vc - st < 3:
                        continue
                    c_end = (
                        vc - 1
                        if (
                            vc - 1 > st + 1
                            and (col_roles[vc - 1] == "nota" or col_probs[vc - 1, nota_id] >= 0.12)
                        )
                        else vc
                    )
                    c_idxs = [c for c in range(st, c_end) if c not in dummy_cols]
                    if len(c_idxs) >= 3 and (st, c_idxs, vc) not in cand_pairs:
                        cand_pairs.append((st, c_idxs, vc))
            for st_r, c_idxs_r, vc_r in cand_pairs:
                defect = detect_ro_formula_truncation(drows, c_idxs_r, vc_r)
                if defect is None:
                    continue
                m_cut = defect["truncated_at_candidate"]
                n_c = defect["total_candidates"]
                f_headers = []
                for ci in range(st_r):
                    f_headers.append("Serial No." if ci == 0 else ("Polling Station" if ci == 1 else "Station Name"))
                for c_num, ci in enumerate(c_idxs_r, start=1):
                    txt = ""
                    if not mask_headers:
                        for hr in reversed(hdr_slice):
                            if ci < len(hr) and str(hr[ci] or "").strip():
                                cand_s = " ".join(str(hr[ci]).split())
                                if not _METRIC_HDR_RE.search(cand_s) and not re.fullmatch(
                                    r"\d{1,3}", normalize_digits(cand_s)
                                ):
                                    txt = cand_s
                                    break
                    f_headers.append(txt or f"Candidate {c_num}")
                f_headers.extend(
                    [
                        f"Printed Valid (RO First {m_cut} of {n_c})",
                        f"True Sum (All {n_c} Cands)",
                        "Omitted Tail Votes",
                    ]
                )
                f_rows = [f_headers]
                f_audit = []
                for r_idx, r in drows_indexed:
                    cvals = [_parse_int(r[c]) for c in c_idxs_r]
                    printed_v = _parse_int(r[vc_r])
                    true_s = sum(cvals) if all(v is not None for v in cvals) else None
                    omitted = (true_s - printed_v) if (true_s is not None and printed_v is not None) else None
                    pref_match = (
                        all(v is not None for v in cvals)
                        and printed_v is not None
                        and sum(cvals[:m_cut]) == printed_v
                    )
                    f_rows.append(
                        [r[ci] for ci in range(st_r)]
                        + [r[ci] for ci in c_idxs_r]
                        + [
                            str(r[vc_r] or ""),
                            str(true_s) if true_s is not None else "",
                            f"+{omitted}" if (omitted is not None and omitted > 0) else str(omitted or ""),
                        ]
                    )
                    f_audit.append(
                        {
                            "Row": r_idx,
                            "Booth": str(r[1] if st_r >= 2 else r[0]),
                            "Row Role": row_roles[r_idx] if r_idx < len(row_roles) else "booth_data",
                            "Counted Sum": true_s,
                            "Printed Valid/Total": printed_v,
                            "Delta": omitted,
                            "Status": (
                                f"RO =SUM() TRUNCATION (FIRST {m_cut} OF {n_c})"
                                if pref_match
                                else "CONSERVATION MISMATCH — HOLD"
                            ),
                        }
                    )
                return defect, f_rows, f_audit
            return None, None, None

        if best_hyp is None:
            passed_cnt = active_hyp[7] if active_hyp else 0
            pass_rate = passed_cnt / max(1, len(drows))
            nc_score = compute_nonconformity_score(reliability, pass_rate, pred["max_anom_prob"])
            ro_defect, forensic_rows, forensic_audit = _try_ro_truncation_diagnosis()
            return {
                "accepted": False,
                "abstained": True,
                "reason": (
                    f"source_defect:{ro_defect['defect_code']}"
                    if ro_defect is not None
                    else "conservation_gate_abstained"
                ),
                "ro_defect": ro_defect,
                "forensic_rows": forensic_rows,
                "numeric_cells_changed": 0,
                "ocr_source_acceptance": False,
                "pred": pred,
                "reliability_score": round(reliability, 4),
                "nonconformity_score": round(nc_score, 4),
                "conformal_q": round(conformal_q, 4),
                "conservation_passed": passed_cnt,
                "conservation_checked": len(drows),
                "row_audit": forensic_audit if forensic_audit is not None else row_audit,
                "rows": None,
                "anomalies": anomalies[:20],
            }

        _, mode, start, cand_end, nota_before_c, valid_c, omitted_tot_c, passed_cnt, cand_idxs, _ = best_hyp
        pass_rate = passed_cnt / max(1, len(drows))
        nc_score = compute_nonconformity_score(reliability, pass_rate, pred["max_anom_prob"])

        if passed_cnt < len(drows) or nc_score > conformal_q or reliability < min_confidence:
            ro_defect, forensic_rows, forensic_audit = _try_ro_truncation_diagnosis()
            return {
                "accepted": False,
                "abstained": True,
                "reason": (
                    f"source_defect:{ro_defect['defect_code']}"
                    if ro_defect is not None
                    else "conformal_or_row_conservation_abstained"
                ),
                "ro_defect": ro_defect,
                "forensic_rows": forensic_rows,
                "numeric_cells_changed": 0,
                "ocr_source_acceptance": False,
                "pred": pred,
                "reliability_score": round(reliability, 4),
                "nonconformity_score": round(nc_score, 4),
                "conformal_q": round(conformal_q, 4),
                "conservation_passed": passed_cnt,
                "conservation_checked": len(drows),
                "row_audit": forensic_audit if forensic_audit is not None else row_audit,
                "rows": None,
                "anomalies": anomalies[:20],
            }

        anchor_c = valid_c if valid_c is not None else omitted_tot_c
        data_rightmost = anchor_c
        for c in range(anchor_c + 1, width):
            if sum(1 for r in drows if str(r[c] or "").strip()) >= max(1, int(len(drows) * 0.10)):
                data_rightmost = c

        if mode == "with_valid":
            rej_c = next((c for c in range(valid_c + 1, data_rightmost + 1) if col_roles[c] == "rejected_votes"), None)
            nota_after_c = (
                next((c for c in range(valid_c + 1, data_rightmost + 1) if col_roles[c] == "nota"), None)
                if nota_before_c is None
                else None
            )
            tot_c = next((c for c in range(valid_c + 1, data_rightmost + 1) if col_roles[c] == "total_votes"), None)
            ten_c = next((c for c in range(valid_c + 1, data_rightmost + 1) if col_roles[c] == "tendered_votes"), None)
            rightmost = max(x for x in (valid_c, rej_c, nota_after_c, tot_c, ten_c) if x is not None)
        else:
            tot_c = omitted_tot_c
            rej_c = next((c for c in range(cand_end, tot_c) if col_roles[c] == "rejected_votes"), None)
            nota_after_c = next((c for c in range(cand_end, tot_c) if col_roles[c] == "nota"), None)
            ten_c = next((c for c in range(tot_c + 1, data_rightmost + 1) if col_roles[c] == "tendered_votes"), None)
            rightmost = max(x for x in (tot_c, ten_c) if x is not None)

        keep_cols = [c for c in range(rightmost + 1) if c not in dummy_cols]
        headers = []
        cand_num = 0
        for ci in keep_cols:
            if ci < start:
                headers.append("Serial No." if ci == 0 else ("Polling Station" if ci == 1 else "Station Name"))
            elif ci in cand_idxs:
                cand_num += 1
                txt = ""
                if not mask_headers:
                    for hr in reversed(hdr_slice):
                        if ci < len(hr) and str(hr[ci] or "").strip():
                            cand_s = " ".join(str(hr[ci]).split())
                            if not _METRIC_HDR_RE.search(cand_s) and not re.fullmatch(
                                r"\d{1,3}", normalize_digits(cand_s)
                            ):
                                txt = cand_s
                                break
                headers.append(txt or f"Candidate {cand_num}")
            elif ci == nota_before_c or ci == nota_after_c:
                headers.append("NOTA")
            elif ci == valid_c:
                headers.append("Total of Valid Votes")
            elif ci == rej_c:
                headers.append("No. of Rejected Votes")
            elif ci == tot_c:
                headers.append("Total Votes")
            elif ci == ten_c:
                headers.append("Tendered Votes")
            else:
                headers.append(col_roles[ci].replace("_", " ").title())

        canonical_rows = [headers] + [[r[ci] for ci in keep_cols] for r in drows]
        return {
            "accepted": True,
            "abstained": False,
            "layout": mode,
            "pred": pred,
            "reliability_score": round(reliability, 4),
            "nonconformity_score": round(nc_score, 4),
            "conformal_q": round(conformal_q, 4),
            "conservation_passed": passed_cnt,
            "conservation_checked": len(drows),
            "numeric_cells_changed": 0,
            "ocr_source_acceptance": False,
            "dummy_cols_stripped": sorted(dummy_cols),
            "row_audit": row_audit,
            "rows": canonical_rows,
            "anomalies": anomalies[:20],
        }

    def render_crop_48x192_pil(gray_arr: np.ndarray) -> np.ndarray:
        if gray_arr.size == 0:
            return np.full((48, 192), 255, dtype=np.uint8)
        h, w = gray_arr.shape[:2]
        scale = min(44.0 / max(1, h), 186.0 / max(1, w))
        nw = max(1, min(188, round(w * scale)))
        nh = max(1, min(46, round(h * scale)))
        im = Image.fromarray(gray_arr.astype(np.uint8), mode="L")
        resample = Image.Resampling.BILINEAR if hasattr(Image, "Resampling") else Image.BILINEAR
        resized = np.asarray(im.resize((nw, nh), resample=resample), dtype=np.uint8)
        canvas = np.full((48, 192), 255, dtype=np.uint8)
        y0 = (48 - nh) // 2
        x0 = (192 - nw) // 2
        canvas[y0 : y0 + nh, x0 : x0 + nw] = resized
        return canvas

    def ctc_decode_with_confidence(logits_seq: np.ndarray):
        probs = _np_softmax(logits_seq, axis=-1)
        ids = probs.argmax(axis=-1).tolist()
        confs = probs.max(axis=-1).tolist()
        out = []
        char_confs = []
        prev = 0
        for idx, p in zip(ids, confs):
            if idx != 0 and idx != prev:
                ch = VISION_IDX_TO_CHAR.get(idx)
                if ch:
                    out.append(ch)
                    char_confs.append(float(p))
            prev = idx
        text = "".join(out).strip()
        conf = float(np.mean(char_confs)) if char_confs else float(np.mean(confs))
        return text, round(conf, 4)

    class NumpyVisualCellNetV2:
        """Pure-NumPy Residual CNN + 2-layer BiGRU-CTC + Blank + 4-Way Orientation runtime (8.39 MB safetensors)."""

        POOLS = ((2, 2), (2, 2), (2, 1), (2, 1), (3, 1))

        def __init__(self, weights: dict):
            self.w = weights
            self.folded = []
            for idx in range(5):
                pf = f"stem.{idx}."
                fw1, fb1 = self._fold_bn(
                    weights[pf + "conv1.weight"],
                    weights[pf + "bn1.weight"],
                    weights[pf + "bn1.bias"],
                    weights[pf + "bn1.running_mean"],
                    weights[pf + "bn1.running_var"],
                )
                fw2, fb2 = self._fold_bn(
                    weights[pf + "conv2.weight"],
                    weights[pf + "bn2.weight"],
                    weights[pf + "bn2.bias"],
                    weights[pf + "bn2.running_mean"],
                    weights[pf + "bn2.running_var"],
                )
                skip_w = weights.get(pf + "skip.weight")
                skip_wt = np.ascontiguousarray(skip_w[:, :, 0, 0].T) if skip_w is not None else None
                fw1_2d = np.ascontiguousarray(fw1.transpose(2, 3, 1, 0).reshape(-1, fb1.shape[0]))
                fw2_2d = np.ascontiguousarray(fw2.transpose(2, 3, 1, 0).reshape(-1, fb2.shape[0]))
                self.folded.append((fw1_2d, np.ascontiguousarray(fb1), fw2_2d, np.ascontiguousarray(fb2), skip_wt))

        @staticmethod
        def _fold_bn(cw, bw, bb, bm, bv, eps=1e-5):
            sc = bw / np.sqrt(bv + eps)
            return cw * sc[:, None, None, None], bb - bm * sc

        @classmethod
        def from_safetensors_bytes(cls, raw: bytes):
            hlen = struct.unpack("<Q", raw[:8])[0]
            hdr = json.loads(raw[8 : 8 + hlen])
            base = 8 + hlen
            dt_map = {"F16": np.float16, "F32": np.float32, "I64": np.int64}
            weights = {}
            for k, info in hdr.items():
                if k == "__metadata__" or info["dtype"] not in dt_map:
                    continue
                s, e = info["data_offsets"]
                dt = dt_map[info["dtype"]]
                cnt = (e - s) // np.dtype(dt).itemsize
                arr = np.frombuffer(raw, dtype=dt, count=cnt, offset=base + s).reshape(info["shape"])
                weights[k] = arr.astype(np.float32) if dt != np.int64 else arr
            return cls(weights)

        @staticmethod
        def _conv3x3(x_nhwc, fw_2d, fb):
            bsz, h, w, cin = x_nhwc.shape
            xp = np.pad(x_nhwc, ((0, 0), (1, 1), (1, 1), (0, 0)))
            cols = np.lib.stride_tricks.sliding_window_view(xp, (3, 3), axis=(1, 2))
            cols = np.ascontiguousarray(cols.transpose(0, 1, 2, 4, 5, 3)).reshape(bsz * h * w, 9 * cin)
            out = cols @ fw_2d
            out += fb
            return out.reshape(bsz, h, w, fb.shape[0])

        @staticmethod
        def _maxpool_nhwc(x_nhwc, ph, pw):
            bsz, h, w, c = x_nhwc.shape
            return x_nhwc.reshape(bsz, h // ph, ph, w // pw, pw, c).max(axis=(2, 4))

        def _gru_dir(self, inp, layer: int, sfx: str):
            wih = np.ascontiguousarray(self.w[f"rnn.weight_ih_l{layer}{sfx}"].T)
            whh = np.ascontiguousarray(self.w[f"rnn.weight_hh_l{layer}{sfx}"].T)
            bih = self.w[f"rnn.bias_ih_l{layer}{sfx}"]
            bhh = self.w[f"rnn.bias_hh_l{layer}{sfx}"]
            bsz, steps_n, _ = inp.shape
            hx = np.zeros((bsz, 256), dtype=np.float32)
            outs = []
            proj_x = _np_linear(inp, wih, bih)
            order = range(steps_n) if not sfx else range(steps_n - 1, -1, -1)
            for t in order:
                gi = proj_x[:, t, :]
                gh = hx @ whh + bhh
                i_r, i_z, i_n = np.split(gi, 3, axis=-1)
                h_r, h_z, h_n = np.split(gh, 3, axis=-1)
                r = _np_sigmoid(i_r + h_r)
                z = _np_sigmoid(i_z + h_z)
                n = np.tanh(i_n + r * h_n)
                hx = n + z * (hx - n)
                outs.append(hx)
            if sfx:
                outs.reverse()
            return np.stack(outs, axis=1)

        def forward_raw_batch(self, crops_48x192: list, batch_size: int = 32):
            if not crops_48x192:
                return (
                    np.zeros((0, 48, len(VISION_CHARS) + 1), dtype=np.float32),
                    np.zeros((0, 4), dtype=np.float32),
                    np.zeros((0,), dtype=np.float32),
                )
            all_ctc, all_ori, all_blk = [], [], []
            for start_i in range(0, len(crops_48x192), batch_size):
                chunk = crops_48x192[start_i : start_i + batch_size]
                prepared = np.stack(
                    [c if c.shape == (48, 192) else render_crop_48x192_pil(c) for c in chunk],
                    axis=0,
                )
                h = (1.0 - prepared.astype(np.float32) / 255.0)[:, :, :, None]
                for idx, (ph, pw) in enumerate(self.POOLS):
                    fw1_2d, fb1, fw2_2d, fb2, skip_wt = self.folded[idx]
                    u = _np_gelu(self._conv3x3(h, fw1_2d, fb1))
                    if skip_wt is not None:
                        bsz_s, hs, ws, cs = h.shape
                        sk = (np.ascontiguousarray(h).reshape(-1, cs) @ skip_wt).reshape(bsz_s, hs, ws, skip_wt.shape[1])
                    else:
                        sk = h
                    h = self._maxpool_nhwc(_np_gelu(self._conv3x3(u, fw2_2d, fb2) + sk), ph, pw)

                seq = h[:, 0, :, :]
                for layer in (0, 1):
                    fwd = self._gru_dir(seq, layer, "")
                    bwd = self._gru_dir(seq, layer, "_reverse")
                    seq = np.concatenate([fwd, bwd], axis=-1)

                pooled = seq.mean(axis=1)
                all_ctc.append(seq @ self.w["ctc_head.weight"].T + self.w["ctc_head.bias"])
                all_ori.append(pooled @ self.w["orient_head.weight"].T + self.w["orient_head.bias"])
                all_blk.append((pooled @ self.w["blank_head.weight"].T + self.w["blank_head.bias"]).squeeze(-1))
            return (
                np.concatenate(all_ctc, axis=0),
                np.concatenate(all_ori, axis=0),
                np.concatenate(all_blk, axis=0),
            )

        def recognize_batch(self, crops_48x192: list, auto_upright: bool = True, batch_size: int = 32) -> list:
            if not crops_48x192:
                return []
            ctc_np, ori_np, blk_np = self.forward_raw_batch(crops_48x192, batch_size=batch_size)

            results = []
            for j in range(len(crops_48x192)):
                p_blank = float(_np_sigmoid(blk_np[j]))
                ori_deg = int(np.argmax(ori_np[j])) * 90
                if p_blank >= 0.50:
                    results.append(
                        {
                            "text": "",
                            "confidence": round(p_blank, 4),
                            "is_blank": True,
                            "p_blank": round(p_blank, 4),
                            "orient_deg": ori_deg,
                        }
                    )
                else:
                    txt, conf = ctc_decode_with_confidence(ctc_np[j])
                    if auto_upright and ori_deg in (90, 180, 270):
                        raw_arr = np.asarray(crops_48x192[j], dtype=np.uint8)
                        k_ccw = (ori_deg // 90) % 4
                        if ori_deg == 180:
                            upright = render_crop_48x192_pil(np.rot90(raw_arr, k=2))
                        else:
                            ink_mask = raw_arr < 235
                            if np.any(ink_mask):
                                ys_i, xs_i = np.where(ink_mask)
                                tight = raw_arr[
                                    max(0, int(ys_i.min()) - 2) : int(ys_i.max()) + 3,
                                    max(0, int(xs_i.min()) - 2) : int(xs_i.max()) + 3,
                                ]
                                upright = render_crop_48x192_pil(np.rot90(tight, k=k_ccw))
                            else:
                                upright = render_crop_48x192_pil(np.rot90(raw_arr, k=k_ccw))
                        retry = self.recognize_batch([upright], auto_upright=False)[0]
                        if retry["text"] and not retry["is_blank"]:
                            txt = retry["text"]
                            conf = retry["confidence"]
                    results.append(
                        {
                            "text": txt,
                            "confidence": conf,
                            "is_blank": False,
                            "p_blank": round(p_blank, 4),
                            "orient_deg": ori_deg,
                        }
                    )
            return results

    def _fetch_bytes(url: str) -> bytes:
        if sys.platform == "emscripten":
            with urllib.request.urlopen(url, timeout=60) as resp:
                return resp.read()
        req = urllib.request.Request(url, headers={"User-Agent": "Form20Former-WASM/2.0"})
        with urllib.request.urlopen(req, timeout=60) as resp:
            return resp.read()

    async def _fetch_bytes_async(url: str) -> bytes:
        if sys.platform == "emscripten":
            import js

            resp = await js.fetch(url)
            if not resp.ok:
                raise RuntimeError(f"HTTP {resp.status} fetching {url}")
            ab = await resp.arrayBuffer()
            return bytes(js.Uint8Array.new(ab).to_py())
        return _fetch_bytes(url)

    _MODEL_CACHE = {}

    async def load_axial_nano() -> NumpyPollSheetFormer:
        if "axial" not in _MODEL_CACHE:
            _MODEL_CACHE["axial"] = NumpyPollSheetFormer.from_npz_bytes(
                await _fetch_bytes_async(NANO_NPZ_URL), conformal_q=0.35
            )
        return _MODEL_CACHE["axial"]

    async def load_visual_cell_v2() -> NumpyVisualCellNetV2:
        if "vcell" not in _MODEL_CACHE:
            _MODEL_CACHE["vcell"] = NumpyVisualCellNetV2.from_safetensors_bytes(
                await _fetch_bytes_async(CELL_ST_URL)
            )
        return _MODEL_CACHE["vcell"]

    def _bands(values: np.ndarray, threshold: float, gap: int = 4) -> list:
        groups = []
        for i, val in enumerate(values):
            if val <= threshold:
                continue
            if not groups or i - groups[-1][-1] > gap:
                groups.append([i])
            else:
                groups[-1].append(i)
        return [round(sum(g) / len(g)) for g in groups]

    def extract_coordinate_stream_from_pdf_bytes(pdf_bytes: bytes, page_index: int = 0):
        """Production coordinate-stream virtual grid recovery (handles ruled, rotated 90/180/270, and borderless PDFs)."""
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
        try:
            n_pages = len(doc)
            if page_index < 0 or page_index >= n_pages:
                return [], n_pages, None, None
            page = doc[page_index]
            prev_pix = page.get_pixmap(dpi=140, colorspace=pymupdf.csGRAY)
            preview_gray = np.frombuffer(prev_pix.samples, dtype=np.uint8).reshape(prev_pix.height, prev_pix.width).copy()

            raw_words = page.get_text("words")
            rot = int(page.rotation or 0) % 360
            mb = page.mediabox
            mb_w, mb_h = float(mb.width), float(mb.height)

            def _to_visual_xy(x0, y0, x1, y1):
                if rot == 90:
                    return (mb_h - y1, x0, mb_h - y0, x1)
                if rot == 270:
                    return (y0, mb_w - x1, y1, mb_w - x0)
                if rot == 180:
                    return (mb_w - x1, mb_h - y1, mb_w - x0, mb_h - y0)
                return (x0, y0, x1, y1)

            def _render_scan_gray():
                spix = page.get_pixmap(dpi=200, colorspace=pymupdf.csGRAY)
                return np.frombuffer(spix.samples, dtype=np.uint8).reshape(spix.height, spix.width).copy()

            raw_filtered = []
            for x0, y0, x1, y1, text, *_ in raw_words:
                t = " ".join(str(text or "").split())
                if not t or _UNDERSCORE_RE.fullmatch(t):
                    continue
                raw_filtered.append((float(x0), float(y0), float(x1), float(y1), t))

            if len(raw_filtered) < 20:
                return [], n_pages, preview_gray, _render_scan_gray()

            need_rot_map = False
            if rot in (90, 270):
                tall_cnt = sum(
                    1 for x0, y0, x1, y1, t in raw_filtered if len(t) >= 3 and (y1 - y0) > (x1 - x0) * 1.15
                )
                wide_cnt = sum(
                    1 for x0, y0, x1, y1, t in raw_filtered if len(t) >= 3 and (x1 - x0) > (y1 - y0) * 1.15
                )
                need_rot_map = tall_cnt > wide_cnt
            elif rot == 180:
                need_rot_map = True

            words = [
                (*(_to_visual_xy(x0, y0, x1, y1) if need_rot_map else (x0, y0, x1, y1)), t)
                for x0, y0, x1, y1, t in raw_filtered
            ]
            words.sort(key=lambda w: ((w[1] + w[3]) * 0.5, w[0]))
            med_h = float(np.median([max(4.0, w[3] - w[1]) for w in words]))
            y_tol = max(3.0, med_h * 0.55)
            lines = []
            line_ys = []
            for w in words:
                yc = (w[1] + w[3]) * 0.5
                if lines and abs(yc - line_ys[-1]) <= y_tol:
                    lines[-1].append(w)
                    line_ys[-1] = float(np.mean([(x[1] + x[3]) * 0.5 for x in lines[-1]]))
                else:
                    lines.append([w])
                    line_ys.append(yc)
            for ln in lines:
                ln.sort(key=lambda w: w[0])

            data_line_idxs = []
            for idx, ln in enumerate(lines):
                norm_toks = [normalize_digits(w[4]) for w in ln]
                int_cnt = sum(1 for t in norm_toks if _INT_TOKEN_RE.fullmatch(t))
                if int_cnt >= 5 and _BOOTH_LEAD_RE.fullmatch(norm_toks[0]):
                    data_line_idxs.append(idx)
            if len(data_line_idxs) < 3:
                return [], n_pages, preview_gray, _render_scan_gray()

            first_data = data_line_idxs[0]
            last_data = data_line_idxs[-1]
            num_xs = []
            lead_xs = []
            for idx in data_line_idxs:
                ln = lines[idx]
                lead_xs.append(ln[0][0])
                for w in ln[1:]:
                    nt = normalize_digits(w[4])
                    if _INT_TOKEN_RE.fullmatch(nt) or nt in ("-", "–", "—"):
                        num_xs.append((w[0] + w[2]) * 0.5)
            if len(num_xs) < 12:
                return [], n_pages, preview_gray, _render_scan_gray()

            gaps = []
            for idx in data_line_idxs[:25]:
                ln = lines[idx]
                for a, b in itertools.pairwise(ln):
                    if _INT_TOKEN_RE.fullmatch(normalize_digits(a[4])) and _INT_TOKEN_RE.fullmatch(
                        normalize_digits(b[4])
                    ):
                        g = ((b[0] + b[2]) * 0.5) - ((a[0] + a[2]) * 0.5)
                        if g > 6.0:
                            gaps.append(g)
            min_gap = float(np.percentile(gaps, 15)) if gaps else 24.0
            x_tol = max(6.0, min(18.0, min_gap * 0.42))

            sv = sorted(num_xs)
            clusters = [[sv[0]]]
            for v in sv[1:]:
                if v - float(np.median(clusters[-1])) <= x_tol:
                    clusters[-1].append(v)
                else:
                    clusters.append([v])
            min_support = max(2, int(len(data_line_idxs) * 0.20))
            num_centers = [float(np.median(c)) for c in clusters if len(c) >= min_support]
            if len(num_centers) < 4:
                return [], n_pages, preview_gray, _render_scan_gray()

            lead_x = float(np.median(lead_xs))
            has_mid_text = False
            mid_xs = []
            for idx in data_line_idxs[:25]:
                for w in lines[idx][1:]:
                    xc = (w[0] + w[2]) * 0.5
                    if lead_x + 12.0 < xc < num_centers[0] - x_tol and re.search(r"[A-Za-z\u0900-\u0d7f]", w[4]):
                        mid_xs.append(xc)
            if len(mid_xs) >= max(2, int(min(25, len(data_line_idxs)) * 0.40)):
                has_mid_text = True

            col_centers = [lead_x] + ([float(np.median(mid_xs))] if has_mid_text else []) + num_centers
            n_cols = len(col_centers)
            if n_cols < 5 or n_cols > MAX_COLS:
                return [], n_pages, preview_gray, _render_scan_gray()

            max_x = max(float(page.rect.width), max(w[2] for w in words) + 24.0)
            bounds = []
            for ci, cx in enumerate(col_centers):
                left = 0.0 if ci == 0 else (col_centers[ci - 1] + cx) * 0.5
                right = max_x if ci == n_cols - 1 else (cx + col_centers[ci + 1]) * 0.5
                bounds.append((left, right))

            def _assign_line(ln):
                cells = [[] for _ in range(n_cols)]
                for x0, y0, x1, y1, tok in ln:
                    xc = (x0 + x1) * 0.5
                    ci = next((i for i, (lft, rgt) in enumerate(bounds) if lft <= xc <= rgt), None)
                    if ci is None:
                        ci = int(np.argmin([abs(xc - c) for c in col_centers]))
                    cells[ci].append(tok)
                return [(" ".join(c).strip() if c else "") for c in cells]

            hdr_start = max(0, first_data - 8)
            kept_hdr_lines = []
            prev_y = line_ys[first_data]
            for h_idx in range(first_data - 1, hdr_start - 1, -1):
                ln = lines[h_idx]
                joined = " ".join(w[4] for w in ln)
                if re.search(
                    r"conduct\s+of\s+election|statutory\s+rules|final\s+result\s+sheet|"
                    r"election\s+to\s+the|total\s+no\.?\s*of\s+electors|\bform\s*[-:]?\s*20\b",
                    joined,
                    re.IGNORECASE,
                ):
                    break
                if prev_y - line_ys[h_idx] > max(45.0, med_h * 5.5) and kept_hdr_lines:
                    break
                kept_hdr_lines.append(ln)
                prev_y = line_ys[h_idx]
            kept_hdr_lines.reverse()

            r0 = [""] * n_cols
            r1 = [""] * n_cols
            lead_cols = 2 if has_mid_text else 1
            r0[0] = "Serial No. of Polling Station"
            if has_mid_text:
                r0[1] = "Name of Polling Station"
            col_hdr_words = [[] for _ in range(n_cols)]
            for ln in kept_hdr_lines:
                assigned = _assign_line(ln)
                for ci, txt in enumerate(assigned):
                    if txt and not re.fullmatch(r"total\s+valid\s+votes\s+cast\s+in\s+favou?r\s+of", txt, re.IGNORECASE):
                        col_hdr_words[ci].append(txt)
            for ci in range(n_cols):
                merged = " ".join(col_hdr_words[ci]).strip()
                if ci < lead_cols:
                    if merged:
                        r0[ci] = merged
                else:
                    low = merged.lower()
                    if any(k in low for k in ("valid", "reject", "nota", "total", "tender")):
                        r0[ci] = merged
                    else:
                        r1[ci] = merged
            r0[lead_cols] = "No. of Valid votes cast in favour of"

            rows_out = [r0, r1]
            end_idx = min(len(lines), last_data + 6)
            for idx in range(first_data, end_idx):
                ln = lines[idx]
                norm_toks = [normalize_digits(w[4]) for w in ln]
                int_cnt = sum(1 for t in norm_toks if _INT_TOKEN_RE.fullmatch(t))
                joined = " ".join(w[4] for w in ln)
                if idx <= last_data or (int_cnt >= 3 and _SUMMARY_LABEL_RE.search(joined)):
                    rows_out.append(_assign_line(ln))

            if len(rows_out) < 5:
                return [], n_pages, preview_gray, _render_scan_gray()
            return rows_out, n_pages, preview_gray, None
        finally:
            doc.close()

    def _estimate_skew_proj(gray_in: np.ndarray, max_angle: float = 6.0) -> float:
        """Fast projection-variance deskew (-6..+6 deg) on downscaled adaptive binary (~25 ms vs 9,000 ms Hough)."""
        h, w = gray_in.shape[:2]
        scale = min(1.0, 800.0 / max(1, max(h, w)))
        small = (
            cv2.resize(gray_in, (max(32, int(w * scale)), max(32, int(h * scale))), interpolation=cv2.INTER_AREA)
            if scale < 1.0
            else gray_in
        )
        sh, sw = small.shape[:2]
        sbin = cv2.adaptiveThreshold(small, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 21, 10)
        center = (sw / 2.0, sh / 2.0)

        def _score(ang: float) -> float:
            if abs(ang) < 1e-4:
                rot = sbin
            else:
                rot = cv2.warpAffine(
                    sbin, cv2.getRotationMatrix2D(center, ang, 1.0), (sw, sh), flags=cv2.INTER_LINEAR, borderValue=0
                )
            return float(np.var(rot.sum(axis=1, dtype=np.float64)))

        best_c = float(max(np.arange(-max_angle, max_angle + 0.01, 0.5), key=_score))
        best_f = float(max(np.arange(best_c - 0.5, best_c + 0.501, 0.08), key=_score))
        return round(best_f, 3)

    def _detect_single_orientation_grid(gray_in: np.ndarray):
        """Fast OpenCV ruled-table detector with projection-variance deskew, table-band verticals, and line erasure."""
        if hasattr(cv2, "setNumThreads"):
            cv2.setNumThreads(1)
        gray = cv2.cvtColor(gray_in, cv2.COLOR_BGR2GRAY) if gray_in.ndim == 3 else gray_in
        h, w = gray.shape[:2]
        angle = _estimate_skew_proj(gray, max_angle=6.0)
        if abs(angle) > 0.05:
            mat = cv2.getRotationMatrix2D((w / 2.0, h / 2.0), angle, 1.0)
            gray = cv2.warpAffine(gray, mat, (w, h), flags=cv2.INTER_LINEAR, borderValue=255)
        binary = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 31, 14
        )
        hk = cv2.getStructuringElement(cv2.MORPH_RECT, (max(25, w // 14), 1))
        horiz = cv2.morphologyEx(binary, cv2.MORPH_OPEN, hk)

        ys = []
        for h_frac in (0.45, 0.35, 0.25):
            ys = _bands((horiz > 0).sum(axis=1), w * h_frac, gap=4)
            if len(ys) >= 5:
                break
        if len(ys) < 5 or len(ys) > 170:
            return None

        top_y, bot_y = ys[0], ys[-1]
        table_h = max(1, bot_y - top_y)
        y_lo = max(0, top_y - 3)
        y_hi = min(h, bot_y + 4)
        h_cols = np.flatnonzero((horiz[y_lo:y_hi, :] > 0).sum(axis=0) >= max(2, len(ys) // 3))
        if len(h_cols) < 20:
            return None
        x_left, x_right = int(h_cols[0]), int(h_cols[-1])

        # Vertical morphology strictly inside the detected table y-band (handles short final pages accurately!)
        tbl_bin = binary[y_lo:y_hi, :]
        med_rh = float(np.median(np.diff(ys))) if len(ys) >= 3 else 20.0
        vk_len = max(22, max(int(med_rh * 2.4), min(80, table_h // 5)))
        vk = cv2.getStructuringElement(cv2.MORPH_RECT, (1, vk_len))
        vert_band = cv2.morphologyEx(tbl_bin, cv2.MORPH_OPEN, vk)

        xs = []
        for v_frac in (0.35, 0.25, 0.16, 0.10):
            xs = [
                x
                for x in _bands((vert_band > 0).sum(axis=0), table_h * v_frac, gap=5)
                if x_left - 10 <= x <= x_right + 10
            ]
            if len(xs) >= 6:
                break
        if xs:
            if xs[0] - x_left > 18:
                xs = [x_left] + xs
            if x_right - xs[-1] > 18:
                xs = xs + [x_right]

        if len(xs) < 6 or len(xs) > 56:
            return None

        vert_full = np.zeros_like(horiz)
        vert_full[y_lo:y_hi, :] = vert_band
        cleaned_gray = gray.copy()
        grid_mask = cv2.dilate(horiz | vert_full, np.ones((3, 3), np.uint8)) > 0
        cleaned_gray[grid_mask] = 255
        return {
            "gray": gray,
            "cleaned_gray": cleaned_gray,
            "xs": xs,
            "ys": ys,
            "deskew_degrees": round(angle, 3),
            "n_cols": len(xs) - 1,
            "n_rows": len(ys) - 1,
        }

    def _decode_en_ctc_text(probs: np.ndarray) -> str:
        ids = probs.argmax(axis=-1)
        out = []
        prev = 0
        n_ch = len(EN_OCR_CHARS)
        for idx in ids:
            ii = int(idx)
            if ii != 0 and ii != prev and ii < n_ch:
                out.append(EN_OCR_CHARS[ii])
            prev = ii
        return "".join(out).strip()

    def _decode_en_ctc_numeric(probs: np.ndarray) -> str:
        """CTC decode for numeric vote cells: preserves CTC blank probability and folds homoglyphs into 0-9."""
        t_steps = probs.shape[0]
        p_blank = probs[:, 0]
        d_probs = np.zeros((t_steps, 10), dtype=np.float32)
        for d_i, idxs in EN_OCR_FOLD_MAP.items():
            d_probs[:, d_i] = probs[:, idxs].sum(axis=-1)
        ids = []
        for t in range(t_steps):
            if float(p_blank[t]) >= 0.50:
                ids.append(0)
            else:
                best_d = int(np.argmax(d_probs[t]))
                if float(d_probs[t, best_d]) >= 0.08:
                    ids.append(best_d + 1)
                else:
                    raw_id = int(np.argmax(probs[t]))
                    ids.append(EN_OCR_DIGIT_INDICES.index(raw_id) + 1 if raw_id in EN_OCR_DIGIT_INDICES else 0)
        out = []
        prev = 0
        for idx in ids:
            if idx != 0 and idx != prev:
                out.append(str(idx - 1))
            prev = idx
        return "".join(out)

    def _clean_and_tight_crop(sub: np.ndarray):
        """Remove tiny isolated dust and 1-2px residual border specks, returning tight grayscale ink crop or None (blank)."""
        h, w = sub.shape[:2]
        if h < 4 or w < 4:
            return None
        med = int(np.median(sub))
        thr = min(195, max(120, med - 28))
        ink = (sub < thr).astype(np.uint8)
        n_cc, labels, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
        keep = np.zeros_like(ink)
        kept_any = False
        for ci in range(1, n_cc):
            x, y, cw, ch, area = stats[ci]
            if area < 4:
                continue
            touches_border = x == 0 or y == 0 or (x + cw) == w or (y + ch) == h
            if touches_border and (cw <= 2 or ch <= 2) and area < 25:
                continue
            keep[labels == ci] = 1
            kept_any = True
        if not kept_any:
            return None
        ry, rx = np.where(keep > 0)
        ih = int(ry.max() - ry.min() + 1)
        iw = int(rx.max() - rx.min() + 1)
        pad_y = max(2, int(0.18 * ih))
        pad_x = max(3, int(0.25 * ih))
        y0 = max(0, int(ry.min()) - pad_y)
        y1 = min(h, int(ry.max()) + pad_y + 1)
        x0 = max(0, int(rx.min()) - pad_x)
        x1 = min(w, int(rx.max()) + pad_x + 1)
        out = sub.copy()
        out[(ink > 0) & (keep == 0)] = med
        return out[y0:y1, x0:x1], (ih, iw)

    def _split_header_lines(sub: np.ndarray) -> list:
        """Split tall multi-line column header cells into horizontal single-line crops."""
        h, w = sub.shape[:2]
        if h < 20:
            res = _clean_and_tight_crop(sub)
            return [res[0]] if res is not None else []
        med = int(np.median(sub))
        ink = (sub < min(195, max(120, med - 25))).astype(np.uint8)
        row_sum = ink.sum(axis=1)
        lines = []
        in_line = False
        y_start = 0
        for y in range(h):
            if row_sum[y] >= 2 and not in_line:
                in_line = True
                y_start = y
            elif row_sum[y] < 2 and in_line:
                if y - y_start >= 5:
                    lines.append((max(0, y_start - 2), min(h, y + 2)))
                in_line = False
        if in_line and h - y_start >= 5:
            lines.append((max(0, y_start - 2), h))
        crops = []
        for y0, y1 in lines:
            res = _clean_and_tight_crop(sub[y0:y1, :])
            if res is not None:
                crops.append(res[0])
        return crops

    def _prep_ppocr_crop(s: np.ndarray, target_w: int = 64, target_h: int = 48) -> np.ndarray:
        h, w = s.shape[:2]
        scale = min(float(target_h) / max(1, h), float(target_w) / max(1, w))
        nw = max(1, min(target_w, round(w * scale)))
        nh = max(1, min(target_h, round(h * scale)))
        res = cv2.resize(s, (nw, nh), interpolation=cv2.INTER_CUBIC if scale > 1.0 else cv2.INTER_AREA)
        bg = int(np.percentile(s, 90)) if s.size else 255
        pad_val = max(242, bg) if target_w >= 80 else bg
        canvas = np.full((target_h, target_w), pad_val, dtype=np.uint8)
        y0 = (target_h - nh) // 2
        canvas[y0 : y0 + nh, :nw] = res
        x = (canvas.astype(np.float32) / 255.0 - 0.5) / 0.5
        return np.stack([x, x, x], axis=0)

    def _crop_descriptor(tc: np.ndarray, sz: tuple = (16, 16)) -> np.ndarray:
        d = (255.0 - cv2.resize(tc, sz, interpolation=cv2.INTER_AREA).astype(np.float32)).ravel()
        d -= d.mean()
        nrm = float(np.linalg.norm(d))
        return (d / nrm) if nrm > 1e-6 else d

    class FastScanOcrEngine:
        """Cross-platform ONNX scan reader: onnxruntime-web (WASM SIMD) in browser, onnxruntime/cv2.dnn on desktop."""

        def __init__(self, backend: str, sess, *, in_name: str = "x", out_name: str = "", ort_mod=None):
            self.backend = backend
            self.sess = sess
            self.in_name = in_name
            self.out_name = out_name
            self.ort_mod = ort_mod

        async def run_batch(self, batch_np: np.ndarray) -> np.ndarray:
            arr = np.ascontiguousarray(batch_np, dtype=np.float32)
            if self.backend == "ort_web":
                import js
                from pyodide.ffi import to_js

                bsz, ch, hh, ww = arr.shape
                buf_js = to_js(memoryview(arr.ravel()))
                t_in = None
                out_t = None
                try:
                    f32 = js.Float32Array.new(buf_js.buffer, buf_js.byteOffset, arr.size)
                    t_in = self.ort_mod.Tensor.new("float32", f32, to_js([bsz, ch, hh, ww]))
                    feeds = js.Object.fromEntries(to_js([[self.in_name, t_in]]))
                    res = await self.sess.run(feeds)
                    out_t = getattr(res, self.out_name)
                    dims = [int(d) for d in out_t.dims]
                    return np.array(out_t.data.to_py(), dtype=np.float32).reshape(dims)
                finally:
                    if t_in is not None and hasattr(t_in, "dispose"):
                        t_in.dispose()
                    if out_t is not None and hasattr(out_t, "dispose"):
                        out_t.dispose()
            if self.backend == "ort_py":
                return self.sess.run(None, {self.in_name: arr})[0]
            # Desktop OpenCV DNN fallback
            self.sess.setInput(arr)
            return self.sess.forward()

    _SCAN_OCR_SINGLETON = {}

    async def load_fast_scan_ocr() -> FastScanOcrEngine:
        if "engine" in _SCAN_OCR_SINGLETON:
            return _SCAN_OCR_SINGLETON["engine"]
        if sys.platform == "emscripten":
            import js
            from pyodide.ffi import to_js

            ort = await js.eval(f'import("{ORT_WEB_CDN_BASE}ort.min.mjs")')
            ort.env.wasm.wasmPaths = ORT_WEB_CDN_BASE
            ort.env.wasm.numThreads = 1
            ort.env.wasm.simd = True
            resp = await js.fetch(EN_PPOCR_ONNX_URL)
            if not resp.ok:
                raise RuntimeError(f"HTTP {resp.status} fetching ONNX scan reader")
            ab = await resp.arrayBuffer()
            u8 = js.Uint8Array.new(ab)
            opts = to_js({"executionProviders": ["wasm"]}, dict_converter=js.Object.fromEntries)
            sess = await ort.InferenceSession.create(u8, opts)
            eng = FastScanOcrEngine(
                "ort_web",
                sess,
                in_name=str(sess.inputNames[0]),
                out_name=str(sess.outputNames[0]),
                ort_mod=ort,
            )
            _SCAN_OCR_SINGLETON["engine"] = eng
            return eng

        raw = _fetch_bytes(EN_PPOCR_ONNX_URL)
        try:
            import onnxruntime as ort_py

            sess = ort_py.InferenceSession(raw, providers=["CPUExecutionProvider"])
            eng = FastScanOcrEngine("ort_py", sess, in_name=sess.get_inputs()[0].name)
        except ImportError:
            import os
            import tempfile

            with tempfile.NamedTemporaryFile(suffix=".onnx", delete=False) as tf:
                tf.write(raw)
                tmp_p = tf.name
            try:
                net = cv2.dnn.readNetFromONNX(tmp_p)
            finally:
                try:
                    os.unlink(tmp_p)
                except OSError:
                    pass
            eng = FastScanOcrEngine("cv2_dnn", net)
        _SCAN_OCR_SINGLETON["engine"] = eng
        return eng

    def new_scan_ocr_cache() -> dict:
        return {
            "narrow_vecs": [],
            "narrow_ratios": [],
            "narrow_probs": [],
            "hdr_vecs": [],
            "hdr_ratios": [],
            "hdr_texts": [],
        }

    async def extract_visual_grid_from_gray_async(
        gray: np.ndarray,
        ocr_engine: FastScanOcrEngine,
        *,
        scan_cache: dict = None,
        progress_cb=None,
    ):
        """Fast 4-way orientation + projection deskew + table-band gridline erasure + ONNX scan reader."""
        if scan_cache is None:
            scan_cache = new_scan_ocr_cache()
        if progress_cb:
            progress_cb("Detecting table orientation & ruled grid...")
        await asyncio.sleep(0)

        # Probe only 0° and 90° CW (180° and 270° share identical gridlines and are resolved below)
        best = None
        best_sc = -1.0
        for deg, code in ((0, None), (90, cv2.ROTATE_90_CLOCKWISE)):
            im_r = gray if code is None else cv2.rotate(gray, code)
            g = _detect_single_orientation_grid(im_r)
            if g is None:
                continue
            aspect_bonus = 1.15 if im_r.shape[1] >= im_r.shape[0] else 1.0
            zero_deg_bonus = 1.04 if deg == 0 else 1.0
            sc = float(g["n_cols"] * g["n_rows"]) * aspect_bonus * zero_deg_bonus
            if sc > best_sc:
                best_sc = sc
                g["rotation_degrees"] = deg
                best = g
        if best is None:
            return [], [], gray, {}, {}

        # Fast 180-degree disambiguation using 10 sample interior crops (upright vs 180° rotated)
        xs0, ys0, cl0 = best["xs"], best["ys"], best["cleaned_gray"]
        nr0, nc0 = len(ys0) - 1, len(xs0) - 1
        sample_crops = []
        r_start = min(2, nr0)
        r_step = max(1, (nr0 - r_start) // 6)
        for r in range(r_start, nr0, r_step):
            for c in range(1, nc0):
                sub = cl0[ys0[r] + 1 : max(ys0[r] + 2, ys0[r + 1] - 1), xs0[c] + 1 : max(xs0[c] + 2, xs0[c + 1] - 1)]
                res = _clean_and_tight_crop(sub)
                if res is not None and res[1][1] >= res[1][0] * 0.9:
                    sample_crops.append(res[0])
                    if len(sample_crops) >= 10:
                        break
            if len(sample_crops) >= 10:
                break
        if len(sample_crops) >= 4:
            blobs_0 = [_prep_ppocr_crop(tc, target_w=64, target_h=48) for tc in sample_crops]
            blobs_180 = [_prep_ppocr_crop(cv2.rotate(tc, cv2.ROTATE_180), target_w=64, target_h=48) for tc in sample_crops]
            preds_ori = await ocr_engine.run_batch(np.stack(blobs_0 + blobs_180, axis=0))
            n_s = len(sample_crops)

            def _ori_score(preds_slice):
                tot_s = 0.0
                for p in preds_slice:
                    txt = _decode_en_ctc_text(p)
                    non_blank = p[:, 0] < 0.5
                    conf = float(p[non_blank].max(axis=-1).mean()) if np.any(non_blank) else 0.0
                    tot_s += conf * (1.2 if (txt and txt.isdigit()) else (0.5 if txt else 0.0))
                return tot_s

            sc0 = _ori_score(preds_ori[:n_s])
            sc180 = _ori_score(preds_ori[n_s:])
            r_heights = np.diff(ys0)
            hdr_at_bottom = len(r_heights) >= 6 and float(r_heights[-3:].max()) > float(r_heights[:3].max()) * 1.35
            if sc180 > sc0 * 1.15 or (hdr_at_bottom and sc180 >= sc0 * 0.92):
                flipped = cv2.rotate(best["gray"], cv2.ROTATE_180)
                g_flip = _detect_single_orientation_grid(flipped)
                if g_flip is not None:
                    g_flip["rotation_degrees"] = (best["rotation_degrees"] + 180) % 360
                    best = g_flip

        xs, ys, cleaned = best["xs"], best["ys"], best["cleaned_gray"]
        nr, nc = len(ys) - 1, len(xs) - 1
        rmat = [[""] * nc for _ in range(nr)]
        bmask = [[True] * nc for _ in range(nr)]
        med_rh = float(np.median(np.diff(ys))) if len(ys) >= 3 else 20.0
        hdr_rows = [r for r in range(min(4, nr)) if r < 2 or (ys[r + 1] - ys[r]) > med_rh * 1.45]
        body_start = (max(hdr_rows) + 1) if hdr_rows else 2

        # 1. Header lines with cross-page visual caching
        hdr_new_blobs = []
        hdr_new_meta = []
        hdr_parts = {}
        h_vecs = np.asarray(scan_cache["hdr_vecs"], dtype=np.float32) if scan_cache["hdr_vecs"] else None
        h_rats = np.asarray(scan_cache["hdr_ratios"], dtype=np.float32) if scan_cache["hdr_ratios"] else None
        for r in hdr_rows:
            for c in range(nc):
                sub = cleaned[ys[r] + 1 : max(ys[r] + 2, ys[r + 1] - 1), xs[c] + 1 : max(xs[c] + 2, xs[c + 1] - 1)]
                for lc in _split_header_lines(sub):
                    bmask[r][c] = False
                    lh, lw = lc.shape[:2]
                    lrat = lw / max(1.0, float(lh))
                    lvec = _crop_descriptor(lc, (24, 12))
                    hit_txt = None
                    if h_vecs is not None and len(h_vecs) > 0:
                        sims = h_vecs @ lvec
                        bk = int(np.argmax(sims))
                        if float(sims[bk]) >= 0.945 and abs(float(h_rats[bk]) - lrat) <= 0.14 * max(1.0, lrat):
                            hit_txt = scan_cache["hdr_texts"][bk]
                    if hit_txt is not None:
                        hdr_parts.setdefault((r, c), []).append(hit_txt)
                    else:
                        slot = len(hdr_parts.setdefault((r, c), []))
                        hdr_parts[(r, c)].append("")
                        hdr_new_blobs.append(_prep_ppocr_crop(lc, target_w=160, target_h=48))
                        hdr_new_meta.append((r, c, slot, lvec, lrat))

        if hdr_new_blobs:
            if progress_cb:
                progress_cb(f"Reading {len(hdr_new_blobs)} column header lines...")
            await asyncio.sleep(0)
            for i in range(0, len(hdr_new_blobs), 32):
                chunk = np.stack(hdr_new_blobs[i : i + 32], axis=0)
                preds = await ocr_engine.run_batch(chunk)
                for j, p in enumerate(preds):
                    r, c, slot, lvec, lrat = hdr_new_meta[i + j]
                    txt = _decode_en_ctc_text(p)
                    hdr_parts[(r, c)][slot] = txt
                    scan_cache["hdr_vecs"].append(lvec)
                    scan_cache["hdr_ratios"].append(lrat)
                    scan_cache["hdr_texts"].append(txt)
                await asyncio.sleep(0)
        for (r, c), parts in hdr_parts.items():
            rmat[r][c] = " ".join(p for p in parts if p).strip()

        # 2. Body cells with strict blank preservation + narrow single-digit cross-page caching
        cell_crops = {}
        to_ocr = []
        cached_assign = []
        gmat = np.asarray(scan_cache["narrow_vecs"], dtype=np.float32) if scan_cache["narrow_vecs"] else None
        grats = np.asarray(scan_cache["narrow_ratios"], dtype=np.float32) if scan_cache["narrow_ratios"] else None

        for r in range(body_start, nr):
            for c in range(nc):
                sub = cleaned[ys[r] + 1 : max(ys[r] + 2, ys[r + 1] - 1), xs[c] + 1 : max(xs[c] + 2, xs[c + 1] - 1)]
                res = _clean_and_tight_crop(sub)
                if res is None:
                    continue
                tc, (ih, iw) = res
                bmask[r][c] = False
                rat = iw / max(1.0, float(ih))
                cell_crops[(r, c)] = (tc, rat)
                if c >= 1 and rat <= 1.25:
                    d = _crop_descriptor(tc, (16, 16))
                    if gmat is not None and len(gmat) > 0:
                        sims = gmat @ d
                        bk = int(np.argmax(sims))
                        if float(sims[bk]) >= 0.96 and abs(float(grats[bk]) - rat) <= 0.12:
                            cached_assign.append((r, c, bk))
                            continue
                    to_ocr.append((r, c, tc, rat, d))
                else:
                    to_ocr.append((r, c, tc, rat, None))

        # Deduplicate newly seen narrow glyphs within this page
        new_reps = []
        to_ocr_map = []
        for ti, (r, c, tc, rat, d) in enumerate(to_ocr):
            if d is not None:
                hit = -1
                for ri_k, (_, rd, rrat) in enumerate(new_reps):
                    if float(rd @ d) >= 0.96 and abs(rrat - rat) <= 0.12:
                        hit = ri_k
                        break
                if hit >= 0:
                    to_ocr_map.append(hit)
                    continue
                to_ocr_map.append(len(new_reps))
                new_reps.append((ti, d, rat))
            else:
                to_ocr_map.append(-1)

        run_items = []
        for ri_k, (ti, d, rat) in enumerate(new_reps):
            run_items.append(("rep", ri_k, to_ocr[ti][2], 48))
        for ti, (r, c, tc, rat, d) in enumerate(to_ocr):
            if to_ocr_map[ti] == -1:
                tw = 64 if rat <= 2.4 else 80
                run_items.append(("raw", ti, tc, tw))

        rep_out_probs = [None] * len(new_reps)
        raw_out_probs = {}
        done_cells = 0
        total_run = len(run_items)
        for tw_grp in (48, 64, 80):
            grp = [it for it in run_items if it[3] == tw_grp]
            for i in range(0, len(grp), 32):
                chunk = grp[i : i + 32]
                if progress_cb:
                    progress_cb(
                        f"Reading unique cells ({done_cells}/{total_run} · {len(cached_assign)} matched from cache)..."
                    )
                await asyncio.sleep(0)
                batch = np.stack([_prep_ppocr_crop(it[2], target_w=tw_grp, target_h=48) for it in chunk], axis=0)
                preds = await ocr_engine.run_batch(batch)
                for j, it in enumerate(chunk):
                    if it[0] == "rep":
                        rep_out_probs[it[1]] = preds[j]
                    else:
                        raw_out_probs[it[1]] = preds[j]
                done_cells += len(chunk)

        for ri_k, (_, d, rat) in enumerate(new_reps):
            scan_cache["narrow_vecs"].append(d)
            scan_cache["narrow_ratios"].append(rat)
            scan_cache["narrow_probs"].append(rep_out_probs[ri_k])

        for r, c, gidx in cached_assign:
            rmat[r][c] = _decode_en_ctc_numeric(scan_cache["narrow_probs"][gidx])
        for ti, (r, c, tc, rat, d) in enumerate(to_ocr):
            p = rep_out_probs[to_ocr_map[ti]] if to_ocr_map[ti] >= 0 else raw_out_probs[ti]
            rmat[r][c] = _decode_en_ctc_text(p) if c == 0 else _decode_en_ctc_numeric(p)

        meta = {
            "rotation_degrees": best["rotation_degrees"],
            "deskew_degrees": best["deskew_degrees"],
            "n_rows": best["n_rows"],
            "n_cols": best["n_cols"],
            "ocr_cells": total_run + len(hdr_new_blobs),
            "cached_cells": len(cached_assign),
            "backend": ocr_engine.backend,
        }
        return rmat, bmask, best["gray"], meta, cell_crops

    async def recheck_scan_rows_async(
        rows_mat: list,
        row_indices: list,
        cell_crops: dict,
        ocr_engine: FastScanOcrEngine,
    ) -> int:
        """Pass 2 unclustered pixel re-read on conservation-mismatched rows (never alters or solves digits)."""
        retry_items = []
        n_cols = len(rows_mat[0]) if rows_mat else 0
        for rr in row_indices:
            if rr < 0 or rr >= len(rows_mat):
                continue
            for cc in range(1, n_cols):
                if (rr, cc) in cell_crops:
                    tc, rat = cell_crops[(rr, cc)]
                    retry_items.append((rr, cc, tc, 64 if rat <= 2.4 else 80))
        if not retry_items:
            return 0
        for tw_grp in (64, 80):
            grp = [it for it in retry_items if it[3] == tw_grp]
            for i in range(0, len(grp), 32):
                chunk = grp[i : i + 32]
                batch = np.stack([_prep_ppocr_crop(it[2], target_w=tw_grp, target_h=48) for it in chunk], axis=0)
                preds = await ocr_engine.run_batch(batch)
                for j, it in enumerate(chunk):
                    rows_mat[it[0]][it[1]] = _decode_en_ctc_numeric(preds[j])
                await asyncio.sleep(0)
        return len(retry_items)

    _PDF_WORK_CACHE = collections.OrderedDict()

    def get_pdf_work_cache(fbytes: bytes) -> dict:
        key = hashlib.sha256(fbytes).hexdigest()[:16]
        if key in _PDF_WORK_CACHE:
            _PDF_WORK_CACHE.move_to_end(key)
            return _PDF_WORK_CACHE[key]
        entry = {
            "scan_cache": new_scan_ocr_cache(),
            "pages": {},  # page_index -> (rows, bmask, preview_gray, route_label, smeta)
        }
        _PDF_WORK_CACHE[key] = entry
        while len(_PDF_WORK_CACHE) > 2:
            _PDF_WORK_CACHE.popitem(last=False)
        return entry

    def gray_to_png_data_url(gray_arr: np.ndarray, max_width: int = 0) -> str:
        im = Image.fromarray(gray_arr.astype(np.uint8), mode="L")
        if max_width > 0 and im.width > max_width:
            new_h = max(1, round(im.height * (max_width / im.width)))
            resample = Image.Resampling.BILINEAR if hasattr(Image, "Resampling") else Image.BILINEAR
            im = im.resize((max_width, new_h), resample=resample)
        buf = io.BytesIO()
        im.save(buf, format="PNG")
        return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    return (
        decode_table_with_abstention,
        extract_coordinate_stream_from_pdf_bytes,
        extract_visual_grid_from_gray_async,
        get_pdf_work_cache,
        gray_to_png_data_url,
        load_axial_nano,
        load_fast_scan_ocr,
        load_visual_cell_v2,
        new_scan_ocr_cache,
        recheck_scan_rows_async,
        render_crop_48x192_pil,
    )


@app.cell
def _(base64, np, zlib):
    PRESET_TABLES = {
        "post2008_clean": {
            "label": "1. Clean Post-2008 Form 20 Sheet (Standard 100% Conserved)",
            "description": "Eight polling booths with six candidates, Total of Valid Votes, Rejected, NOTA, Total, and Tendered Votes in statutory ECI column order. Every booth satisfies exact horizontal conservation.",
            "mask_headers": False,
            "rows": [
                ["Sl. No.", "No. of Polling Station", "No. of Valid Votes Cast in Favour of", "", "", "", "", "", "Total of Valid Votes", "No. of Rejected Votes", "NOTA", "Total", "No. of Tendered Votes"],
                ["", "", "A. Patel (BJP)", "R. Jadeja (INC)", "M. Solanki (AAP)", "K. Chauhan (BSP)", "S. Parmar (IND)", "D. Vaghela (IND)", "", "", "", "", ""],
                ["1", "1", "312", "248", "41", "19", "8", "14", "642", "0", "11", "653", "0"],
                ["2", "2", "184", "405", "62", "31", "0", "9", "691", "0", "15", "706", "0"],
                ["3", "3", "275", "290", "55", "42", "12", "18", "692", "1", "9", "702", "0"],
                ["4", "4", "410", "198", "34", "15", "6", "11", "674", "0", "14", "688", "1"],
                ["5", "5", "229", "318", "48", "22", "5", "7", "629", "0", "12", "641", "0"],
                ["6", "6", "356", "264", "29", "14", "9", "13", "685", "0", "8", "693", "0"],
                ["7", "7", "194", "342", "51", "27", "11", "6", "631", "0", "16", "647", "0"],
                ["8", "8", "288", "301", "37", "18", "4", "10", "658", "0", "10", "668", "0"],
            ],
        },
        "blind_zero_header": {
            "label": "2. Blind Zero-Header Recovery (All Column Headers Stripped)",
            "description": "Every column header cell is completely blank or illegible. Form20AxialFormer-Nano infers all column roles strictly from 2D axial numerical structure and horizontal sum conservation.",
            "mask_headers": True,
            "rows": [
                ["", "", "", "", "", "", "", "", "", "", "", "", ""],
                ["", "", "", "", "", "", "", "", "", "", "", "", ""],
                ["1", "1", "312", "248", "41", "19", "8", "14", "642", "0", "11", "653", "0"],
                ["2", "2", "184", "405", "62", "31", "0", "9", "691", "0", "15", "706", "0"],
                ["3", "3", "275", "290", "55", "42", "12", "18", "692", "1", "9", "702", "0"],
                ["4", "4", "410", "198", "34", "15", "6", "11", "674", "0", "14", "688", "1"],
                ["5", "5", "229", "318", "48", "22", "5", "7", "629", "0", "12", "641", "0"],
                ["6", "6", "356", "264", "29", "14", "9", "13", "685", "0", "8", "693", "0"],
                ["7", "7", "194", "342", "51", "27", "11", "6", "631", "0", "16", "647", "0"],
                ["8", "8", "288", "301", "37", "18", "4", "10", "658", "0", "10", "668", "0"],
            ],
        },
        "abdasa_2007_ro_bug": {
            "label": "3. 2007 AC 1 Abdasa — Official Returning Officer Excel =SUM() Bug",
            "description": "Real official Gujarat 2007 AC 1 Abdasa defect: Cher Nani Booth 1 prints 131 instead of 503 because the RO spreadsheet =SUM() stopped after Candidate C (35 + 17 + 79 = 131). The Conformal Gate abstains instead of silently accepting.",
            "mask_headers": False,
            "rows": [
                ["Sl. No.", "No. of Polling Station", "No. of Valid Votes Cast in Favour of", "", "", "", "", "", "Total of Valid Votes", "No. of Rejected Votes", "Total", "No. of Tendered Votes"],
                ["", "", "Cand A", "Cand B", "Cand C", "Cand D", "Cand E", "Cand F", "", "", "", ""],
                ["1", "1 - Cher Nani", "35", "17", "79", "247", "93", "32", "131", "0", "131", "0"],
                ["2", "2 - Cher Moti", "42", "19", "88", "214", "76", "28", "149", "0", "149", "0"],
                ["3", "3 - Lakhpat", "61", "24", "112", "195", "84", "19", "197", "0", "197", "0"],
                ["4", "4 - Narayan Sarovar", "54", "31", "96", "268", "105", "41", "181", "0", "181", "0"],
                ["5", "5 - Dayapar", "118", "46", "143", "312", "129", "37", "307", "0", "307", "0"],
            ],
        },
        "pre2008_preamble_dummy": {
            "label": "4. Pre-2008 Preamble Banner + Empty Dummy Columns ('E', 'F')",
            "description": "Historical sheet containing a Form 20 preamble row above the header and 100%-empty placeholder candidate columns ('E', 'F'). Form20AxialFormer-Nano flags and strips layout chrome without altering any source vote.",
            "mask_headers": False,
            "rows": [
                ["FORM 20 - FINAL RESULT SHEET", "", "", "", "", "", "", "", "", "", ""],
                ["Sl. No.", "No. of Polling Station", "No. of Valid Votes Cast in Favour of", "", "", "", "", "", "Total of Valid Votes", "No. of Rejected Votes", "Total"],
                ["", "", "A", "B", "C", "D", "E", "F", "", "", ""],
                ["1", "1", "245", "198", "62", "19", "", "", "524", "0", "524"],
                ["2", "2", "310", "225", "48", "14", "", "", "597", "0", "597"],
                ["3", "3", "176", "289", "53", "21", "", "", "539", "0", "539"],
                ["4", "4", "264", "241", "39", "12", "", "", "556", "0", "556"],
                ["5", "5", "292", "207", "44", "16", "", "", "559", "0", "559"],
                ["6", "6", "218", "274", "51", "11", "", "", "554", "0", "554"],
            ],
        },
        "corrupted_smudge_trap": {
            "label": "5. Corrupted Scan Smudge (+40 Digit Error on Booth 3)",
            "description": "Single-cell +40 OCR smudge on Booth 3 Candidate A (275 -> 315) breaks exact horizontal conservation (732 != 692). Split-Conformal Gate immediately holds the sheet for human review.",
            "mask_headers": False,
            "rows": [
                ["Sl. No.", "No. of Polling Station", "No. of Valid Votes Cast in Favour of", "", "", "", "", "", "Total of Valid Votes", "No. of Rejected Votes", "NOTA", "Total", "No. of Tendered Votes"],
                ["", "", "A. Patel (BJP)", "R. Jadeja (INC)", "M. Solanki (AAP)", "K. Chauhan (BSP)", "S. Parmar (IND)", "D. Vaghela (IND)", "", "", "", "", ""],
                ["1", "1", "312", "248", "41", "19", "8", "14", "642", "0", "11", "653", "0"],
                ["2", "2", "184", "405", "62", "31", "0", "9", "691", "0", "15", "706", "0"],
                ["3", "3", "315", "290", "55", "42", "12", "18", "692", "1", "9", "702", "0"],
                ["4", "4", "410", "198", "34", "15", "6", "11", "674", "0", "14", "688", "1"],
                ["5", "5", "229", "318", "48", "22", "5", "7", "629", "0", "12", "641", "0"],
                ["6", "6", "356", "264", "29", "14", "9", "13", "685", "0", "8", "693", "0"],
            ],
        },
    }

    BUNDLED_VISUAL_CROPS = [
        {
                "label": "Blank Paper",
                "is_blank": 1,
                "true_orient": 0,
                "b64": "eNrtwQENAAAAwqD+qW8ON6AAAAAAAAAAAIBXA+dB3g4="
        },
        {
                "label": "Blank Paper",
                "is_blank": 1,
                "true_orient": 0,
                "b64": "eNrt1KERgDAABMH+i4zARkRjIHFU8POG3QpO3d4A8CNPVL9/RvX7R1S//4rq96+ofv8d1e9/o/wcAAAAAAD4HBRYu+4="
        },
        {
                "label": "0",
                "is_blank": 0,
                "true_orient": 0,
                "b64": "eNrt12lQk0cYB3DtVARbLUqprYRLUCiDXBGkHAWqZAYZKKAUREs1bacU5QZBtInYCtOhFkHKfUlAsdB0EIJDQTBEETDchSB3QiCEcJiU3FfzJjGIY49vXTr5f3zfZOb37j777K5Uqs7/INyZ7robkb5w2NZNUN5xOIG+1Tm9woPerfRgEhAw+fMt2jBLxNlM3PAqcP6e+uyof+M/gDiXiSMB56f2NuTG+Nvr/4N/p4G1V1T2vRHQ/Ly5gcbChOOHDDSV/hD0bZW/d82/ywjuG5f321M2aH7a7/dLLwQ5Gar8l1/wV6j8OnsdAhILm0eB89NJ+ArUKRfjV/ifrfk1dPc5BV0qbR0Hzc9njD2uvnrGw0Trb8dfY7eFR+i3tx5OcgDzC5bJvbiMcMR+rVeu33ilf+seG6+wH7FdZC5ofiZtpCUvxttMc83fofQvd5fHI/QUfthBv5ichl4qaH7h6uJke9l5XzMNlb+yY0rhXyLejPNU+DX0DwUmFjUNzvFA83OYsz23L/mbb3nuR1U+nlqGmBLGk7LY535D5xBUBZ5EB80v4nOWSLVXgw8o9i9d++BvMO2Tcr+I3lkSc0RZPyYeX3yP7ZpY5APmF4vFXGpL1ucOOxR+eGDyzYfjS5BfQHtUGPXRHvnzbRY+cQWtIzSmADC/BOozT0oiP9SVO9+2O36htG1M7udRCfkRSv8b1kFXavrnWVwRgGdQ/lBVorLP6NgeSyrBK/zcmba8cx5KP/x0RjOFIxKJQTxET91N8TPdDDl3WfufL34wugj5OeTWnHD39+T+7R+EFxNZyvkCLvMtGacPakNObUuf2Pxm0gLU5v+YaMr6yvVduX+3Z1LNGLCXGCYRk+Rrvh0a5/2I8MyGgXmZX7wygks/4yhfF5qWIT/cXwAPrqwGzgjuepi7oayFvg5zQabX9tOhNrMyXJt6wgb6qk2ww1HFXUxg/bzpR5UpQTZQBe20O5mK7VuAlilz6NeUADNoX9O2DfmuZmB13X/AugQMNhVEH9GXUbUsAlBVRLq8rfb/fNHbCDr8mx6Ny296ugps/fOXKf316aHwt2SVvu9oXBGeLOs/Amp7aaynwWubNuu5hWXeJVLYwPqFXBatrxp9zEpnm7aJOzK1pofOZdN6sOlfuhvveFPfWbYkuqeW+MD6xWIRe4ZQlOAHN9YztpUd9OsHyBNd2GsRfg6mMFPnU1fuECnLbCGwflm1S54N4bLjA50t9ppYe0XlNnYSqtO//tjF6n0rt5CLpW3TLL5QLAU5vBliXV5yiJuFgaHdJ+jyuurrkT6O1lb2np8mFzSSmBJAt94XNjFKf1MZ6qSruZGld+wNTAE61N3O1skbiS5uHGSADFeOq4TNGCNgLn+GcHQNTMgszUEhvQ97BUekVbSSGMrSkYA4BSqUhLc0+gCTFo1ExqQVVpRcSz4bFo3Kqlq7dEkkIH7AmknEppMItWU/ZeWV/1KLrSzKyS25c6+dNMcSqfxArwAxn0Unj/R1EPD4trY2PJ7Q0T04Sl5g8sDuPGsTIRYJhQI+e3l2fHhwaIzCYHK4PL5AJJZsAPu6S/3K7DR1kffXPwDcL+WvMJY469+D/QEv6URs1qpAuoHG/+WVLODxRdKNGwno9aKOOuqoo446/03+BC/9WqY="
        },
        {
                "label": "339",
                "is_blank": 0,
                "true_orient": 0,
                "b64": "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"
        },
        {
                "label": "369",
                "is_blank": 0,
                "true_orient": 0,
                "b64": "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"
        },
        {
                "label": "83",
                "is_blank": 0,
                "true_orient": 0,
                "b64": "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"
        },
        {
                "label": "VOTES",
                "is_blank": 0,
                "true_orient": 0,
                "b64": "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"
        },
        {"label": "922", "is_blank": 0, "true_orient": 180, "b64": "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"}
    ]

    def decode_bundled_crop(b64_z: str) -> np.ndarray:
        raw = zlib.decompress(base64.b64decode(b64_z))
        return np.frombuffer(raw, dtype=np.uint8).reshape(48, 192).copy()

    return BUNDLED_VISUAL_CROPS, PRESET_TABLES, decode_bundled_crop


@app.cell
def _(mo):
    f20_lang = mo.ui.dropdown(
        options={
            "English + हिन्दी (Hindi)": "hi",
            "English + ગુજરાતી (Gujarati)": "gu",
            "English + বাংলা (Bengali)": "bn",
            "English + मराठी (Marathi)": "mr",
            "English + தமிழ் (Tamil)": "ta",
            "English + తెలుగు (Telugu)": "te",
            "English only": "en",
        },
        value="English + हिन्दी (Hindi)",
        label="Language · भाषा",
    )
    return (f20_lang,)


@app.cell
def _(f20_lang, mo, sys):
    _lang = f20_lang.value
    _is_wasm = sys.platform == "emscripten"
    _is_edit = getattr(mo.app_meta(), "mode", "run") == "edit"
    _code_link = (
        ' <a href="./form20former_applet.html" target="_blank" rel="noopener noreferrer">Open App View ↗</a>'
        if (_is_wasm and _is_edit)
        else (' <a href="./form20former_notebook.html" target="_blank" rel="noopener noreferrer">View Python Code ↗</a>' if _is_wasm else "")
    )
    _SUB = {
        "hi": "भारतीय निर्वाचन आयोग के फॉर्म 20 (बूथ-वार परिणाम पत्रक) को अपलोड करें, हर बूथ के मतों का जोड़ स्वतः जाँचें, और सत्यापित CSV डाउनलोड करें।",
        "gu": "ભારતીય ચૂંટણી પંચના ફોર્મ 20 (બૂથ-વાર પરિણામ પત્રક) અપલોડ કરો, દરેક બૂથના મતોનો સરવાળો ચકાસો અને CSV ડાઉનલોડ કરો.",
        "bn": "ভারতের নির্বাচন কমিশনের ফর্ম ২০ (বুথভিত্তিক ফলাফল) আপলোড করুন, প্রতিটি বুথের ভোটের যোগফল যাচাই করুন এবং CSV ডাউনলোড করুন।",
        "mr": "भारतीय निवडणूक आयोगाचा फॉर्म 20 अपलोड करा, प्रत्येक मतदान केंद्रातील मतांची बेरीज तपासा आणि CSV डाउनलोड करा.",
        "ta": "இந்திய தேர்தல் ஆணையத்தின் படிவம் 20 ஐ பதிவேற்றி, ஒவ்வொரு வாக்குச்சாவடி வாக்கு கூட்டுத்தொகையையும் சரிபார்த்து CSV பதிவிறக்கவும்.",
        "te": "భారత ఎన్నికల సంఘం ఫారమ్ 20 ను అప్‌లోడ్ చేసి, ప్రతి పోలింగ్ బూత్ ఓట్ల మొత్తాన్ని తనిఖీ చేసి CSV డౌన్‌లోడ్ చేయండి.",
    }
    _TITLE_TR = {
        "hi": "फॉर्म 20 बूथ-परिणाम डिजिटाइज़र",
        "gu": "ફોર્મ 20 બૂથ-પરિણામ ડિજિટાઇઝર",
        "bn": "ফর্ম ২০ বুথ-ফলাফল ডিজিটাইজার",
        "mr": "फॉर्म 20 बूथ-निकाल डिजिटायझर",
        "ta": "படிவம் 20 வாக்குச்சாவடி முடிவு சரிபார்ப்பு",
        "te": "ఫారమ్ 20 పోలింగ్ బూత్ ఫలితాల తనిఖీ",
    }
    _hdr_t = f"Form20Former v2 · {_TITLE_TR[_lang]}" if _lang in _TITLE_TR else "Form20Former v2 — Election Booth-Result Digitiser"
    _hdr_sub = f"\n\n{_SUB[_lang]}" if _lang in _SUB else ""
    mo.vstack(
        [
            mo.md(
                f"# {_hdr_t}\n"
                f"Upload any official Indian Election Commission **Form 20** PDF, scan, or CSV — or test historical sheets below — to check every booth's vote math automatically and stop for human review whenever a total does not add up. {_code_link}"
                f"{_hdr_sub}"
            ),
            f20_lang,
        ],
        gap=0.45,
    )


@app.cell
def _(PRESET_TABLES, mo):
    preset_options = {v["label"]: k for k, v in PRESET_TABLES.items()}
    preset_dropdown = mo.ui.dropdown(
        options=preset_options,
        value=PRESET_TABLES["post2008_clean"]["label"],
        label="Official Form 20 Test Case",
        full_width=True,
    )
    file_upload = mo.ui.file(
        filetypes=[".pdf", ".png", ".jpg", ".jpeg", ".webp", ".csv", ".tsv", ".json"],
        label="Upload Form 20",
        multiple=False,
    )
    use_upload_switch = mo.ui.switch(value=True, label="Use uploaded file")
    pdf_page_num = mo.ui.number(start=1, stop=500, value=1, label="Page #")
    pdf_scope = mo.ui.dropdown(
        options={
            "Single Page (fast inspect)": "single",
            "All Pages in PDF (full constituency)": "all",
        },
        value="Single Page (fast inspect)",
        label="Scope",
    )
    q_slider = mo.ui.slider(
        start=0.05,
        stop=0.95,
        step=0.01,
        value=0.35,
        label="Safety Cutoff q_hat",
        show_value=True,
    )
    fault_dropdown = mo.ui.dropdown(
        options={
            "No artificial fault": "none",
            "Inject +40 digit smudge on Row 3": "smudge_40",
            "Mask all header text (blind zero-header test)": "mask_headers",
            "Fabricate '0' in an empty cell": "blank_zero",
        },
        value="No artificial fault",
        label="Stress-Test Perturbation",
    )
    cell_upload = mo.ui.file(
        filetypes=[".png", ".jpg", ".jpeg", ".webp"],
        label="Upload Single Cell Crop (.png / .jpg / .webp)",
        multiple=False,
    )
    run_visual_btn = mo.ui.run_button(
        label="Run Live VisualCellNetV2 Inference on 8 Official ECI Cell Crops"
    )
    return (
        cell_upload,
        fault_dropdown,
        file_upload,
        pdf_page_num,
        pdf_scope,
        preset_dropdown,
        q_slider,
        run_visual_btn,
        use_upload_switch,
    )


@app.cell
async def _(
    Image,
    PRESET_TABLES,
    asyncio,
    csv,
    decode_table_with_abstention,
    extract_coordinate_stream_from_pdf_bytes,
    extract_visual_grid_from_gray_async,
    fault_dropdown,
    file_upload,
    get_pdf_work_cache,
    io,
    json,
    load_axial_nano,
    load_fast_scan_ocr,
    mo,
    np,
    pdf_page_num,
    pdf_scope,
    preset_dropdown,
    pymupdf,
    q_slider,
    re,
    recheck_scan_rows_async,
    sys,
    time,
    use_upload_switch,
):
    t_start = time.perf_counter()
    source_note = ""
    raw_rows = []
    visual_blank_mask = None
    page_preview_gray = None
    multi_page_summary = None
    mask_hdr = False
    model_error = None
    upload_error = None
    decode_result = None
    single_scan_crops = None
    single_scan_ocr = None
    single_pdf_cache_slot = None

    try:
        axial_net = await load_axial_nano()
    except Exception as exc:
        axial_net = None
        model_error = str(exc)

    req_page = max(1, int(pdf_page_num.value if pdf_page_num.value is not None else 1))
    wasm_max_scan_pages = 16

    if model_error is None:
        if file_upload.value and use_upload_switch.value:
            uploaded = file_upload.value[0]
            fname = uploaded.name.lower()
            fbytes = uploaded.contents
            if not fbytes:
                upload_error = f"Uploaded file `{uploaded.name}` is empty (0 bytes)."
            elif fname.endswith(".pdf"):
                try:
                    pdf_cache = get_pdf_work_cache(fbytes)
                    scan_cache = pdf_cache["scan_cache"]
                    cached_pages = pdf_cache["pages"]
                    if pdf_scope.value == "all":
                        doc_probe = pymupdf.open(stream=fbytes, filetype="pdf")
                        total_pages = len(doc_probe)
                        doc_probe.close()
                        if total_pages == 0:
                            upload_error = f"PDF `{uploaded.name}` has 0 pages."
                        else:
                            page_reports = []
                            stitched_rows = []
                            stitched_headers = None
                            schema_mismatches = 0
                            accepted_pages = 0
                            held_pages = 0
                            defect_pages = 0
                            verified_booths = 0
                            checked_booths = 0
                            first_nonempty_raw = None
                            first_nonempty_dec = None
                            forensic_pages = []
                            held_mismatches = []
                            scan_pages_seen = 0
                            wasm_scan_cap_hit = False
                            scan_ocr_all = None

                            with mo.status.progress_bar(
                                total=total_pages,
                                title=f"Digitising {uploaded.name} ({total_pages} pages)",
                                subtitle="Starting Form20Former audit...",
                                remove_on_exit=True,
                            ) as bar:
                                for pi in range(total_pages):
                                    bmask_p = None
                                    cell_crops_p = None
                                    if pi in cached_pages:
                                        c_rows, c_bmask, prev_g, route_label, _c_meta = cached_pages[pi]
                                        rows_p = [list(r) for r in c_rows]
                                        bmask_p = c_bmask
                                        bar.update(
                                            increment=0,
                                            subtitle=f"Page {pi + 1}/{total_pages}: loaded extracted grid from cache...",
                                        )
                                        await asyncio.sleep(0)
                                    else:
                                        bar.update(
                                            increment=0,
                                            subtitle=f"Page {pi + 1}/{total_pages}: inspecting PDF layer...",
                                        )
                                        await asyncio.sleep(0)
                                        rows_p, _, prev_g, scan_g = extract_coordinate_stream_from_pdf_bytes(
                                            fbytes, page_index=pi
                                        )
                                        route_label = "coordinate_stream"
                                        smeta = {}
                                        if not rows_p and scan_g is not None:
                                            scan_pages_seen += 1
                                            if sys.platform == "emscripten" and scan_pages_seen > wasm_max_scan_pages:
                                                wasm_scan_cap_hit = True
                                                page_reports.append(
                                                    {
                                                        "Page": pi + 1,
                                                        "Route": "pure_scan (deferred in WASM)",
                                                        "Status": "Use Single Page mode to inspect this scanned page",
                                                        "Booths": "0 / 0",
                                                        "s(T)": "-",
                                                    }
                                                )
                                                bar.update(increment=1)
                                                continue
                                            if scan_ocr_all is None:
                                                bar.update(
                                                    increment=0,
                                                    subtitle=f"Page {pi + 1}/{total_pages}: loading browser ONNX scan reader (once)...",
                                                )
                                                await asyncio.sleep(0)
                                                try:
                                                    scan_ocr_all = await load_fast_scan_ocr()
                                                except Exception as exc:
                                                    model_error = f"ONNX scan reader unavailable: {exc}"
                                                    break

                                            def _page_cb(msg, _pi=pi):
                                                bar.update(increment=0, subtitle=f"Page {_pi + 1}/{total_pages}: {msg}")

                                            rows_p, bmask_p, upright_g, smeta, cell_crops_p = (
                                                await extract_visual_grid_from_gray_async(
                                                    scan_g,
                                                    scan_ocr_all,
                                                    scan_cache=scan_cache,
                                                    progress_cb=_page_cb,
                                                )
                                            )
                                            prev_g = upright_g
                                            route_label = (
                                                f"visual_scan (rot {smeta.get('rotation_degrees', 0)}° · "
                                                f"{smeta.get('ocr_cells', 0)} OCR / {smeta.get('cached_cells', 0)} cached)"
                                            )
                                        if rows_p:
                                            max_wp_c = max(len(r) for r in rows_p)
                                            rows_p = [list(r) + [""] * (max_wp_c - len(r)) for r in rows_p]
                                            cached_pages[pi] = (
                                                [list(r) for r in rows_p],
                                                bmask_p,
                                                prev_g,
                                                route_label,
                                                smeta,
                                            )
                                    if page_preview_gray is None and prev_g is not None:
                                        page_preview_gray = prev_g
                                    if not rows_p:
                                        page_reports.append(
                                            {
                                                "Page": pi + 1,
                                                "Route": route_label,
                                                "Status": "No table detected",
                                                "Booths": "0 / 0",
                                                "s(T)": "-",
                                            }
                                        )
                                        bar.update(increment=1)
                                        continue
                                    max_wp = max(len(r) for r in rows_p)
                                    rows_p = [list(r) + [""] * (max_wp - len(r)) for r in rows_p]
                                    bar.update(
                                        increment=0,
                                        subtitle=f"Page {pi + 1}/{total_pages}: running Form20AxialFormer conservation audit...",
                                    )
                                    await asyncio.sleep(0)
                                    dec_p = decode_table_with_abstention(
                                        rows_p,
                                        axial_net,
                                        conformal_q=float(q_slider.value),
                                        mask_headers=False,
                                        visual_blank_mask=bmask_p,
                                    )
                                    # Pass 2 unclustered pixel re-read on up to 8 mismatched rows (zero digit guessing)
                                    if (
                                        not dec_p.get("accepted")
                                        and cell_crops_p
                                        and scan_ocr_all is not None
                                        and dec_p.get("row_audit")
                                    ):
                                        bad_r_idxs = [
                                            ra["Row"]
                                            for ra in dec_p["row_audit"]
                                            if ra["Status"] != "Exact Match"
                                        ]
                                        if 0 < len(bad_r_idxs) <= 8:
                                            bar.update(
                                                increment=0,
                                                subtitle=f"Page {pi + 1}/{total_pages}: re-reading {len(bad_r_idxs)} flagged row(s) directly...",
                                            )
                                            await recheck_scan_rows_async(rows_p, bad_r_idxs, cell_crops_p, scan_ocr_all)
                                            cached_pages[pi] = (
                                                [list(r) for r in rows_p],
                                                bmask_p,
                                                prev_g,
                                                route_label,
                                                cached_pages[pi][4] if pi in cached_pages else {},
                                            )
                                            dec_p = decode_table_with_abstention(
                                                rows_p,
                                                axial_net,
                                                conformal_q=float(q_slider.value),
                                                mask_headers=False,
                                                visual_blank_mask=bmask_p,
                                            )

                                    if first_nonempty_dec is None:
                                        first_nonempty_raw = rows_p
                                        first_nonempty_dec = dec_p
                                    cp = dec_p.get("conservation_passed", 0)
                                    cc = dec_p.get("conservation_checked", 0)
                                    checked_booths += cc
                                    if dec_p.get("accepted") and dec_p.get("rows"):
                                        accepted_pages += 1
                                        verified_booths += cp
                                        page_hdr = ["PDF Page"] + list(dec_p["rows"][0])
                                        if stitched_headers is None:
                                            stitched_headers = page_hdr
                                        if len(page_hdr) == len(stitched_headers):
                                            for brow in dec_p["rows"][1:]:
                                                stitched_rows.append([str(pi + 1)] + list(brow))
                                        else:
                                            schema_mismatches += 1
                                        st_lbl = (
                                            "ACCEPTED"
                                            if len(page_hdr) == len(stitched_headers)
                                            else "ACCEPTED (column schema differs — not stitched)"
                                        )
                                    elif dec_p.get("ro_defect"):
                                        defect_pages += 1
                                        st_lbl = f"SOURCE DEFECT ({dec_p['ro_defect']['defect_code']})"
                                        if dec_p.get("forensic_rows"):
                                            forensic_pages.append((pi + 1, dec_p["ro_defect"], dec_p["forensic_rows"]))
                                    else:
                                        held_pages += 1
                                        st_lbl = f"ABSTAINED ({dec_p.get('reason', 'gate')})"
                                        for ra in dec_p.get("row_audit") or []:
                                            if ra.get("Status") != "Exact Match":
                                                held_mismatches.append({"PDF Page": pi + 1, **ra})
                                    page_reports.append(
                                        {
                                            "Page": pi + 1,
                                            "Route": route_label,
                                            "Status": st_lbl,
                                            "Booths": f"{cp} / {cc}",
                                            "s(T)": f"{dec_p.get('nonconformity_score', 1.0):.4f}",
                                        }
                                    )
                                    bar.update(increment=1, subtitle=f"Page {pi + 1}/{total_pages}: {st_lbl} ({cp}/{cc})")

                            if model_error is None:
                                raw_rows = first_nonempty_raw or []
                                decode_result = first_nonempty_dec
                                multi_page_summary = {
                                    "filename": uploaded.name,
                                    "total_pages": total_pages,
                                    "accepted_pages": accepted_pages,
                                    "held_pages": held_pages,
                                    "defect_pages": defect_pages,
                                    "schema_mismatches": schema_mismatches,
                                    "wasm_scan_cap_hit": wasm_scan_cap_hit,
                                    "wasm_max_scan_pages": wasm_max_scan_pages,
                                    "forensic_pages": forensic_pages,
                                    "held_mismatches": held_mismatches[:50],
                                    "verified_booths": verified_booths,
                                    "checked_booths": checked_booths,
                                    "page_reports": page_reports,
                                    "stitched_headers": stitched_headers,
                                    "stitched_rows": stitched_rows,
                                }
                                source_note = (
                                    f"Uploaded multi-page PDF `{uploaded.name}` ({total_pages} pages scanned): "
                                    f"`{accepted_pages}` pages accepted (`{verified_booths}` verified booths), "
                                    f"`{held_pages}` held for human review, `{defect_pages}` source-defect pages flagged."
                                )
                    else:
                        doc_probe = pymupdf.open(stream=fbytes, filetype="pdf")
                        n_pages = len(doc_probe)
                        doc_probe.close()
                        pi_req = req_page - 1
                        if req_page > n_pages:
                            upload_error = f"Requested page `{req_page}` is out of range — `{uploaded.name}` has `{n_pages}` page(s)."
                        elif pi_req in cached_pages:
                            c_rows, c_bmask, c_prev, c_route, c_meta = cached_pages[pi_req]
                            raw_rows = [list(r) for r in c_rows]
                            visual_blank_mask = c_bmask
                            page_preview_gray = c_prev
                            if c_route.startswith("visual_scan"):
                                source_note = (
                                    f"Uploaded scanned PDF `{uploaded.name}` (page `{req_page}/{n_pages}` · "
                                    f"OpenCV `{c_meta.get('rotation_degrees', 0)}°` auto-rotation + "
                                    f"`{c_meta.get('deskew_degrees', 0.0)}°` projection deskew + "
                                    f"`{c_meta.get('backend', 'onnx')}` scan reader: "
                                    f"`{c_meta.get('n_rows', len(raw_rows))}×{c_meta.get('n_cols', 0)}` · cached)."
                                )
                            else:
                                source_note = (
                                    f"Uploaded digital PDF `{uploaded.name}` (page `{req_page}/{n_pages}` · "
                                    f"PyMuPDF coordinate-stream virtual grid: `{len(raw_rows)}×{len(raw_rows[0])}` · cached)."
                                )
                        else:
                            rows_pdf, n_pages, prev_gray, scan_gray = extract_coordinate_stream_from_pdf_bytes(
                                fbytes, page_index=pi_req
                            )
                            page_preview_gray = prev_gray
                            if rows_pdf:
                                raw_rows = rows_pdf
                                cached_pages[pi_req] = (
                                    [list(r) for r in rows_pdf],
                                    None,
                                    prev_gray,
                                    "coordinate_stream",
                                    {},
                                )
                                source_note = (
                                    f"Uploaded digital PDF `{uploaded.name}` (page `{req_page}/{n_pages}` · "
                                    f"PyMuPDF coordinate-stream virtual grid: `{len(rows_pdf)}×{len(rows_pdf[0])}`)."
                                )
                            elif scan_gray is not None:
                                with mo.status.progress_bar(
                                    total=3,
                                    title=f"Reading scanned Form 20 — {uploaded.name} (Page {req_page}/{n_pages})",
                                    subtitle="Loading browser ONNX scan reader...",
                                    remove_on_exit=True,
                                ) as sbar:
                                    await asyncio.sleep(0)
                                    try:
                                        single_scan_ocr = await load_fast_scan_ocr()
                                    except Exception as exc:
                                        model_error = f"ONNX scan reader unavailable: {exc}"
                                        single_scan_ocr = None
                                    sbar.update(increment=1, subtitle="Detecting grid & reading cells...")
                                    if single_scan_ocr is not None:
                                        rows_vis, vis_mask, upright_gray, scan_meta, single_scan_crops = (
                                            await extract_visual_grid_from_gray_async(
                                                scan_gray,
                                                single_scan_ocr,
                                                scan_cache=scan_cache,
                                                progress_cb=lambda msg: sbar.update(increment=0, subtitle=msg),
                                            )
                                        )
                                        sbar.update(increment=1, subtitle="Running Form20AxialFormer conservation audit...")
                                        raw_rows = rows_vis
                                        visual_blank_mask = vis_mask
                                        page_preview_gray = upright_gray
                                        r_lbl = (
                                            f"visual_scan (rot {scan_meta.get('rotation_degrees', 0)}° · "
                                            f"{scan_meta.get('ocr_cells', 0)} OCR / {scan_meta.get('cached_cells', 0)} cached)"
                                        )
                                        if rows_vis:
                                            cached_pages[pi_req] = (
                                                [list(r) for r in rows_vis],
                                                vis_mask,
                                                upright_gray,
                                                r_lbl,
                                                scan_meta,
                                            )
                                            single_pdf_cache_slot = (cached_pages, pi_req, vis_mask, upright_gray, r_lbl, scan_meta)
                                        source_note = (
                                            f"Uploaded scanned PDF `{uploaded.name}` (page `{req_page}/{n_pages}` · "
                                            f"OpenCV `{scan_meta.get('rotation_degrees', 0)}°` auto-rotation + "
                                            f"`{scan_meta.get('deskew_degrees', 0.0)}°` projection deskew + "
                                            f"`{scan_meta.get('backend', 'onnx')}` scan reader: "
                                            f"`{scan_meta.get('n_rows', len(rows_vis))}×{scan_meta.get('n_cols', 0)}` · "
                                            f"`{scan_meta.get('ocr_cells', 0)}` OCR / `{scan_meta.get('cached_cells', 0)}` cached)."
                                        )
                                    sbar.update(increment=1, subtitle="Done.")
                            else:
                                upload_error = f"Could not extract page `{req_page}` from `{uploaded.name}`."
                except Exception as exc:
                    upload_error = f"Could not process PDF `{uploaded.name}`: `{exc}`"
            elif fname.endswith((".png", ".jpg", ".jpeg", ".webp")):
                try:
                    scan_im = Image.open(io.BytesIO(fbytes)).convert("L")
                    gray_arr = np.asarray(scan_im, dtype=np.uint8)
                except Exception as exc:
                    upload_error = f"Could not decode image `{uploaded.name}`: `{exc}`"
                    gray_arr = None
                if gray_arr is not None:
                    with mo.status.progress_bar(
                        total=3,
                        title=f"Reading scan image — {uploaded.name}",
                        subtitle="Loading browser ONNX scan reader...",
                        remove_on_exit=True,
                    ) as ibar:
                        await asyncio.sleep(0)
                        try:
                            single_scan_ocr = await load_fast_scan_ocr()
                        except Exception as exc:
                            model_error = f"ONNX scan reader unavailable: {exc}"
                            single_scan_ocr = None
                        ibar.update(increment=1, subtitle="Detecting grid & reading cells...")
                        if single_scan_ocr is not None:
                            rows_vis, vis_mask, upright_gray, scan_meta, single_scan_crops = (
                                await extract_visual_grid_from_gray_async(
                                    gray_arr,
                                    single_scan_ocr,
                                    progress_cb=lambda msg: ibar.update(increment=0, subtitle=msg),
                                )
                            )
                            ibar.update(increment=1, subtitle="Running Form20AxialFormer conservation audit...")
                            raw_rows = rows_vis
                            visual_blank_mask = vis_mask
                            page_preview_gray = upright_gray
                            source_note = (
                                f"Uploaded scan image `{uploaded.name}` ({gray_arr.shape[1]}×{gray_arr.shape[0]} px · "
                                f"OpenCV `{scan_meta.get('rotation_degrees', 0)}°` rotation + "
                                f"`{scan_meta.get('backend', 'onnx')}` grid: "
                                f"`{scan_meta.get('n_rows', len(rows_vis))}×{scan_meta.get('n_cols', 0)}` · "
                                f"`{scan_meta.get('ocr_cells', 0)}` OCR / `{scan_meta.get('cached_cells', 0)}` cached)."
                            )
                        ibar.update(increment=1, subtitle="Done.")
            elif fname.endswith(".json"):
                try:
                    parsed_json = json.loads(fbytes.decode("utf-8-sig"))
                    cand_rows = parsed_json["rows"] if (isinstance(parsed_json, dict) and "rows" in parsed_json) else parsed_json
                    if isinstance(cand_rows, list) and cand_rows and all(isinstance(r, (list, tuple)) for r in cand_rows):
                        raw_rows = [[str(c) if c is not None else "" for c in r] for r in cand_rows]
                    elif isinstance(cand_rows, list) and cand_rows and all(isinstance(r, dict) for r in cand_rows):
                        hdrs = list(cand_rows[0].keys())
                        raw_rows = [hdrs] + [[str(d.get(h, "")) if d.get(h) is not None else "" for h in hdrs] for d in cand_rows]
                    else:
                        upload_error = f"JSON `{uploaded.name}` must be a 2D list of rows, a `rows` object, or a list of row objects."
                    if upload_error is None:
                        source_note = f"Uploaded JSON table `{uploaded.name}` (`{len(raw_rows)}` rows)."
                except Exception as exc:
                    upload_error = f"Could not parse JSON `{uploaded.name}`: `{exc}`"
            else:
                try:
                    delim = "\t" if fname.endswith(".tsv") else ","
                    text_body = fbytes.decode("utf-8-sig", errors="replace").replace("\x00", "")
                    raw_rows = list(csv.reader(io.StringIO(text_body), delimiter=delim))
                    source_note = f"Uploaded delimited table `{uploaded.name}` (`{len(raw_rows)}` rows)."
                except Exception as exc:
                    upload_error = f"Could not parse table `{uploaded.name}`: `{exc}`"
        else:
            preset_key = preset_dropdown.value
            preset = PRESET_TABLES[preset_key]
            raw_rows = [list(r) for r in preset["rows"]]
            mask_hdr = bool(preset["mask_headers"])
            source_note = f"**Preset:** {preset['description']}"

        if model_error is None and upload_error is None and multi_page_summary is None:
            if raw_rows:
                max_w = max((len(r) for r in raw_rows), default=0)
                raw_rows = [list(r) + [""] * (max_w - len(r)) for r in raw_rows]

            fault_mode = fault_dropdown.value
            if fault_mode == "mask_headers":
                mask_hdr = True
                for ri in range(min(2, len(raw_rows))):
                    raw_rows[ri] = ["" for _ in raw_rows[ri]]
            elif fault_mode == "smudge_40" and len(raw_rows) > 4:
                for ri in range(2, len(raw_rows)):
                    if len(raw_rows[ri]) > 2 and re.fullmatch(r"[0-9]+", str(raw_rows[ri][2]).strip()):
                        raw_rows[ri][2] = str(int(str(raw_rows[ri][2]).strip()) + 40)
                        break
            elif fault_mode == "blank_zero" and len(raw_rows) > 3:
                injected_blank = False
                for ri in range(2, len(raw_rows)):
                    for ci in range(len(raw_rows[ri])):
                        if not str(raw_rows[ri][ci]).strip():
                            raw_rows[ri][ci] = "0"
                            injected_blank = True
                            break
                    if injected_blank:
                        break

            decode_result = decode_table_with_abstention(
                raw_rows,
                axial_net,
                conformal_q=float(q_slider.value),
                mask_headers=mask_hdr,
                visual_blank_mask=visual_blank_mask,
            )
            if (
                fault_mode == "none"
                and decode_result
                and not decode_result.get("accepted")
                and single_scan_crops
                and single_scan_ocr is not None
                and decode_result.get("row_audit")
            ):
                bad_r_idxs = [ra["Row"] for ra in decode_result["row_audit"] if ra["Status"] != "Exact Match"]
                if 0 < len(bad_r_idxs) <= 8:
                    await recheck_scan_rows_async(raw_rows, bad_r_idxs, single_scan_crops, single_scan_ocr)
                    if single_pdf_cache_slot is not None:
                        c_map, c_pi, c_bm, c_ug, c_rl, c_sm = single_pdf_cache_slot
                        c_map[c_pi] = ([list(r) for r in raw_rows], c_bm, c_ug, c_rl, c_sm)
                    decode_result = decode_table_with_abstention(
                        raw_rows,
                        axial_net,
                        conformal_q=float(q_slider.value),
                        mask_headers=mask_hdr,
                        visual_blank_mask=visual_blank_mask,
                    )

    elapsed_ms = round((time.perf_counter() - t_start) * 1000.0, 1)
    return (
        decode_result,
        elapsed_ms,
        model_error,
        multi_page_summary,
        page_preview_gray,
        raw_rows,
        source_note,
        upload_error,
    )


@app.cell
def _(
    csv,
    decode_result,
    elapsed_ms,
    fault_dropdown,
    file_upload,
    gray_to_png_data_url,
    io,
    mo,
    model_error,
    multi_page_summary,
    page_preview_gray,
    pd,
    pdf_page_num,
    pdf_scope,
    preset_dropdown,
    q_slider,
    raw_rows,
    source_note,
    upload_error,
    use_upload_switch,
):
    def _dedup_cols(cols):
        seen = {}
        out = []
        for idx, c in enumerate(cols):
            base = str(c).strip() or f"Column {idx + 1}"
            if base in seen:
                seen[base] += 1
                out.append(f"{base} ({seen[base]})")
            else:
                seen[base] = 1
                out.append(base)
        return out

    row2_items = [file_upload, pdf_scope, pdf_page_num, q_slider]
    if file_upload.value:
        row2_items.insert(1, use_upload_switch)

    controls_box = mo.vstack(
        [
            mo.hstack([preset_dropdown, fault_dropdown], justify="start", wrap=True, gap=1),
            mo.hstack(row2_items, justify="start", align="end", wrap=True, gap=1),
            mo.md(source_note) if source_note else mo.md(""),
        ],
        gap=0.75,
    )

    preview_block = None
    if page_preview_gray is not None:
        preview_url = gray_to_png_data_url(page_preview_gray, max_width=880)
        preview_block = mo.Html(
            "<div style='border:1px solid #334155;border-radius:8px;padding:10px 12px;background:#0f172a'>"
            "<div style='font-size:12px;font-weight:700;color:#94a3b8;margin-bottom:6px'>"
            "Rendered Official Form 20 Source Page (Upright Reading Orientation)"
            "</div>"
            f"<img src='{preview_url}' alt='Uploaded Form 20 page preview' "
            "style='max-height:240px;width:auto;max-width:100%;display:block;border-radius:4px;border:1px solid #1e293b;background:#fff'/>"
            "</div>"
        )

    if model_error:
        table_tab = mo.vstack(
            [
                controls_box,
                mo.callout(
                    mo.md(
                        f"**Model weights download unavailable in this environment:** `{model_error}`.\n\n"
                        "Ensure HTTPS access to `huggingface.co/amitportal/india-boothresults` is permitted in your browser."
                    ),
                    kind="warn",
                ),
            ]
        )
    elif upload_error:
        table_tab = mo.vstack(
            [
                controls_box,
                mo.callout(mo.md(f"**Upload Error (Zero Guessing):** {upload_error}"), kind="danger"),
            ],
            gap=0.9,
        )
    elif multi_page_summary is not None:
        mp = multi_page_summary
        extra_mp = []
        if mp.get("schema_mismatches"):
            extra_mp.append(f"`{mp['schema_mismatches']}` accepted page(s) had a different column layout and were kept out of the stitched CSV.")
        if mp.get("wasm_scan_cap_hit"):
            extra_mp.append(
                f"In-browser full-PDF image OCR processes up to {mp.get('wasm_max_scan_pages', 16)} scanned pages at once to keep your browser responsive — use Single Page mode to inspect later scanned pages."
            )
        extra_mp_md = ("\n- **Note:** " + " ".join(extra_mp)) if extra_mp else ""
        _mp_time_str = f"{elapsed_ms / 1000.0:.1f} s" if elapsed_ms >= 5000.0 else f"{elapsed_ms} ms"
        mp_blocks = [
            controls_box,
            mo.callout(
                mo.md(
                    f"### Multi-Page Constituency Audit — `{mp['filename']}`\n"
                    f"- **Pages Processed:** `{mp['total_pages']}` · **Pages Accepted (100% Conserved):** `{mp['accepted_pages']}` · "
                    f"**Held for Review:** `{mp.get('held_pages', 0)}` · **Source-Defect Pages:** `{mp['defect_pages']}`\n"
                    f"- **Total Verified Booths:** `{mp['verified_booths']} / {mp['checked_booths']}` · **Elapsed:** `{_mp_time_str}` · "
                    f"Source votes untouched"
                    f"{extra_mp_md}"
                ),
                kind="success" if mp["accepted_pages"] == mp["total_pages"] and mp["accepted_pages"] > 0 else "warn",
            ),
        ]
        if preview_block is not None:
            mp_blocks.append(preview_block)
        mp_blocks.append(mo.md("### Page-by-Page Verification Ledger"))
        mp_blocks.append(mo.ui.table(pd.DataFrame(mp["page_reports"]), selection=None))
        if mp.get("held_mismatches"):
            mp_blocks.append(mo.md("### Held Booth Rows Flagged for Human Verification"))
            mp_blocks.append(mo.ui.table(pd.DataFrame(mp["held_mismatches"]), selection=None))
        if mp.get("forensic_pages"):
            fp_pnum, fp_def, fp_rows = mp["forensic_pages"][0]
            fp_buf = io.StringIO()
            csv.writer(fp_buf).writerows(fp_rows)
            mp_blocks.append(
                mo.hstack(
                    [
                        mo.md(
                            f"### Forensic RO =SUM() Defect Audit (Page {fp_pnum} · `{fp_def['matching_rows']}/{fp_def['checked_rows']}` booths, `{fp_def['omitted_tail_votes']:,}` omitted votes)"
                        ),
                        mo.download(
                            data=fp_buf.getvalue().encode("utf-8"),
                            filename="form20_ro_sum_defect_audit.csv",
                            mimetype="text/csv",
                            label="Download Forensic Audit CSV",
                        ),
                    ],
                    justify="space-between",
                    align="center",
                    wrap=True,
                )
            )
            mp_blocks.append(mo.ui.table(pd.DataFrame(fp_rows[1:], columns=_dedup_cols(fp_rows[0])), selection=None))
        if mp["stitched_headers"] and mp["stitched_rows"]:
            s_buf = io.StringIO()
            w_csv = csv.writer(s_buf)
            w_csv.writerow(mp["stitched_headers"])
            w_csv.writerows(mp["stitched_rows"])
            mp_blocks.append(
                mo.hstack(
                    [
                        mo.md(f"### Stitched Verified Constituency Booths (`{len(mp['stitched_rows'])}` rows)"),
                        mo.download(
                            data=s_buf.getvalue().encode("utf-8"),
                            filename="form20_constituency_verified.csv",
                            mimetype="text/csv",
                            label="Download Full Constituency CSV",
                        ),
                    ],
                    justify="space-between",
                    align="center",
                    wrap=True,
                )
            )
            mp_blocks.append(
                mo.ui.table(pd.DataFrame(mp["stitched_rows"], columns=_dedup_cols(mp["stitched_headers"])), selection=None)
            )
        table_tab = mo.vstack(mp_blocks, gap=0.9)
    elif not decode_result or not raw_rows:
        miss_blocks = [controls_box]
        if preview_block is not None:
            miss_blocks.append(preview_block)
        miss_blocks.append(
            mo.callout(mo.md("No rectangular Form 20 table (>= 4 rows, >= 5 columns) detected on this input."), kind="warn")
        )
        table_tab = mo.vstack(miss_blocks, gap=0.9)
    else:
        accepted = bool(decode_result.get("accepted"))
        ro_defect = decode_result.get("ro_defect")
        rel = decode_result.get("reliability_score", 0.0)
        nc = decode_result.get("nonconformity_score", 1.0)
        q_val = decode_result.get("conformal_q", float(q_slider.value))
        passed = decode_result.get("conservation_passed", 0)
        checked = decode_result.get("conservation_checked", 0)
        anoms = decode_result.get("anomalies", [])
        dummy_stripped = decode_result.get("dummy_cols_stripped") or []

        if accepted:
            verdict_kind = "success"
            verdict_title = "ACCEPTED — 100% Booth Conservation Verified · सभी बूथों का योग सत्यापित"
            extra_line = (
                f"- **Detected Layout:** `{decode_result.get('layout', 'with_valid')}`"
                + (
                    f" · **Blank Placeholder Columns Skipped:** `{dummy_stripped}`"
                    if dummy_stripped
                    else ""
                )
                + f" · **Cell Anomalies Flagged:** `{len(anoms)}` (zero source digits altered)"
            )
        elif ro_defect is not None:
            verdict_kind = "warn"
            verdict_title = (
                f"SOURCE DEFECT DETECTED — Official Returning Officer =SUM() Truncation · आधिकारिक योग त्रुटि मिली"
            )
            extra_line = (
                f"- **Diagnosis:** Printed `Total of Valid Votes` equals only the first "
                f"`{ro_defect['truncated_at_candidate']}` of `{ro_defect['total_candidates']}` candidates on "
                f"`{ro_defect['matching_rows']} / {ro_defect['checked_rows']}` booths "
                f"(`{ro_defect['omitted_tail_votes']:,}` omitted tail votes). Held for human review with zero source digits altered."
            )
        else:
            verdict_kind = "danger"
            verdict_title = f"ABSTAINED — Held for Human Review · मानवीय जाँच के लिए रोका गया"
            reason_code = str(decode_result.get("reason") or "gate")
            if passed == checked and checked > 0 and anoms:
                reason_note = (
                    f" · **Why Held:** Split-conformal score `s(T) = {nc:.4f}` exceeds `q_hat = {q_val:.2f}` "
                    f"(flagged anomalous/occluded cell(s) listed below)"
                )
            elif passed < checked:
                reason_note = f" · **Why Held:** `{checked - passed}` booth row(s) failed exact horizontal sum conservation"
            else:
                reason_note = f" · **Gate Reason:** `{reason_code}`"
            extra_line = (
                f"- **Cell Anomalies Flagged:** `{len(anoms)}` (zero source digits altered){reason_note}"
            )

        _time_lbl = "Scan + Audit Time" if ("scanned PDF" in source_note or "scan image" in source_note) else "Pure-NumPy Inference"
        _time_str = f"{elapsed_ms / 1000.0:.1f} s" if elapsed_ms >= 5000.0 else f"{elapsed_ms} ms"
        verdict_banner = mo.callout(
            mo.md(
                f"### {verdict_title}\n"
                f"- **Neural Reliability:** `{rel:.4f}` · **Row Sum Conservation:** `{passed} / {checked}` booths · "
                f"**Split-Conformal Score `s(T)`:** `{nc:.4f}` vs `q_hat = {q_val:.2f}` · **{_time_lbl}:** `{_time_str}`\n"
                f"{extra_line}"
            ),
            kind=verdict_kind,
        )

        pred = decode_result.get("pred") or {}
        col_df = pd.DataFrame(
            [
                {
                    "Col #": ci,
                    "Raw Header": " / ".join(
                        str(raw_rows[ri][ci]).strip()
                        for ri in range(min(2, len(raw_rows)))
                        if ci < len(raw_rows[ri]) and str(raw_rows[ri][ci]).strip()
                    )
                    or "(blank header)",
                    "Predicted Role (15-Class)": pred["col_roles"][ci],
                    "Confidence": f"{float(pred['col_probs'][ci].max()) * 100:.1f}%",
                }
                for ci in range(len(pred.get("col_roles", [])))
            ]
        )
        audit_df = pd.DataFrame(decode_result.get("row_audit", []))

        out_blocks = [controls_box, verdict_banner]
        if preview_block is not None:
            out_blocks.append(preview_block)

        if accepted and decode_result.get("rows"):
            canon_rows = decode_result["rows"]
            canon_df = pd.DataFrame(canon_rows[1:], columns=_dedup_cols(canon_rows[0]))
            csv_buf = io.StringIO()
            csv.writer(csv_buf).writerows(canon_rows)
            out_blocks.append(
                mo.hstack(
                    [
                        mo.md("### Reconstructed Canonical Booth Table"),
                        mo.download(
                            data=csv_buf.getvalue().encode("utf-8"),
                            filename="form20_verified_canonical.csv",
                            mimetype="text/csv",
                            label="Download Verified CSV",
                        ),
                    ],
                    justify="space-between",
                    align="center",
                    wrap=True,
                )
            )
            out_blocks.append(mo.ui.table(canon_df, selection=None))
        elif ro_defect is not None and decode_result.get("forensic_rows"):
            f_rows = decode_result["forensic_rows"]
            f_df = pd.DataFrame(f_rows[1:], columns=_dedup_cols(f_rows[0]))
            f_buf = io.StringIO()
            csv.writer(f_buf).writerows(f_rows)
            out_blocks.append(
                mo.hstack(
                    [
                        mo.md("### Reconstructed Forensic Booth Table (Printed RO Sum vs True All-Candidate Sum)"),
                        mo.download(
                            data=f_buf.getvalue().encode("utf-8"),
                            filename="form20_ro_sum_defect_audit.csv",
                            mimetype="text/csv",
                            label="Download Forensic Audit CSV",
                        ),
                    ],
                    justify="space-between",
                    align="center",
                )
            )
            out_blocks.append(mo.ui.table(f_df, selection=None))
        else:
            rev_buf = io.StringIO()
            if not audit_df.empty:
                audit_df.to_csv(rev_buf, index=False)
                out_blocks.append(
                    mo.hstack(
                        [
                            mo.md("### Forensic Row Audit (Rows Requiring Human Verification)"),
                            mo.download(
                                data=rev_buf.getvalue().encode("utf-8"),
                                filename="form20_forensic_review.csv",
                                mimetype="text/csv",
                                label="Download Forensic Review CSV",
                            ),
                        ],
                        justify="space-between",
                        align="center",
                    )
                )

        out_blocks.append(
            mo.hstack(
                [
                    mo.vstack([mo.md("#### 15-Class Column Role Predictions"), mo.ui.table(col_df, selection=None)]),
                    mo.vstack(
                        [
                            mo.md("#### Horizontal Booth Conservation Check"),
                            mo.ui.table(audit_df, selection=None) if not audit_df.empty else mo.md("No booth rows audited."),
                        ]
                    ),
                ],
                widths=[1, 1.2],
                gap=1,
            )
        )
        if anoms:
            out_blocks.append(mo.md("#### Flagged Forensic Cell Anomalies"))
            out_blocks.append(mo.ui.table(pd.DataFrame(anoms), selection=None))
        table_tab = mo.vstack(out_blocks, gap=0.9)
    return (table_tab,)


@app.cell
async def _(
    BUNDLED_VISUAL_CROPS,
    Image,
    cell_upload,
    decode_bundled_crop,
    gray_to_png_data_url,
    io,
    load_visual_cell_v2,
    mo,
    np,
    render_crop_48x192_pil,
    run_visual_btn,
    sys,
    time,
):
    crops_to_run = []
    meta_rows = []

    cell_upload_err = None
    if cell_upload.value:
        up_file = cell_upload.value[0]
        try:
            crop_im = Image.open(io.BytesIO(up_file.contents)).convert("L")
            arr = np.asarray(crop_im, dtype=np.uint8)
            crops_to_run.append(arr)
            meta_rows.append({"source": f"Uploaded: {up_file.name}", "expected": "(user upload)", "true_orient": "?"})
        except Exception as exc:
            cell_upload_err = f"Could not decode uploaded cell image `{up_file.name}`: `{exc}`"

    for item in BUNDLED_VISUAL_CROPS:
        crops_to_run.append(decode_bundled_crop(item["b64"]))
        meta_rows.append(
            {
                "source": "Real ECI Form 20 Crop",
                "expected": item["label"],
                "true_orient": f"{item['true_orient']}°",
            }
        )

    should_run_vis = (sys.platform != "emscripten") or bool(run_visual_btn.value) or (bool(cell_upload.value) and cell_upload_err is None)
    vis_err = None
    vis_preds = []
    vis_ms = 0.0

    if should_run_vis:
        t_vis = time.perf_counter()
        try:
            cell_net = await load_visual_cell_v2()
            vis_preds = cell_net.recognize_batch(crops_to_run, auto_upright=True)
        except Exception as exc:
            vis_err = str(exc)
        vis_ms = round((time.perf_counter() - t_vis) * 1000.0, 1)

    if cell_upload_err:
        visual_tab = mo.vstack(
            [
                mo.hstack([cell_upload, run_visual_btn], justify="start", align="center", wrap=True, gap=1),
                mo.callout(mo.md(f"**Cell Image Upload Error:** {cell_upload_err}"), kind="danger"),
            ]
        )
    elif vis_err:
        visual_tab = mo.vstack(
            [
                mo.hstack([cell_upload, run_visual_btn], justify="start", align="center", wrap=True, gap=1),
                mo.callout(mo.md(f"**VisualCellNetV2 weights unavailable:** `{vis_err}`"), kind="warn"),
            ]
        )
    elif not should_run_vis:
        preview_rows_html = []
        for crop_arr, meta in zip(crops_to_run, meta_rows):
            thumb = gray_to_png_data_url(render_crop_48x192_pil(crop_arr))
            preview_rows_html.append(
                f"<tr>"
                f"<td style='padding:6px 8px'><img src='{thumb}' style='height:34px;border:1px solid #334155;border-radius:4px;background:#fff'/></td>"
                f"<td style='padding:6px 8px'>{meta['source']}</td>"
                f"<td style='padding:6px 8px'><code>{meta['expected']}</code></td>"
                f"<td style='padding:6px 8px'><span style='padding:2px 8px;border-radius:999px;background:#1e293b;color:#cbd5e1;font-weight:600;font-size:12px'>Pending click → Run Live VisualCellNetV2</span></td>"
                f"<td style='padding:6px 8px'><code>{meta['true_orient']}</code></td>"
                f"</tr>"
            )
        preview_tbl = (
            "<div style='overflow-x:auto'>"
            "<table style='width:100%;border-collapse:collapse;font-size:13px'>"
            "<thead><tr style='border-bottom:1px solid #334155;text-align:left'>"
            "<th style='padding:6px 8px'>48×192 Crop</th>"
            "<th style='padding:6px 8px'>Origin</th>"
            "<th style='padding:6px 8px'>Ground Truth</th>"
            "<th style='padding:6px 8px'>Status</th>"
            "<th style='padding:6px 8px'>True Orientation</th>"
            "</tr></thead><tbody>"
            + "".join(preview_rows_html)
            + "</tbody></table></div>"
        )
        visual_tab = mo.vstack(
            [
                mo.hstack([cell_upload, run_visual_btn], widths=[1.3, 1.0], align="center"),
                mo.callout(
                    mo.md(
                        "**Visual Cell Reader · दृश्य सेल पाठक:** Click the button above or upload a cropped digit cell to run "
                        "`Form20VisualCellNetV2` live and see how it distinguishes genuinely blank paper (`BLANK`) from a printed `0` and auto-rotates sideways cells."
                    ),
                    kind="info",
                ),
                mo.Html(preview_tbl),
            ],
            gap=0.8,
        )
    else:
        rows_html = []
        for crop_arr, meta, pr in zip(crops_to_run, meta_rows, vis_preds):
            thumb = gray_to_png_data_url(render_crop_48x192_pil(crop_arr))
            verdict = "BLANK (NULL)" if pr["is_blank"] else f"INK: {pr['text'] or '(empty)'}"
            badge_bg = "#1e3a5f" if pr["is_blank"] else "#123f2e"
            badge_fg = "#93c5fd" if pr["is_blank"] else "#6ee7b7"
            rows_html.append(
                f"<tr>"
                f"<td style='padding:6px 8px'><img src='{thumb}' style='height:34px;border:1px solid #334155;border-radius:4px;background:#fff'/></td>"
                f"<td style='padding:6px 8px'>{meta['source']}</td>"
                f"<td style='padding:6px 8px'><code>{meta['expected']}</code></td>"
                f"<td style='padding:6px 8px'><span style='padding:2px 8px;border-radius:999px;background:{badge_bg};color:{badge_fg};font-weight:700;font-size:12px'>{verdict}</span></td>"
                f"<td style='padding:6px 8px'><code>{pr['p_blank']:.4f}</code></td>"
                f"<td style='padding:6px 8px'><code>{pr['orient_deg']}°</code> (true {meta['true_orient']})</td>"
                f"<td style='padding:6px 8px'><code>{pr['confidence']*100:.1f}%</code></td>"
                f"</tr>"
            )
        html_tbl = (
            "<div style='overflow-x:auto'>"
            "<table style='width:100%;border-collapse:collapse;font-size:13px'>"
            "<thead><tr style='border-bottom:1px solid #334155;text-align:left'>"
            "<th style='padding:6px 8px'>48×192 Crop</th>"
            "<th style='padding:6px 8px'>Origin</th>"
            "<th style='padding:6px 8px'>Ground Truth</th>"
            "<th style='padding:6px 8px'>Predicted Output</th>"
            "<th style='padding:6px 8px'>p(Blank)</th>"
            "<th style='padding:6px 8px'>4-Way Orientation</th>"
            "<th style='padding:6px 8px'>Confidence</th>"
            "</tr></thead><tbody>"
            + "".join(rows_html)
            + "</tbody></table></div>"
        )
        visual_tab = mo.vstack(
            [
                mo.hstack(
                    [
                        cell_upload,
                        mo.md(
                            f"**`Form20VisualCellNetV2` (`4.39M` params, pure NumPy)** ran on `{len(crops_to_run)}` crops in `{vis_ms} ms`. "
                            "Notice how genuine blank paper cells output `BLANK (NULL)` (`p_blank > 0.99`) while printed `'0'` outputs `0`, and rotated crops auto-rotate upright before CTC decoding."
                        ),
                    ],
                    widths=[1, 1.5],
                    align="center",
                ),
                mo.Html(html_tbl),
            ],
            gap=0.8,
        )
    return (visual_tab,)


@app.cell
def _(mo):
    tutorial_tab = mo.md("""
    ## Guide & Verification Across 6 Form 20 Layouts · 6 प्रकार के फॉर्म 20 का परीक्षण

    Official Indian Election Commission (ECI) **Form 20 Final Result Sheets** span two decades of inconsistent layouts: rotated pages, missing `Total of Valid Votes` columns, blank placeholder columns, spreadsheet formula errors, and sideways photocopy scans.

    ### How to Check Any Form 20 PDF in 4 Steps · 4 चरणों में फॉर्म 20 जाँचें
    1. **Upload & Choose Scope:** Open Tab 1 (`Table & PDF Digitiser`), upload any official `.pdf`, scan image, or `.csv`, and choose `Single Page` or `All Pages in PDF`.
    2. **Automatic Handling of Digital PDFs vs Pure Photocopy Scans:**
       - Digital PDFs (Types 1–5) are straightened (`0°/90°/180°/270°`) and aligned into tables automatically — even without drawn table borders.
       - Pure photocopy scans with zero or garbled embedded text (Type 6) are auto-rotated (`0°/90°/180°/270°`), projection-deskewed, grid-cleaned, and read directly in your browser with ONNX Runtime Web (WASM SIMD), separating blank paper from printed `0`.
    3. **Header-Independent Column Detection:** `Form20AxialFormer-Nano` (`7.03 MB`) reads across rows and columns to identify polling stations, candidates, NOTA, rejected votes, valid totals, and grand totals regardless of header text or column order.
    4. **Automatic Vote Addition & Safety Stop:** A sheet is **ACCEPTED** only if **100% of audited booths** add up cleanly and clear the safety cutoff. Official spreadsheet errors (such as Returning Officer `=SUM()` truncation on `2007 AC 1 Abdasa`) are held for human review with zero source votes changed.

    ### Verified Results (10 Official Gujarat Form 20 PDFs · 2002–2024)

    | # | Election & Constituency | Form 20 Layout Type | Booth Conservation | Verdict |
    |---|---|---|---|---|
    | 1 | 2022 Assembly · AC 8 Tharad | **Type 1:** Wide post-2008 digital PDF (21 cols) | `49 / 49` (`100%`) | **ACCEPTED** |
    | 2 | 2024 Lok Sabha · AC 1 Abdasa | **Type 1:** Multi-page Lok Sabha digital PDF (18 cols) | `32 / 32` (`100%`) | **ACCEPTED** |
    | 3 | 2012 Assembly · AC 10 Danta | **Type 2:** Rotated `90°` digital PDF | `14 / 14` (`100%`) | **ACCEPTED** |
    | 4 | 2014 Lok Sabha · AC 140 Dabhoi | **Type 2:** Rotated `90°` + `Tendered` before `Total` | `15 / 15` (`100%`) | **ACCEPTED** |
    | 5 | 2017 Assembly · AC 170 Mahuva | **Type 3:** Omitted `Total of Valid Votes` layout | `36 / 36` (`100%`) | **ACCEPTED** |
    | 6 | 2004 Lok Sabha · AC 24 Jodiya | **Type 4:** Pre-2008 borderless underscore PDF | `13 / 13` (`100%`) | **ACCEPTED** |
    | 7 | 2007 Assembly · AC 14 Tankara | **Type 4:** Pre-2008 dense 31-booth borderless PDF | `31 / 31` (`100%`) | **ACCEPTED** |
    | 8 | 2002 Assembly · AC 1 Abdasa | **Type 5A:** Title banner + 5 blank placeholder cols | `18 / 18` (`100%`) | **ACCEPTED** |
    | 9 | 2007 Assembly · AC 1 Abdasa | **Type 5B:** Official RO `=SUM()` truncation (`131` vs `503`, `6,726` omitted votes) | `17 / 17` caught | **SOURCE DEFECT** |
    | 10 | 2019 Lok Sabha · AC 20 Kheralu | **Type 6:** Pure sideways `90°` photocopy scan (desktop CPU OCR) | `13 / 13` (`100%`) | **ACCEPTED** |

    **Totals:** `221 / 221` booths (`100.0%`) verified across all 9 clean official PDFs, plus `17 / 17` booths (`6,726` omitted votes) caught on `2007 AC 1 Abdasa`. Source archive: Harvard Dataverse (`doi:10.7910/DVN/FBG1EJ`); open model weights: Hugging Face (`amitportal/india-boothresults`).
    """)
    return (tutorial_tab,)


@app.cell
def _(mo, table_tab, tutorial_tab, visual_tab):
    tabs = mo.ui.tabs(
        {
            "Table & PDF Digitiser · तालिका व PDF जाँच": table_tab,
            "Visual Cell & Blank-vs-Zero Reader · सेल पाठक": visual_tab,
            "Guide & 6-Type Proof · मार्गदर्शिका": tutorial_tab,
        }
    )
    tabs


if __name__ == "__main__":
    app.run()
