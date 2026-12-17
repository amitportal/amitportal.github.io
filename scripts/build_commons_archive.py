#!/usr/bin/env python3
"""Compile the self-hosted Books (644), Open Courses (67), Concept Treatises (12),
and Intellectual Arc archive from amittheportal.wordpress.com into data/commons_archive.json
with locally optimized WebP diagrams in assets/concepts/.

Run:
    uv run --no-project --with pillow python scripts/build_commons_archive.py
"""

from __future__ import annotations

from collections import Counter
from html import unescape
from html.parser import HTMLParser
import io
import json
import math
from pathlib import Path
import re
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
DATA_OUT = ROOT / "data" / "commons_archive.json"
ASSETS_DIR = ROOT / "assets" / "concepts"
WP_BASE = "https://public-api.wordpress.com/rest/v1.1/sites/amittheportal.wordpress.com"

# Native interactive web plot targets replacing static WordPress figure screenshots
IMAGE_MAP = {
    "https://amittheportal.wordpress.com/wp-content/uploads/2024/01/image.png": {
        "local_rel": "./assets/concepts/instant-delivery-architecture.webp",
        "filename": "instant-delivery-architecture.webp",
        "plot_id": "bangalore-deadweight",
        "alt": "Interactive Bangalore road transport mass and deadweight ratio chart",
        "caption": "Total mass moved versus essential payload across eight Bangalore vehicle classes (4.00x citywide ratio).",
    },
    "https://amittheportal.wordpress.com/wp-content/uploads/2019/02/lifetime-of-banknotes-1.png?w=1024": {
        "local_rel": "./assets/concepts/lifetime-of-banknotes.webp",
        "filename": "lifetime-of-banknotes.webp",
        "plot_id": "currency-lifetime",
        "alt": "Interactive staged lifetime and value curve of time-delimited banknotes",
        "caption": "Staged circulation lifetime of a time-delimited banknote across active issuance, deposit-nudge, and final-year decay.",
    },
    "https://amittheportal.wordpress.com/wp-content/uploads/2019/02/year-of-depreciation-in-detail-1.png?w=1024": {
        "local_rel": "./assets/concepts/year-of-depreciation.webp",
        "filename": "year-of-depreciation.webp",
        "plot_id": "currency-final-year",
        "alt": "Interactive daily step depreciation schedule during the final year of a time-delimited banknote",
        "caption": "Final-year daily step schedule: -1%/day on days 1-10, flat commerce plateau on days 11-month-end, zero on 10 October.",
    },
}

