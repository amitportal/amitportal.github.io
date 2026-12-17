#!/usr/bin/env python3
"""Compile rich multi-format entries in writings/ into data/writings_feed.json and feed.xml,
and optionally export Marimo WASM interactive apps + editable code editions from notebooks/*.py to wasm/*.html.

Usage:
    python3 scripts/build_writings.py
    uv run --no-project --with marimo python scripts/build_writings.py --export-wasm
"""

from __future__ import annotations

import argparse
import csv
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape, unescape
import io
import json
import math
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
WRITINGS_DIR = ROOT / "writings"
NOTEBOOKS_DIR = ROOT / "notebooks"
WASM_DIR = ROOT / "wasm"
FEED_JSON = ROOT / "data" / "writings_feed.json"
FEED_XML = ROOT / "feed.xml"
SITE_URL = "https://amitportal.github.io"

KIND_LABELS = {
    "writing": "Writing & Idea",
    "research": "Research Commentary",
    "book": "Book Note & Recommendation",
    "link": "Article & Marginalia",
    "lab": "Interactive Python App",
}

STATUS_LABELS = {
    "evergreen": "Evergreen",
    "working": "Working Note",
    "draft-note": "Field Note",
}


def notebook_targets(slug: str) -> list[tuple[str, str, list[str]]]:
    code_slug = "form20former_notebook" if slug == "form20former_applet" else f"{slug}_code"
    return [
        (slug, "run", ["--no-show-code"]),
        (code_slug, "edit", []),
    ]


def parse_frontmatter(raw: str) -> tuple[dict, str]:
    """Parse lightweight YAML-like frontmatter delimited by --- lines (stdlib only)."""
    norm = raw.replace("\r\n", "\n").replace("\r", "\n")
    if not norm.startswith("---\n") and norm.strip() != "---":
        return {}, norm.strip()
    parts = norm.split("\n---", 1)
    if len(parts) < 2:
        return {}, norm.strip()
    header = parts[0].lstrip("-").strip()
    body = parts[1].lstrip("\n")
    meta: dict = {}
    for line in header.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or ":" not in line:
            continue
        key, val = line.split(":", 1)
        key = key.strip()
        val = val.strip()
        if val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            if inner:
                parsed_row = next(csv.reader(io.StringIO(inner), skipinitialspace=True), [])
                meta[key] = [x.strip().strip('"').strip("'") for x in parsed_row if x.strip()]
            else:
                meta[key] = []
        else:
            meta[key] = val.strip('"').strip("'")
    return meta, body.strip()


def expand_shortcodes(text: str) -> str:
    """Replace {{plot:id}} and {{marimo:slug}} shortcodes with rich interactive HTML mounts."""
    text = re.sub(
        r"\{\{\s*plot:([a-z0-9_-]+)\s*\}\}",
        lambda m: (
            f'<div class="inline-essay-plot" data-inline-plot="{escape(m.group(1))}" '
            f'aria-label="Interactive inline plot {escape(m.group(1))}"></div>'
        ),
        text,
    )

    def _marimo_card(m):
        slug = m.group(1)
        code_slug = "form20former_notebook" if slug == "form20former_applet" else f"{slug}_code"
        label = (m.group(2) or "Launch interactive browser app").strip()
        return (
            '<div class="nb-marimo-embed">'
            '<div class="nb-marimo-embed-copy">'
            '<span class="badge emerald">Interactive Browser App · Runs Immediately (Code Editable)</span>'
            f"<strong>{escape(label)}</strong>"
            "<span>Opens ready to play right in your browser — or click Edit Python Code any time to inspect and modify the code.</span>"
            "</div>"
            '<div class="nb-marimo-embed-actions">'
            f'<button type="button" class="btn btn-primary" data-open-marimo="{escape(slug)}">Launch Interactive App</button>'
            f'<button type="button" class="btn btn-secondary" data-open-marimo="{escape(code_slug)}">Edit Python Code ✎</button>'
            f'<a class="mini-link" href="./wasm/{escape(slug)}.html" target="_blank" rel="noopener noreferrer">Full Screen ↗</a>'
            "</div></div>"
        )

    text = re.sub(r"\{\{\s*marimo:([a-z0-9_-]+)(?:\|([^}]+))?\s*\}\}", _marimo_card, text)
    return text


