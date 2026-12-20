#!/usr/bin/env python3
"""Automated verification suite for amitportal.github.io.

Checks:
1. Git hygiene: legacy Jekyll files removed and no local PDFs, DOCX files,
   or environment files tracked or left visible to Git.
2. Public hygiene: no local OS home paths, banned buzzwords, or optional
   local private blocklist hits across all staged public files.
3. Asset, JSON, ES6 module import/export, and HTML DOM ID integrity.
4. Concise sentence lengths in README.md.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

PUBLIC_FILES_GLOBS = [
    "index.html",
    "notebook.html",
    "profile.html",
    "musings.html",
    "README.md",
    "css/*.css",
    "js/*.js",
    "js/theatres/*.js",
    "data/*.json",
    "data/india-states/*.json",
    "assets/*.svg",
    "scripts/*.py",
    "notebooks/*.py",
    "writings/*",
]

GENERIC_PROHIBITED_PATTERNS = [
    (r"/(?:home|Users)/[A-Za-z0-9_.-]+/", "Local workstation home directory path leak"),
    (r"[A-Za-z]:\\\\Users\\\\", "Local Windows user directory path leak"),
]

BANNED_BUZZWORDS = [
    "leverage",
    "leveraging",
    "utilize",
    "utilizing",
    "revolutionize",
    "revolutionizing",
    "cutting-edge",
    "paradigm-shifting",
    "game-changing",
    "seamless",
    "seamlessly",
    "synergy",
]


def load_local_policy() -> tuple[list[tuple[str, str]], list[str]]:
    policy_path = ROOT / ".agents" / "local_privacy_patterns.json"
    if not policy_path.exists():
        return [], []
    raw = json.loads(policy_path.read_text(encoding="utf-8"))
    patterns = [(p[0], p[1]) for p in raw.get("prohibited_patterns", [])]
    preserved = list(raw.get("preserved_local_files", []))
    return patterns, preserved


def gather_public_files() -> list[Path]:
    files: list[Path] = []
    for pattern in PUBLIC_FILES_GLOBS:
        files.extend(sorted(ROOT.glob(pattern)))
    return files


def check_git_isolation(preserved_local_files: list[str], errors: list[str]) -> None:
    tracked = subprocess.check_output(["git", "-C", str(ROOT), "ls-files"], text=True).splitlines()
    status = subprocess.check_output(["git", "-C", str(ROOT), "status", "--porcelain"], text=True).splitlines()

    for forbidden in ["index.md", "config.yml", ".env", *preserved_local_files]:
        if forbidden in tracked:
            errors.append(f"Git still tracks forbidden legacy/local file: {forbidden}")

    for line in status:
        if not line:
            continue
        code = line[:2]
        path = line[3:].strip().strip('"')
        if code.startswith("D"):
            continue
        if (
            any(path.endswith(ext) for ext in (".pdf", ".docx"))
            or path in preserved_local_files
            or path.startswith((".env", ".applications", ".backup", ".profile", ".references", "important-", "draft_"))
        ):
            errors.append(f"Untracked or staged private file visible to Git: {line}")

    for preserved in preserved_local_files:
        if not (ROOT / preserved).exists():
            errors.append(f"Local user file missing on disk: {preserved}")


def check_content_hygiene(
    files: list[Path],
    extra_patterns: list[tuple[str, str]],
    errors: list[str],
    warnings: list[str],
) -> None:
    patterns = [*GENERIC_PROHIBITED_PATTERNS, *extra_patterns]
    for path in files:
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(ROOT)
        for pat, desc in patterns:
            if re.search(pat, text, flags=re.IGNORECASE):
                errors.append(f"Hygiene check failed ({desc}) in {rel}: matched /{pat}/")

        if path.suffix in {".md", ".html", ".js"} and path.name != "portfolio_benchmarks.json":
            lower = text.lower()
            for bw in BANNED_BUZZWORDS:
                if re.search(rf"\b{re.escape(bw)}\b", lower):
                    errors.append(f"Banned buzzword '{bw}' found in {rel}")

    readme_text = (ROOT / "README.md").read_text(encoding="utf-8")
    in_code = False
    for line in readme_text.splitlines():
        if line.strip().startswith("```"):
            in_code = not in_code
            continue
        if in_code or not line.strip() or line.lstrip().startswith(("#", "|", "-")):
            continue
        for sent in re.split(r"(?<=[.!?])\s+", line.strip()):
            words = [w for w in re.findall(r"[A-Za-z0-9'-]+", sent) if w]
            if len(words) > 28:
                warnings.append(f"Long sentence ({len(words)} words) in README.md: {sent[:70]}...")


def check_assets_json_and_dom(errors: list[str]) -> None:
    bench_path = ROOT / "data" / "portfolio_benchmarks.json"
    if not bench_path.exists():
        errors.append("Missing data/portfolio_benchmarks.json")
        return

    data = json.loads(bench_path.read_text(encoding="utf-8"))
    size_kb = bench_path.stat().st_size / 1024
    if size_kb > 120:
        errors.append(f"portfolio_benchmarks.json too large: {size_kb:.1f} KB (>120 KB)")

    for key in ("delimitation", "discourse", "unroll", "form20", "corestack"):
        if key not in data:
            errors.append(f"Missing section '{key}' in portfolio_benchmarks.json")

    if len(data.get("delimitation", {}).get("states", [])) != 36:
        errors.append("Expected exactly 36 states/UTs in delimitation.states")

    hp = data["delimitation"]["himachal"]
    seats = {row["id"]: row["pop"] for row in hp["assembly"]}

    drawing = json.loads((ROOT / "data/boundaries.json").read_text(encoding="utf-8"))
    local = drawing["local"]
    units = local["units"]
    sides = {unit["seat"] for unit in units}
    assembly = {seat["id"]: seat for seat in drawing["state"]["assembly"]}
    if not drawing["fingerprint"].startswith(hp["frozen_sha256"]):
        errors.append("The drawing and the constituency lab use different assignments")
    if {key: seat["population"] for key, seat in assembly.items()} != seats:
        errors.append("The drawing and portfolio benchmarks must show the same Assembly seats")
    if len(sides) != 2 or not sides.issubset(assembly) or not local["boundary"]:
        errors.append("The local view needs two Assembly seats and a shared boundary")
    for side in sides:
        pending = {i for i, unit in enumerate(units) if unit["seat"] == side}
        frontier = [pending.pop()]
        while frontier:
            current = frontier.pop()
            for a, b, _ in local["links"]:
                if current in (a, b):
                    other = b if a == current else a
                    if other in pending:
                        pending.remove(other)
                        frontier.append(other)
        if pending:
            errors.append(f"Disconnected units in the {side} example")
    groups = drawing["state"]["parliament"]
    if len(assembly) != 36 or len(groups) != 7 or sum(g["population"] for g in groups) != hp["population"]:
        errors.append("Unexpected seat count or population in boundary animation")
    for group in groups:
        members = [a for a in assembly.values() if a["pcId"] == group["id"]]
        if {a["id"] for a in members} != set(group["members"]) or sum(a["population"] for a in members) != group["population"]:
            errors.append(f"Invalid Assembly grouping in the animation for {group['id']}")

    outline_path = ROOT / "data" / "india_outline.json"
    if not outline_path.exists():
        errors.append("Missing data/india_outline.json")
    else:
        outline = json.loads(outline_path.read_text(encoding="utf-8"))
        if len(outline.get("states", [])) != 36:
            errors.append(f"Expected 36 states in india_outline.json, got {len(outline.get('states', []))}")
        states_dir = ROOT / "data" / "india-states"
        for st in outline.get("states", []):
            sp = states_dir / f"{st['slug']}.json"
            if not sp.exists():
                errors.append(f"Missing per-state bundle: data/india-states/{st['slug']}.json")
                continue
            sb = json.loads(sp.read_text(encoding="utf-8"))
            if len(sb.get("assembly", [])) != sb.get("assembly_seats") or len(sb.get("parliament", [])) != sb.get("parliament_seats"):
                errors.append(f"Seat count mismatch in data/india-states/{st['slug']}.json")
            if sum(pc["pop"] for pc in sb.get("parliament", [])) != sb.get("population"):
                errors.append(f"Population mismatch in data/india-states/{st['slug']}.json")

    for seat in hp["parliament"]:
        members = [row for row in hp["assembly"] if row["pc_id"] == seat["id"]]
        if len(members) != seat["ac_count"] or sum(row["pop"] for row in members) != seat["pop"]:
            errors.append(f"Assembly grouping or population mismatch for {seat['id']}")
    if sum(seat["pop"] for seat in hp["parliament"]) != hp["population"]:
        errors.append("Himachal Pradesh population mismatch")
    if {d["code"] for d in hp["districts"]} != {r["id"] for r in hp["esre_audit"]}:
        errors.append("District shapes and isolation checks must cover the same areas")

    for html_name in ("index.html", "notebook.html", "profile.html", "musings.html"):
        html_path = ROOT / html_name
        if not html_path.exists():
            errors.append(f"Missing HTML page: {html_name}")
            continue
        html_text = html_path.read_text(encoding="utf-8")
        for ref in re.findall(r'(?:href|src|poster|data-lightbox-src)="(\./[^"#]+)', html_text):
            target = (ROOT / ref[2:]).resolve()
            if not target.exists():
                errors.append(f"Broken local asset reference in {html_name}: {ref}")

    for req_asset in [
        "assets/valley.webp",
        "assets/vendor/three.module.min.js",
        "assets/vendor/THREE-LICENSE",
        *(f"assets/fonts/{script}{suffix}" for script in ("devanagari", "gujarati", "tamil")
          for suffix in (".woff2", "-LICENSE")),
        "assets/profile.jpg",
        "assets/favicon.png",
        "assets/apple-touch-icon.png",
        "favicon.ico",
        "assets/hall-of-shame/eci-hall-of-shame-scans.webp",
        "assets/hall-of-shame/eci-zoomed-form20-pathologies.webp",
        "assets/hall-of-shame/eci-before-after-recovery.webp",
        "assets/concepts/instant-delivery-architecture.webp",
        "assets/concepts/lifetime-of-banknotes.webp",
        "assets/concepts/year-of-depreciation.webp",
        "assets/form20-proof/type1_2022_tharad.webp",
        "assets/form20-proof/type2_2014_dabhoi_reordered.webp",
        "assets/form20-proof/type3_2017_mahuva_omitted_valid.webp",
        "assets/form20-proof/type4_2007_tankara_borderless.webp",
        "assets/form20-proof/type5_2007_abdasa_ro_defect.webp",
        "assets/form20-proof/type6_2019_kheralu_scan.webp",
        "data/writings_feed.json",
        "feed.xml",
        "wasm/form20former_applet.html",
        "wasm/form20former_notebook.html",
        "wasm/nyay_land_mechanisms.html",
        "wasm/nyay_land_mechanisms_code.html",
        "wasm/time_delimited_currency.html",
        "wasm/time_delimited_currency_code.html",
        "wasm/public_information_tax.html",
        "wasm/public_information_tax_code.html",
        "wasm/delimitation_link_cost.html",
        "wasm/delimitation_link_cost_code.html",
        "wasm/corestack_01_introduction.html",
        "wasm/corestack_01_introduction_code.html",
        "wasm/corestack_02_know_your_micro_watershed.html",
        "wasm/corestack_02_know_your_micro_watershed_code.html",
        "wasm/corestack_03_surface_waterbodies.html",
        "wasm/corestack_03_surface_waterbodies_code.html",
        "wasm/corestack_04_know_your_village.html",
        "wasm/corestack_04_know_your_village_code.html",
        "wasm/corestack_05_use_stac.html",
        "wasm/corestack_05_use_stac_code.html",
        "plugins/geolibre-corestack/plugin.json",
        "plugins/geolibre-corestack/dist/index.js",
        "plugins/geolibre-corestack/dist/style.css",
        "plugins/geolibre-corestack/geolibre-corestack-0.5.0.zip",
        "plugins/geolibre-digipin/plugin.json",
        "plugins/geolibre-digipin/dist/index.js",
        "plugins/geolibre-digipin/dist/style.css",
        "plugins/geolibre-digipin/geolibre-digipin-0.1.1.zip",
        "assets/plugins/geolibre_60fps_water_flow.mp4",
        "assets/plugins/geolibre_3d_deltag_extrusion.mp4",
        "assets/plugins/geolibre_lulc_swipe_compare.mp4",
        "assets/plugins/geolibre_raindrop_poster.webp",
        "assets/plugins/geolibre_3d_deltag_poster.webp",
        "assets/plugins/geolibre_lulc_swipe_poster.webp",
        "assets/plugins/qgis_rivers_canals_flow.mp4",
        "assets/plugins/qgis_mws_inflow_outflow.mp4",
        "assets/plugins/qgis_waterbodies_seasons.mp4",
        "assets/plugins/qgis_cropping_9yr.mp4",
    ]:
        asset_path = ROOT / req_asset
        if not asset_path.exists() or asset_path.stat().st_size == 0:
            errors.append(f"Missing or empty optimized web asset: {req_asset}")

    commons_path = ROOT / "data" / "commons_archive.json"
    if not commons_path.exists():
        errors.append("Missing data/commons_archive.json")
    else:
        commons = json.loads(commons_path.read_text(encoding="utf-8"))
        if len(commons.get("books", [])) != 644:
            errors.append(f"Expected 644 books in commons_archive.json, got {len(commons.get('books', []))}")
        if len(commons.get("courses", [])) != 67:
            errors.append(f"Expected 67 courses in commons_archive.json, got {len(commons.get('courses', []))}")
        if len(commons.get("concepts", [])) != 12:
            errors.append(f"Expected 12 concept treatises in commons_archive.json, got {len(commons.get('concepts', []))}")

    page_js_pairs = [
        ("index.html", ["app.js", "living-rights-animations.js", "library.js", "marimo-runner.js", "geolibre-runner.js"]),
        ("notebook.html", ["notebook.js", "marimo-runner.js", "geolibre-runner.js"]),
        ("profile.html", ["profile.js", "geolibre-runner.js"]),
        ("musings.html", ["musings.js", "marimo-runner.js", "geolibre-runner.js"]),
    ]
    for html_name, scripts in page_js_pairs:
        html_ids = set(re.findall(r'id="([^"]+)"', (ROOT / html_name).read_text(encoding="utf-8")))
        for js_name in scripts:
            js_top = ROOT / "js" / js_name
            js_txt = js_top.read_text(encoding="utf-8")
            for ref_id in re.findall(r'getElementById\("([^"]+)"\)', js_txt):
                if ref_id not in html_ids:
                    errors.append(f"{js_top.relative_to(ROOT)} references missing HTML id in {html_name}: #{ref_id}")

    js_files = sorted((ROOT / "js").rglob("*.js"))
    exports_map: dict[Path, set[str]] = {}
    for jf in js_files:
        txt = jf.read_text(encoding="utf-8")
        exports_map[jf.resolve()] = set(
            re.findall(r"export\s+(?:const|let|var|function|class)\s+([A-Za-z0-9_$]+)", txt)
        )

    for js_file in js_files:
        txt = js_file.read_text(encoding="utf-8")
        for imp in re.findall(r'from\s+"(\.[^"]+)"', txt):
            resolved = (js_file.parent / imp).resolve()
            if not resolved.exists():
                errors.append(f"Broken JS import in {js_file.relative_to(ROOT)}: {imp}")
        for m in re.finditer(r'import\s*\{([^}]+)\}\s*from\s*"(\.[^"]+)"', txt):
            names = [n.strip().split(" as ")[0].strip() for n in m.group(1).split(",") if n.strip()]
            resolved = (js_file.parent / m.group(2)).resolve()
            missing = [n for n in names if n not in exports_map.get(resolved, set())]
            if missing:
                errors.append(f"Missing JS exports {missing} imported by {js_file.relative_to(ROOT)} from {m.group(2)}")


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    extra_patterns, preserved_local_files = load_local_policy()
    files = gather_public_files()

    check_git_isolation(preserved_local_files, errors)
    check_content_hygiene(files, extra_patterns, errors, warnings)
    check_assets_json_and_dom(errors)

    print(f"Verified {len(files)} public files across amitportal.github.io.")
    for w in warnings:
        print(f"WARN: {w}")
    if errors:
        for e in errors:
            print(f"FAIL: {e}")
        return 1
    print("PASS: Git isolation, content hygiene, assets, DOM IDs, and module checks all passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