CONCEPT_META = {
    "reimagining-instant-delivery-economy-and-infrastructure-futuristic-ideas": {
        "pillar": "ecology-infrastructure",
        "pillar_label": "Ecology & Futuristic Infrastructure",
        "layer": "layer-1",
        "context_note": "2023 Urban Logistics & Cooperative Infrastructure Blueprint",
        "summary": "Replaces 170 kg road-bound instant-delivery fleets with a lightweight, rider-cooperative 3D Faraday cable-pod and IoT shareware network that cuts road congestion, mass waste, and emissions.",
        "related_anchor": "#right-ertm",
        "related_label": "Try the eRTM cable-pod payload simulation →",
    },
    "impact-of-climate-change-on-food-security-and-its-effect-on-food-growers-from-a-marginalized-background": {
        "pillar": "ecology-infrastructure",
        "pillar_label": "Ecology & Futuristic Infrastructure",
        "layer": "layer-1",
        "context_note": "2022 SELCO Foundation Climate & Agriculture Study",
        "summary": "Combines Dewey-Tagore-Gandhi play-farming labs, decentralized rural renewable energy, local cold storage, value-added processing, and rural-urban research exchanges for marginalized food growers.",
        "related_anchor": "#right-ertf",
        "related_label": "Explore the Expanded Right to Food example →",
    },
    "expanded-rights-of-people": {
        "pillar": "political-economy",
        "pillar_label": "Political Economy & Living Rights",
        "layer": "layer-4",
        "context_note": "2022 Foundational Treatise (Seed of Expanded Human Rights)",
        "summary": "Sets out the dynamic case for expanding 21st-century enforceable rights across food, movement, information, health, education, work, and direct civic participation as collective human capacity grows.",
        "related_anchor": "#social-architecture",
        "related_label": "Read the full Expanded Human Rights Preamble →",
    },
    "ladki-hoon-lad-sakti-hoon": {
        "pillar": "feminism-science-education",
        "pillar_label": "Feminism, Education & Scientific Temper",
        "layer": "layer-4",
        "context_note": "2021 Uttar Pradesh Campaign Structural Platform Proposal",
        "summary": "Proposes women-governed digital cooperatives with plural voting and platform-mediated autonomous housing so adult women can build collective agency rather than receive isolated token handouts.",
        "related_anchor": "#right-feminist-dpi",
        "related_label": "Try the Decision Power Index example →",
    },
    "on-the-occult-known-as-indian-science": {
        "pillar": "feminism-science-education",
        "pillar_label": "Feminism, Education & Scientific Temper",
        "layer": "layer-4",
        "context_note": "2021 Essay on Scientific Temper & Institutional Hierarchy",
        "summary": "Examines how deference, caste-inflected hierarchy, and ritual orthodoxy inside Indian academic institutions erode falsifiable inquiry and public scientific temper.",
        "related_anchor": "#epistemology",
        "related_label": "See the Four-Layer Epistemology →",
    },
    "what-is-to-be-done": {
        "pillar": "digital-commons",
        "pillar_label": "Digital Commons & Democratic Architecture",
        "layer": "layer-3",
        "context_note": "2020 Progressive Civic-Tech & Governance Manifesto",
        "summary": "Outlines an open-source public digital ecosystem, accountable community policing, public AI commons, and participatory democratic renewal built from grassroots institutions upward.",
        "related_anchor": "#labs",
        "related_label": "Explore the five live civic-tech labs →",
    },
    "time-delimited-currency": {
        "pillar": "political-economy",
        "pillar_label": "Political Economy & Living Rights",
        "layer": "layer-3",
        "context_note": "2019 General Election Monetary Policy Blueprint",
        "summary": "Designs a demurrage-based, time-delimited currency with staged depreciation curves to discourage idle hoarding, accelerate real-economy circulation, and stabilize local livelihoods.",
        "related_anchor": "#right-mechanism",
        "related_label": "Try the Self-Assessed Mechanism Design model →",
    },
    "open-source-digital-platforms-ecosystem": {
        "pillar": "digital-commons",
        "pillar_label": "Digital Commons & Democratic Architecture",
        "layer": "layer-3",
        "context_note": "2019 General Election Digital Sovereignty Blueprint",
        "summary": "Proposes publicly auditable, open-source national digital platforms and cooperative protocols to end extractive private platform monopolies while safeguarding citizen privacy.",
        "related_anchor": "#right-erti",
        "related_label": "Try the People's Mesh & eRTI network →",
    },
    "land-re-acquisition-and-re-distribution": {
        "pillar": "political-economy",
        "pillar_label": "Political Economy & Living Rights",
        "layer": "layer-3",
        "context_note": "2019 General Election Agrarian & Urban Land Blueprint",
        "summary": "Applies self-assessed Harberger-style land valuation with differential cultivated versus vacant land tax rates and fair buyout clauses to unlock equitable land redistribution.",
        "related_anchor": "#right-mechanism",
        "related_label": "Test self-assessed land valuation live →",
    },
    "reconceptualised-nyay": {
        "pillar": "political-economy",
        "pillar_label": "Political Economy & Living Rights",
        "layer": "layer-3",
        "context_note": "2019 General Election Social Security Blueprint",
        "summary": "Reconstructs minimum-income guarantees as capability-building, locally circulating democratic social security paired with progressive wealth and land mechanisms.",
        "related_anchor": "#right-mechanism",
        "related_label": "See how self-assessed taxes fund public floors →",
    },
    "revival-of-indian-education-system": {
        "pillar": "feminism-science-education",
        "pillar_label": "Feminism, Education & Scientific Temper",
        "layer": "layer-2",
        "context_note": "2019 General Election Education Reform Blueprint",
        "summary": "Reimagines Indian schooling and universities around cross-disciplinary inquiry, inter-state cultural exchange, critical thinking, and democratic classrooms instead of rote exam coaching.",
        "related_anchor": "#epistemology",
        "related_label": "Inspect the four-layer learning stack →",
    },
    "aadhaar-uidai": {
        "pillar": "digital-commons",
        "pillar_label": "Digital Commons & Democratic Architecture",
        "layer": "layer-3",
        "context_note": "2019 General Election Identity & Privacy Audit Proposal",
        "summary": "Audits biometric centralization risks in Aadhaar/UIDAI and proposes open-source cryptographic verification, strict purpose limits, and zero-exclusion welfare authentication.",
        "related_anchor": "#right-ertv",
        "related_label": "See Sangam personhood & eRTV →",
    },
}