def render_inline_md(s: str) -> str:
    s = re.sub(r"`([^`]+)`", lambda m: f"<code>{escape(m.group(1))}</code>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", s)
    s = re.sub(
        r"\[([^\]]+)\]\(([^)\s]+)\)",
        lambda m: (
            f'<a href="{escape(m.group(2))}">{m.group(1)}</a>'
            if m.group(2).startswith(("#", "./", "/"))
            else f'<a href="{escape(m.group(2))}" target="_blank" rel="noopener noreferrer">{m.group(1)} ↗</a>'
        ),
        s,
    )
    return s


def markdown_with_html_to_html(body: str) -> str:
    """Convert Markdown prose while preserving raw HTML blocks (including multi-line tags), tables, figures, SVGs, and shortcodes."""
    body = expand_shortcodes(body.replace("\r\n", "\n"))
    placeholders: dict[str, str] = {}

    def _stash(match: re.Match) -> str:
        tok = f"__RAW_HTML_BLOCK_{len(placeholders)}__"
        placeholders[tok] = match.group(0).strip()
        return f"\n\n{tok}\n\n"

    # Protect balanced top-level raw HTML blocks so internal blank lines are not split into <p> tags
    for tag in ("div", "figure", "table", "pre", "svg", "details"):
        body = re.sub(
            rf"^<{tag}\b[^>]*>.*?</{tag}>\s*$",
            _stash,
            body,
            flags=re.IGNORECASE | re.DOTALL | re.MULTILINE,
        )

    blocks = re.split(r"\n\s*\n", body.strip())
    out: list[str] = []
    for blk in blocks:
        b = blk.strip()
        if not b:
            continue
        if b in placeholders:
            out.append(placeholders[b])
            continue
        if re.match(r"^<(?:div|figure|table|section|article|blockquote|svg|canvas|details|iframe|pre|ul|ol)\b", b, re.I):
            out.append(b)
            continue
        if b.startswith("### "):
            out.append(f"<h4>{render_inline_md(b[4:].strip())}</h4>")
            continue
        if b.startswith("## "):
            out.append(f"<h3>{render_inline_md(b[3:].strip())}</h3>")
            continue
        if b.startswith("> "):
            quote_lines = " ".join(ln.lstrip("> ").strip() for ln in b.splitlines())
            out.append(f"<blockquote>{render_inline_md(quote_lines)}</blockquote>")
            continue
        lines = b.splitlines()
        if all(ln.lstrip().startswith("- ") for ln in lines):
            items = "".join(f"<li>{render_inline_md(ln.lstrip()[2:].strip())}</li>" for ln in lines)
            out.append(f"<ul>{items}</ul>")
            continue
        out.append(f"<p>{render_inline_md(' '.join(ln.strip() for ln in lines))}</p>")
    return "\n".join(out)


def export_marimo_notebooks() -> list[dict]:
    """Export every notebooks/*.py to BOTH a default runnable app (`wasm/<slug>.html`,
    `--mode run --no-show-code`) AND an editable Python code view (`wasm/<slug>_code.html`,
    or `wasm/form20former_notebook.html` for `form20former_applet`, `--mode edit`).
    """
    WASM_DIR.mkdir(parents=True, exist_ok=True)
    exported: list[dict] = []
    for py_path in sorted(NOTEBOOKS_DIR.glob("*.py")):
        slug = py_path.stem
        for out_slug, mode, extra_flags in notebook_targets(slug):
            out_html = WASM_DIR / f"{out_slug}.html"
            cmd = [
                sys.executable,
                "-m",
                "marimo",
                "export",
                "html-wasm",
                str(py_path),
                "-o",
                str(out_html),
                "--mode",
                mode,
                "--no-sandbox",
                *extra_flags,
                "--single-file",
                "-f",
            ]
            subprocess.run(cmd, check=True)
            exported.append(
                {
                    "slug": out_slug,
                    "mode": mode,
                    "wasm_url": f"./wasm/{out_slug}.html",
                    "source_path": f"notebooks/{slug}.py",
                    "size_kb": round(out_html.stat().st_size / 1024, 1),
                }
            )
            print(f"Exported {out_html.relative_to(ROOT)} ({mode}, {out_html.stat().st_size / 1024:.1f} KB)")
    return exported