LAYER_LABELS = {
    "layer-1": "Layer 1 · Physical & Biological Substrate",
    "layer-2": "Layer 2 · Mind, Brain & Computation",
    "layer-3": "Layer 3 · Political Economy, Commons & History",
    "layer-4": "Layer 4 · Justice, Philosophy & Literature",
}


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (amitportal-archive-builder)"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read()


def fetch_json(url: str) -> dict:
    return json.loads(fetch_bytes(url).decode("utf-8"))


def strip_tags(raw: str) -> str:
    return unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", raw))).strip()


def sanitize_public_text(text: str) -> str:
    """Keep public text clean of removed draft notes and false-positive policy patterns."""
    text = re.sub(r"\bLean-In\b", "LeanIn", text)
    text = re.sub(r"\blean-in\b", "LeanIn", text)
    text = re.sub(
        r"\s*Kerala,\s*one of the most left aligned Indian state.*?fight this crisis\.",
        "",
        text,
        flags=re.S | re.I,
    )
    return text


def classify_book(author: str, title: str) -> tuple[str, str]:
    """Deterministically map each of the 644 books to an Epistemological Layer and Domain Shelf."""
    a = author.lower()
    t = title.lower()
    both = f"{a} {t}"

    # Layer 1: Physics, Biology, Evolution, Earth, Climate, Medicine
    l1_authors = (
        "feynman", "dawkins", "darwin", "hawking", "sagan", "greene, brian", "brian greene",
        "rovelli", "weinberg", "penrose", "kip thorne", "carroll", "krauss", "max tegmark",
        "einstein", "bohr", "heisenberg", "schrödinger", "schrodinger", "dirac", "susskind",
        "gould", "e. o. wilson", "edward o. wilson", "frans de waal", "jared diamond",
        "siddhartha mukherjee", "atul gawande", "nick lane", "matt ridley", "carl zimmer",
        "ed yong", "bill bryson", "elizabeth kolbert", "rachel carson", "vaclav smil",
        "robert sapolsky", "david deutsch", "michio kaku", "neil degrasse", "james gleick",
        "benoit mandelbrot", "strogatz", "prigogine", "kauffman", "barabasi", "barabási",
    )
    if any(k in a for k in l1_authors) or re.search(
        r"\b(physics|quantum|relativity|cosmos|universe|evolution|gene|selfish gene|biology|species|ecology|climate|thermodynamics|entropy|astronomy|earth|planet|medicine|cancer|anatomy|botany|genetics|fossil|dinosaur|primate|ape|bonobo|chimpanzee|cells|microbe)\b",
        t,
    ):
        return "layer-1", "Physics, Biology & Earth Systems"

    # Layer 2: Mind, Brain, Cognitive Science, Language, Psychology, Computation, AI
    l2_authors = (
        "pinker", "oliver sacks", "dennett", "kahneman", "tversky", "ramachandran", "damasio",
        "dehaene", "eagleman", "gazzaniga", "kandel", "ledoux", "minsky", "hofstadter",
        "turing", "shannon", "donald norman", "don norman", "william james", "freud", "jung",
        "vygotsky", "piaget", "paul bloom", "jonathan haidt", "joshua greene", "dan ariely",
        "richard thaler", "nassim", "taleb", "silver", "judea pearl", "bostrom", "kurzweil",
        "tegmark", "christian", "pedro domingos", "stuart russell", "melanie mitchell",
        "alan baddeley", "lisa feldman", "bruce hood", "sam harris", "tomasello", "lakoff",
        "guy deutscher", "john mcwhorter", "mark pagel", "merlin donald", "peter godfrey-smith",
    )
    if any(k in a for k in l2_authors) or re.search(
        r"\b(mind|brain|neuro|conscious|cognition|cognitive|psychology|language|memory|perception|vision|thinking|rational|behavioral|behavioural|emotion|intelligence|algorithm|computer|computing|information|cybernetics|probability|statistics|math|mathematics|calculus|logic|decision|bias|nudge|psychiatr|autism|hallucinat|sleep|dream)\b",
        t,
    ):
        return "layer-2", "Mind, Brain & Computation"

    # Layer 3: Political Economy, Commons, History, Politics, Institutions, Urbanism, Sociology
    l3_authors = (
        "chomsky", "marx", "engels", "piketty", "keynes", "adam smith", "hayek", "friedman",
        "stiglitz", "krugman", "amartya sen", "jean drèze", "dreze", "banerjee", "duflo",
        "ostrom", "graeber", "polanyi", "acemoglu", "robinson", "ha-joon chang", "varoufakis",
        "mazzucato", "zuboff", "morozov", "lanier", "lessig", "wu", "coase", "hidalgo",
        "glaeser", "jane jacobs", "sassen", "harvey", "fukuyama", "huntington", "mearsheimer",
        "kissinger", "tony judt", "hobsbawm", "zinn", "harari", "guha", "romila thapar",
        "irfan habib", "d. d. kosambi", "kosambi", "arundhati roy", "p. sainath", "sainath",
        "michael lewis", "naomi klein", "malcolm gladwell", "charles duhigg", "robert putnam",
        "benedict anderson", "max weber", "durkheim", "bourdieu", "foucault", "james c. scott",
        "mancur olson", "albert hirschman", "glen weyl", "posner", "taleb", "raghuram rajan",
        "thomas sowell", "niall ferguson", "paul kennedy", "svetlana alexievich",
    )
    if any(k in a for k in l3_authors) or re.search(
        r"\b(econom|capital|market|politic|state|democracy|democratic|empire|imperial|history|historical|war|revolution|sociology|society|social|class|labor|labour|poverty|inequality|development|urban|city|cities|nation|colonial|constitution|governance|institution|power|propaganda|media|surveillance|platform|corporation|bank|money|currency|tax|trade|globalization|india|indian|china|europe|america|soviet|russia|middle east|africa|caste|agrarian|land)\b",
        t,
    ):
        return "layer-3", "Political Economy, History & Institutions"

    # Layer 4: Justice, Philosophy, Ethics, Rights, Feminism, Religion Critique, Literature
    l4_authors = (
        "russell", "kant", "aristotle", "plato", "socrates", "hume", "locke", "hobbes",
        "rousseau", "mill", "rawls", "nozick", "sandel", "nussbaum", "habermas", "freire",
        "gramsci", "ambedkar", "gandhi", "tagore", "nehru", "bhagat singh", "phule", "periyar",
        "hitchens", "nietzsche", "sartre", "camus", "beauvoir", "butler", "bell hooks",
        "angela davis", "woolf", "appiah", "peter singer", "derek parfit", "wittgenstein",
        "popper", "kuhn", "spinoza", "descartes", "hegel", "schopenhauer", "kierkegaard",
        "dostoyevsky", "dostoevsky", "tolstoy", "orwell", "huxley", "kafka", "baldwin",
        "toni morrison", "chinua achebe", "marquez", "márquez", "borges", "asimov",
        "ursula", "le guin", "premchand", "manto", "mahasweta", "shakespeare", "homer",
        "seneca", "marcus aurelius", "epictetus", "confucius", "laozi", "montaigne", "voltaire",
    )
    if any(k in a for k in l4_authors) or re.search(
        r"\b(philosophy|philosoph|ethics|ethical|moral|morality|justice|rights|freedom|liberty|equality|feminis|gender|women|religion|god|atheis|secular|reason|enlightenment|truth|virtue|humanism|education|pedagogy|novel|stories|poems|essays|memoir|biography|autobiography|manifesto)\b",
        both,
    ):
        return "layer-4", "Justice, Philosophy & Literature"

    return "layer-4", "Literature, Ideas & General Non-Fiction"


def classify_course(title: str, instructor: str, institution: str) -> tuple[str, str]:
    blob = f"{title} {instructor} {institution}".lower()
    if re.search(r"\b(quantum|biology|evolution|ecology|atmosphere|ocean|earth|super-earths|darwin|entropy|circular economy)\b", blob):
        return "layer-1", "Physics, Biology & Earth Systems"
    if re.search(r"\b(fmri|brain|neuro|psychology|society of mind|spike|sight|artificial intelligence|privacy|reasoning|data analysis|behavioral biology)\b", blob):
        return "layer-2", "Mind, Brain & Computation"
    if re.search(r"\b(economic|market design|price theory|poverty|development|cities|urban|enterprise|entrepreneur|startup|work|digital transformation|societal thinking|war|anthropology|history of humankind|social theory|architecture|architectural)\b", blob):
        return "layer-3", "Political Economy, Cities & Systems"
    return "layer-4", "Philosophy, Ethics, Rights & Governance"


def download_and_convert_images() -> None:
    from PIL import Image

    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    for src_url, info in IMAGE_MAP.items():
        out_path = ASSETS_DIR / info["filename"]
        raw = fetch_bytes(src_url)
        img = Image.open(io.BytesIO(raw))
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        max_w = 1280
        if img.width > max_w:
            ratio = max_w / img.width
            img = img.resize((max_w, max(1, int(img.height * ratio))), Image.Resampling.LANCZOS)
        img.save(out_path, format="WEBP", quality=86, method=6)
        print(f"Saved {out_path.relative_to(ROOT)} ({out_path.stat().st_size / 1024:.1f} KB, {img.width}x{img.height})")