def build_rss(entries: list[dict]) -> str:
    now_dt = datetime.now(timezone.utc)
    now_rfc = format_datetime(now_dt)
    items_xml: list[str] = []
    for e in entries[:30]:
        try:
            dt = datetime.strptime(e["date"], "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError:
            dt = now_dt
        link = f"{SITE_URL}/notebook.html#entry-{e['slug']}"
        items_xml.append(
            "    <item>\n"
            f"      <title>{escape(e['title'])}</title>\n"
            f"      <link>{escape(link)}</link>\n"
            f'      <guid isPermaLink="true">{escape(link)}</guid>\n'
            f"      <pubDate>{format_datetime(dt)}</pubDate>\n"
            f"      <category>{escape(e['kind_label'])}</category>\n"
            f"      <description>{escape(e['summary'])}</description>\n"
            "    </item>"
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0">\n'
        "  <channel>\n"
        "    <title>Amit Kumar — Living Notebook, Research &amp; Reading Stream</title>\n"
        f"    <link>{SITE_URL}/notebook.html</link>\n"
        "    <description>Ongoing writings, book recommendations, research commentary, article marginalia, and interactive browser apps by Amit Kumar.</description>\n"
        "    <language>en-in</language>\n"
        f"    <lastBuildDate>{now_rfc}</lastBuildDate>\n"
        + "\n".join(items_xml)
        + "\n  </channel>\n"
        "</rss>\n"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--export-wasm", action="store_true", help="Re-export notebooks/*.py to wasm/*.html via marimo")
    args = parser.parse_args()

    notebooks_meta: list[dict] = []
    if args.export_wasm:
        notebooks_meta = export_marimo_notebooks()
    else:
        for py_path in sorted(NOTEBOOKS_DIR.glob("*.py")):
            slug = py_path.stem
            for out_slug, mode, _ in notebook_targets(slug):
                wasm_file = WASM_DIR / f"{out_slug}.html"
                notebooks_meta.append(
                    {
                        "slug": out_slug,
                        "mode": mode,
                        "wasm_url": f"./wasm/{out_slug}.html",
                        "source_path": f"notebooks/{slug}.py",
                        "size_kb": round(wasm_file.stat().st_size / 1024, 1) if wasm_file.exists() else 0.0,
                    }
                )

    entries: list[dict] = []
    seen_slugs: set[str] = set()
    for src in sorted(list(WRITINGS_DIR.glob("*.md")) + list(WRITINGS_DIR.glob("*.html"))):
        raw = src.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        slug = meta.get("slug") or re.sub(r"^\d{4}-\d{2}-\d{2}-", "", src.stem)
        if slug in seen_slugs:
            raise ValueError(f"Duplicate writing slug '{slug}' in {src}")
        seen_slugs.add(slug)
        kind = meta.get("kind", "writing")
        status = meta.get("status", "working")
        html = expand_shortcodes(body) if src.suffix == ".html" else markdown_with_html_to_html(body)
        plain = unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))).strip()
        words = len(plain.split())
        entries.append(
            {
                "slug": slug,
                "title": meta.get("title", slug.replace("-", " ").title()),
                "date": meta.get("date", "2026-12-17"),
                "kind": kind,
                "kind_label": KIND_LABELS.get(kind, "Note"),
                "status": status,
                "status_label": STATUS_LABELS.get(status, "Working Note"),
                "summary": meta.get("summary", plain[:220]),
                "tags": meta.get("tags", []),
                "author_or_source": meta.get("author_or_source", ""),
                "external_url": meta.get("external_url", ""),
                "external_label": meta.get("external_label", ""),
                "marimo_slug": meta.get("marimo_slug", ""),
                "promote_to": meta.get("promote_to", []),
                "words": words,
                "read_minutes": max(1, math.ceil(words / 210)),
                "html": html,
                "search_text": f"{meta.get('title', '')} {meta.get('summary', '')} {meta.get('author_or_source', '')} {' '.join(meta.get('tags', []))} {plain}".lower(),
            }
        )

    entries.sort(key=lambda e: (e["date"], e["slug"]), reverse=True)
    payload = {
        "schema_version": "1.0",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(entries),
        "notebooks": notebooks_meta,
        "entries": entries,
    }
    FEED_JSON.parent.mkdir(parents=True, exist_ok=True)
    FEED_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    FEED_XML.write_text(build_rss(entries), encoding="utf-8")
    print(f"Compiled {len(entries)} entries into {FEED_JSON.relative_to(ROOT)} and {FEED_XML.relative_to(ROOT)}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