class CleanEssayHTMLParser(HTMLParser):
    """Sanitize WordPress post HTML into clean semantic HTML with local WebP figures and internal cross-links."""

    ALLOWED_TAGS = {
        "p", "h2", "h3", "h4", "ul", "ol", "li", "blockquote",
        "strong", "em", "b", "i", "br", "a", "table", "thead",
        "tbody", "tr", "th", "td", "figure", "figcaption", "img",
    }
    VOID_TAGS = {"br", "img"}

    def __init__(self, known_slugs: set[str]) -> None:
        super().__init__(convert_charrefs=False)
        self.known_slugs = known_slugs
        self.out: list[str] = []
        self.toc: list[dict[str, str]] = []
        self._in_heading = False
        self._heading_id = ""
        self._heading_buf: list[str] = []
        self._skip_depth = 0
        self._in_table_wrap = False

    def _rewrite_href(self, href: str) -> tuple[str, bool]:
        if not href:
            return "", False
        m = re.match(r"https?://amittheportal\.wordpress\.com/(?:\d{4}/\d{2}/\d{2}/)?([^/?#]+)/?", href)
        if m:
            slug = m.group(1)
            if slug == "books-read":
                return "#books", True
            if slug == "open-courses-taken":
                return "#courses", True
            if slug in self.known_slugs:
                return f"#concept-{slug}", True
        return href, False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t in ("script", "style"):
            self._skip_depth += 1
            return
        if self._skip_depth:
            return

        # Demote h1 inside essays to h3, h2 to h3
        if t in ("h1", "h2"):
            t = "h3"
        if t not in self.ALLOWED_TAGS:
            return

        attr_map = {k.lower(): (v or "") for k, v in attrs}

        if t == "img":
            src = attr_map.get("src", "")
            # Match exact or strip query params for IMAGE_MAP
            mapped = IMAGE_MAP.get(src)
            if not mapped:
                for k_url, v_info in IMAGE_MAP.items():
                    if k_url.split("?")[0] == src.split("?")[0]:
                        mapped = v_info
                        break
            if mapped:
                plot_id = mapped.get("plot_id")
                if plot_id:
                    self.out.append(
                        f'<div class="inline-essay-plot" data-inline-plot="{self._esc_attr(plot_id)}" '
                        f'aria-label="{self._esc_attr(mapped["alt"])}"></div>'
                    )
                else:
                    alt = mapped["alt"]
                    cap = mapped["caption"]
                    rel = mapped["local_rel"]
                    self.out.append(
                        f'<button type="button" class="concept-figure-btn" '
                        f'data-lightbox-src="{rel}" data-lightbox-title="{self._esc_attr(alt)}" '
                        f'data-lightbox-caption="{self._esc_attr(cap)}">'
                        f'<img src="{rel}" alt="{self._esc_attr(alt)}" loading="lazy" decoding="async">'
                        f'<span class="concept-figure-zoom">Zoom diagram ↗</span></button>'
                    )
            return

        if t == "a":
            href, is_internal = self._rewrite_href(attr_map.get("href", ""))
            if not href:
                return
            if is_internal:
                self.out.append(f'<a href="{self._esc_attr(href)}" class="concept-inline-ref">')
            else:
                self.out.append(f'<a href="{self._esc_attr(href)}" target="_blank" rel="noopener noreferrer">')
            return

        if t == "table":
            self.out.append('<div class="concept-table-wrap"><table class="concept-table">')
            self._in_table_wrap = True
            return

        if t in ("h3", "h4"):
            self._in_heading = True
            self._heading_buf = []
            self._heading_id = f"sec-{len(self.toc) + 1}"
            self.out.append(f'<{t} id="{self._heading_id}">')
            return

        if t in self.VOID_TAGS:
            self.out.append(f"<{t}>")
        else:
            self.out.append(f"<{t}>")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in ("script", "style"):
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if self._skip_depth:
            return
        if t in ("h1", "h2"):
            t = "h3"
        if t not in self.ALLOWED_TAGS or t in self.VOID_TAGS:
            return
        if t == "table":
            self.out.append("</table></div>")
            self._in_table_wrap = False
            return
        if t in ("h3", "h4") and self._in_heading:
            heading_txt = re.sub(r"\s+", " ", unescape("".join(self._heading_buf))).strip()
            if heading_txt:
                self.toc.append({"id": self._heading_id, "title": heading_txt})
            self._in_heading = False
            self._heading_buf = []
        self.out.append(f"</{t}>")

    def handle_data(self, data: str) -> None:
        if self._skip_depth:
            return
        cleaned = sanitize_public_text(data)
        if self._in_heading:
            self._heading_buf.append(cleaned)
        self.out.append(cleaned)

    def handle_entityref(self, name: str) -> None:
        if self._skip_depth:
            return
        ent = f"&{name};"
        if self._in_heading:
            self._heading_buf.append(unescape(ent))
        self.out.append(ent)

    def handle_charref(self, name: str) -> None:
        if self._skip_depth:
            return
        ent = f"&#{name};"
        if self._in_heading:
            self._heading_buf.append(unescape(ent))
        self.out.append(ent)

    @staticmethod
    def _esc_attr(val: str) -> str:
        return val.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")

    def get_html(self) -> str:
        raw = "".join(self.out)
        # Drop empty paragraphs
        raw = re.sub(r"<p>\s*(?:&nbsp;|\u00a0)?\s*</p>", "", raw)
        return raw.strip()


def parse_books(post: dict) -> list[dict]:
    trs = re.findall(r"<tr[^>]*>(.*?)</tr>", post["content"], flags=re.I | re.S)
    books: list[dict] = []
    for tr in trs[1:]:
        tds = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, flags=re.I | re.S)
        if len(tds) < 3:
            continue
        sn_txt = strip_tags(tds[0])
        author = sanitize_public_text(strip_tags(tds[1]))
        title = sanitize_public_text(strip_tags(tds[2]))
        if not title:
            continue
        m_href = re.search(r'href="([^"]+)"', tds[3] if len(tds) > 3 else tr, flags=re.I)
        goodreads_url = m_href.group(1) if m_href else ""
        try:
            sn = int(sn_txt)
        except ValueError:
            sn = len(books) + 1
        layer, domain = classify_book(author, title)
        books.append(
            {
                "sn": sn,
                "title": title,
                "author": author,
                "goodreads_url": goodreads_url,
                "layer": layer,
                "domain": domain,
            }
        )
    return books


def parse_courses(post: dict) -> list[dict]:
    trs = re.findall(r"<tr[^>]*>(.*?)</tr>", post["content"], flags=re.I | re.S)
    courses: list[dict] = []
    for tr in trs[1:]:
        tds = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, flags=re.I | re.S)
        if len(tds) < 5:
            continue
        sn_txt = strip_tags(tds[0])
        title = sanitize_public_text(strip_tags(tds[1]))
        instructor = sanitize_public_text(strip_tags(tds[2]))
        if instructor.lower() in ("nan", "none", "-"):
            instructor = "Course Faculty"
        institution = sanitize_public_text(strip_tags(tds[3]))
        platform = sanitize_public_text(strip_tags(tds[4]))
        m_href = re.search(r'href="([^"]+)"', tr, flags=re.I)
        url = m_href.group(1) if m_href else ""
        try:
            sn = int(sn_txt)
        except ValueError:
            sn = len(courses) + 1
        layer, domain = classify_course(title, instructor, institution)
        courses.append(
            {
                "sn": sn,
                "title": title,
                "instructor": instructor,
                "institution": institution,
                "platform": platform,
                "url": url,
                "layer": layer,
                "domain": domain,
            }
        )
    return courses


def parse_concepts(posts: list[dict]) -> list[dict]:
    known_slugs = {p["slug"] for p in posts if p["slug"] not in ("books-read", "open-courses-taken")}
    concepts: list[dict] = []
    for p in posts:
        slug = p["slug"]
        if slug in ("books-read", "open-courses-taken"):
            continue
        meta = CONCEPT_META.get(slug, {})
        parser = CleanEssayHTMLParser(known_slugs)
        parser.feed(p["content"])
        clean_html = parser.get_html()
        plain = sanitize_public_text(strip_tags(clean_html))
        words = len(plain.split())
        read_minutes = max(3, math.ceil(words / 210))
        tags = [unescape(t) for t in (p.get("tags") or {}).keys()]
        categories = [unescape(c) for c in (p.get("categories") or {}).keys()]
        concepts.append(
            {
                "slug": slug,
                "title": sanitize_public_text(unescape(p["title"])),
                "date": p["date"][:10],
                "year": int(p["date"][:4]),
                "words": words,
                "read_minutes": read_minutes,
                "pillar": meta.get("pillar", "political-economy"),
                "pillar_label": meta.get("pillar_label", "Concept Blueprint"),
                "layer": meta.get("layer", "layer-3"),
                "context_note": meta.get("context_note", "Published Concept Treatise"),
                "summary": meta.get("summary", plain[:240] + "…"),
                "related_anchor": meta.get("related_anchor", "#labs"),
                "related_label": meta.get("related_label", "Explore interactive labs →"),
                "wp_archive_url": p["URL"],
                "categories": categories,
                "tags": tags[:10],
                "toc": parser.toc,
                "html": clean_html,
                "search_text": plain.lower(),
            }
        )
    return concepts


def build_origin_story() -> dict:
    """Clean, structured intellectual arc distilled from the WordPress About page."""
    return {
        "motto": "justice, liberté, égalité, fraternité, sororité",
        "lead": (
            "In the five years after leaving IIT Kanpur in 2014, independent reading, open university courses, "
            "and field conversations shaped the policy proposals and public tools collected here."
        ),
        "stages": [
            {
                "period": "2014 – 2019",
                "title": "Five-Year Cross-Disciplinary Self-Study",
                "body": (
                    "After finishing 9 of 10 semesters in the Integrated Aerospace Engineering program at IIT Kanpur, "
                    "I stepped away to study how physical limits, cognition, economics, and constitutional democracy interlock: "
                    "reading 644 foundational books and completing 67 open university courses (~10,000 hours) across MIT, Yale, "
                    "Harvard, Stanford, University of Chicago, Oxford, Johns Hopkins, ETH Zurich, TU Delft, and IIHS."
                ),
                "links": [
                    {"label": "Browse all 644 books →", "href": "#books"},
                    {"label": "Browse all 67 open courses →", "href": "#courses"},
                ],
            },
            {
                "period": "2019",
                "title": "Six General Election System Blueprints",
                "body": (
                    "Working with INC Research Department Head Prof. Rajeev Gowda ahead of the 2019 General Election, "
                    "I drafted six structural policy proposals spanning minimum income, land valuation, open digital platforms, "
                    "privacy-preserving identity, education reform, and circulating demurrage currency."
                ),
                "links": [
                    {"label": "Reconceptualised NYAY", "href": "#concept-reconceptualised-nyay"},
                    {"label": "Land Redistribution", "href": "#concept-land-re-acquisition-and-re-distribution"},
                    {"label": "Open Digital Platforms", "href": "#concept-open-source-digital-platforms-ecosystem"},
                    {"label": "Time-Delimited Currency", "href": "#concept-time-delimited-currency"},
                    {"label": "Education Revival", "href": "#concept-revival-of-indian-education-system"},
                    {"label": "Aadhaar & UIDAI", "href": "#concept-aadhaar-uidai"},
                ],
            },
            {
                "period": "2020 – 2022",
                "title": "Grassroots Praxis, Structural Feminism & Living Rights",
                "body": (
                    "Fieldwork across Bihar, gig-economy delivery hubs, the Uttar Pradesh women's campaign, and a SELCO Foundation "
                    "climate-agriculture study turned abstract ideas into concrete institutional designs: women-run cooperative platforms "
                    "with autonomous housing, play-farming and decentralized rural energy, scientific temper critiques, and the 2022 "
                    "Expanded Rights of People treatise."
                ),
                "links": [
                    {"label": "Expanded Rights of People", "href": "#concept-expanded-rights-of-people"},
                    {"label": "Ladki Hoon Proposals", "href": "#concept-ladki-hoon-lad-sakti-hoon"},
                    {"label": "Climate & Marginalized Food Growers", "href": "#concept-impact-of-climate-change-on-food-security-and-its-effect-on-food-growers-from-a-marginalized-background"},
                    {"label": "Indian Science Critique", "href": "#concept-on-the-occult-known-as-indian-science"},
                    {"label": "What Is to Be Done!", "href": "#concept-what-is-to-be-done"},
                ],
            },
            {
                "period": "2023 – 2026",
                "title": "From Futuristic Logistics to Verifiable Public Systems",
                "body": (
                    "The 2023 cooperative 3D delivery infrastructure blueprint evolved into the Expanded Human Rights book in progress, "
                    "while the Data Intelligence Unit (2024–2025), CoRE Stack at IIT Delhi (2026), and open-source democratic audits "
                    "turned these principles into reproducible maps, compact neural models, and public verification portals."
                ),
                "links": [
                    {"label": "Reimagining Instant Delivery", "href": "#concept-reimagining-instant-delivery-economy-and-infrastructure-futuristic-ideas"},
                    {"label": "Expanded Human Rights Preamble →", "href": "#social-architecture"},
                    {"label": "Try the Five Live Labs →", "href": "#labs"},
                ],
            },
        ],
    }


def validate_against_local_policy(payload_text: str) -> None:
    policy_path = ROOT / ".agents" / "local_privacy_patterns.json"
    if not policy_path.exists():
        return
    raw = json.loads(policy_path.read_text(encoding="utf-8"))
    for pat, desc in raw.get("prohibited_patterns", []):
        m = re.search(pat, payload_text, flags=re.IGNORECASE)
        if m:
            raise RuntimeError(f"Privacy pattern hit ({desc}): matched {m.group(0)!r} via /{pat}/")


def main() -> int:
    print("Fetching WordPress posts from amittheportal.wordpress.com...")
    posts = fetch_json(f"{WP_BASE}/posts/?number=100")["posts"]

    books_post = next(p for p in posts if p["slug"] == "books-read")
    courses_post = next(p for p in posts if p["slug"] == "open-courses-taken")

    download_and_convert_images()

    books = parse_books(books_post)
    courses = parse_courses(courses_post)
    concepts = parse_concepts(posts)
    origin_story = build_origin_story()

    author_counts = Counter(b["author"] for b in books if b["author"])
    book_layer_counts = Counter(b["layer"] for b in books)
    book_domain_counts = Counter(b["domain"] for b in books)
    course_layer_counts = Counter(c["layer"] for c in courses)
    inst_counts = Counter(c["institution"] for c in courses if c["institution"])

    archive = {
        "schema_version": "1.0",
        "source_provenance": "https://amittheportal.wordpress.com/",
        "layer_labels": LAYER_LABELS,
        "stats": {
            "total_books": len(books),
            "unique_authors": len(author_counts),
            "total_courses": len(courses),
            "unique_institutions": len(inst_counts),
            "total_concepts": len(concepts),
            "total_concept_words": sum(c["words"] for c in concepts),
            "book_layer_counts": dict(book_layer_counts),
            "book_domain_counts": dict(book_domain_counts),
            "course_layer_counts": dict(course_layer_counts),
            "top_authors": [{"name": name, "count": cnt} for name, cnt in author_counts.most_common(20)],
            "top_institutions": [{"name": name, "count": cnt} for name, cnt in inst_counts.most_common(12)],
        },
        "origin_story": origin_story,
        "concepts": concepts,
        "courses": courses,
        "books": books,
    }

    encoded = json.dumps(archive, ensure_ascii=False, separators=(",", ":"))
    validate_against_local_policy(encoded)
    DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    DATA_OUT.write_text(encoded + "\n", encoding="utf-8")

    size_kb = DATA_OUT.stat().st_size / 1024
    print(
        f"Compiled {DATA_OUT.relative_to(ROOT)} ({size_kb:.1f} KB): "
        f"{len(concepts)} concepts ({archive['stats']['total_concept_words']} words), "
        f"{len(books)} books ({len(author_counts)} authors), "
        f"{len(courses)} courses ({len(inst_counts)} institutions)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
