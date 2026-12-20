"""Exercise a running portfolio with the optional Playwright Python package."""

import argparse
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


def check_demos(page, base):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(urljoin(base, "#lab-delimitation"), wait_until="domcontentloaded")
    page.wait_for_selector(".act-pill")

    def click(selector, index=0):
        page.locator(selector).nth(index).evaluate("button => button.click()")

    def set_value(selector, value):
        page.locator(selector).evaluate(
            """(el, value) => {
                el.value = value;
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }""", value
        )

    def outcome():
        return page.locator(".outcome").inner_text()

    tabs = page.locator("#delimitation-tabs [role=tab]")
    assert tabs.all_text_contents()[0].strip().startswith("1 What is a constituency?")
    tabs.first.focus()
    page.keyboard.press("ArrowRight")
    assert page.url.endswith("#lab-boundaries")
    assert tabs.last.get_attribute("aria-selected") == "true"
    assert page.locator('[data-theatre="delimitation"]').get_attribute("aria-selected") == "true"
    page.wait_for_selector("#theatre-sandbox select")
    for chapter in range(8):
        click(".act-pill", chapter)
        # A static map with a changing caption is insufficient. Compare the map interior.
        page.evaluate("""() => {
            const canvas = document.querySelector("#theatre-canvas");
            const c = canvas.getContext("2d");
            const {width:w, height:h} = canvas;
            window.mapPixels = () => c.getImageData(w*.2, h*.2, w*.6, h*.6).data;
        }""")
        set_value("#theatre-scrubber", 5)
        page.evaluate("window.earlyMap = window.mapPixels()")
        set_value("#theatre-scrubber", 95)
        assert page.evaluate("mapPixels().some((v,i) => v !== earlyMap[i])"), chapter
    # Switch state dynamically to verify 36-state map generation works live
    click(".act-pill", 4)
    page.locator("#bound-state-select").select_option("kerala")
    page.wait_for_function("document.querySelector('#theatre-sandbox').innerText.includes('165 Assembly seats')")
    page.locator("#bound-state-select").select_option("himachal")
    page.wait_for_function("document.querySelector('#theatre-sandbox').innerText.includes('36 Assembly seats')")
    click("#theatre-replay")
    assert page.locator("#theatre-play").inner_text() == "Pause"
    click("#theatre-play")
    tabs.last.focus()
    page.keyboard.press("ArrowLeft")
    assert page.url.endswith("#lab-delimitation")
    # Seek through every chapter even when the canvas is below the fold.
    labs = {"delimitation": 8, "boundaries": 8, "corestack": 5, "unroll": 4, "form20": 4, "discourse": 4}
    for width in (320, 390, 768, 1180, 1440):
        page.set_viewport_size({"width": width, "height": 950})
        for lab, chapters in labs.items():
            if lab == "boundaries":
                click("#boundaries-tab")
            else:
                click(f'[data-theatre="{lab}"]')
            assert page.locator("#delimitation-tabs").is_visible() == (lab in {"delimitation", "boundaries"})
            assert page.locator(".act-pill").count() == chapters, lab
            for index in range(chapters):
                click(".act-pill", index)
                set_value("#theatre-scrubber", 63)
                assert not errors, (lab, index, errors)
                overflow = page.evaluate("""() => [...document.querySelectorAll(
                    'body,.site-nav,.delimitation-tabs,.theatre-shell,.theatre-controls-bar,.theatre-sandbox,.choices,.vote-grid,.mini-controls,.f20-applet-panel,.cs-marimo-panel,#gis-plugins-lab'
                )].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className || el.tagName)""")
                assert not overflow, (width, lab, index, overflow)
        print(f"Checked all chapters at {width}px")

    assert page.locator("#theatre-play").inner_text() == "Play"
    click(".act-pill", 2)
    before = outcome()
    click(".options .choices button", 5)
    assert outcome() != before
    click(".act-pill", 3)
    page.locator("textarea").fill("constructor")
    page.locator("textarea").fill("")
    assert "No matching" in outcome()

    click('[data-theatre="form20"]')
    for candidates, total in [(3, "131"), (6, "503")]:
        set_value(".story-slider input", candidates)
        assert total in outcome()
    click(".act-pill", 3)
    for index in range(24):
        click(".vote-grid button", index)
        assert "review" in outcome()
        click(".vote-grid button", index)
        assert "match" in outcome()
    click(".options .choices button", 2)
    assert "blank" in outcome()
    assert page.locator(".f20-applet-panel").is_visible()
    click("[data-mount-f20-applet]")
    assert page.locator(".f20-inline-stage").is_visible()
    assert "wasm/form20former_applet.html" in (page.locator(".f20-inline-iframe").get_attribute("src") or "")
    click("[data-mount-f20-applet]")

    click('[data-theatre="corestack"]')
    assert page.locator(".cs-marimo-panel .cs-marimo-card").count() == 5
    assert page.locator(".cs-marimo-panel [data-open-marimo]").count() == 10
    assert page.locator(".cs-marimo-panel [data-open-geolibre]").count() >= 2

    # Exercise Open GIS Plugins Animated Showcase (GeoLibre + QGIS)
    assert page.locator("#gis-plugins-lab [data-plugin-clip]").count() == 6
    seen_srcs = set()
    for clip_idx in range(6):
        click("#gis-plugins-lab [data-plugin-clip]", clip_idx)
        assert page.locator("#gis-plugins-lab [data-plugin-clip]").nth(clip_idx).get_attribute("aria-pressed") == "true"
        seen_srcs.add(page.locator("#plugin-showcase-video").get_attribute("src") or "")
    assert any("geolibre_" in s for s in seen_srcs) and any("qgis_" in s for s in seen_srcs), seen_srcs
    assert len(seen_srcs) == 6, seen_srcs
    before_pressed = page.locator("#plugin-video-toggle").get_attribute("aria-pressed")
    click("#plugin-video-toggle")
    assert page.locator("#plugin-video-toggle").get_attribute("aria-pressed") in ("true", "false")
    if page.locator("#plugin-video-toggle").get_attribute("aria-pressed") == "true":
        click("#plugin-video-toggle")
        assert page.locator("#plugin-video-toggle").get_attribute("aria-pressed") == "false"
    assert before_pressed in ("true", "false")

    # Exercise separate lazy-preloaded GeoLibre GIS companion modal
    assert page.locator("#geolibre-modal-backdrop").get_attribute("aria-hidden") == "true"
    click("#geolibre-open-btn")
    page.wait_for_selector("#geolibre-modal-backdrop.open")
    assert page.locator("#geolibre-modal-backdrop").get_attribute("aria-hidden") == "false"
    geolibre_src = page.locator("#geolibre-iframe").get_attribute("src") or ""
    assert "https://web.geolibre.app/?embed=1&welcome=0" in geolibre_src, geolibre_src
    click("#geolibre-modal-close")
    assert page.locator("#geolibre-modal-backdrop").get_attribute("aria-hidden") == "true"
    assert "https://web.geolibre.app/?embed=1&welcome=0" in (page.locator("#geolibre-iframe").get_attribute("src") or "")

    click('[data-theatre="unroll"]')
    click(".act-pill", 2)
    click(".options .choices button")
    set_value(".story-slider input", 32)
    assert "clipped" in outcome()
    click(".options .choices button", 1)
    assert "follows" in outcome()

    # Exercise Living Rights & Hero motion controls
    for group in page.locator(".mini-controls").all():
        for button in group.locator("button").all():
            button.evaluate("el => el.click()")
        group.locator(".motion-btn").evaluate("el => el.click()")
    assert page.locator(".motion-btn[aria-pressed=false]").count() == 8

    # Exercise Step + on Essay Workbench across all 13 models to guarantee live stepping
    page.wait_for_selector("#library-workbench .cdemo-pick-btn")
    pick_btns = page.locator("#library-workbench .cdemo-pick-btn")
    assert pick_btns.count() == 13
    for idx in range(13):
        click("#library-workbench .cdemo-pick-btn", idx)
        before_txt = page.locator("#library-workbench .cdemo-readout").inner_text()
        click("#library-workbench .cdemo-step-btn")
        after_txt = page.locator("#library-workbench .cdemo-readout").inner_text()
        assert after_txt != before_txt, f"Step + did not update model index {idx}"

    # Verify Treatise Reader opens companion model expanded by default + renders native inline plots
    page.evaluate("location.hash = '#concept-time-delimited-currency'")
    page.wait_for_selector("#concept-modal-backdrop.open")
    assert page.locator("#concept-modal-demo .cdemo-grid").is_visible()
    assert page.locator("#concept-modal-body [data-inline-plot] canvas").count() == 2
    assert page.locator("#concept-modal-body .concept-figure-btn").count() == 0
    click("#concept-modal-close")

    page.locator("#catalog-search").fill("delimitatoin")
    assert page.locator(".catalog-card").count() >= 1, "Fuzzy catalog search failed for typo 'delimitatoin'"
    page.locator("#catalog-search").fill("qgis")
    assert page.locator(".catalog-card").count() >= 1, "Catalog search failed for 'qgis'"
    page.locator("#catalog-search").fill("digipin")
    assert page.locator(".catalog-card").count() >= 1, "Catalog search failed for 'digipin'"
    page.locator("#catalog-search").fill("zznomatch")
    assert page.locator(".catalog-card").count() == 0
    click("#cmd-open-btn")
    page.locator("#cmd-input").fill("migraton flows")
    page.keyboard.press("Enter")
    page.wait_for_selector("#work-india_internal_migration_mapping:target")
    print("Portfolio labs, essay workbench, inline plots, and navigation passed.")

    page.goto(urljoin(base, "musings.html"), wait_until="domcontentloaded")
    page.wait_for_selector("#tax-matrix span")
    for teams in (1, 10, 20):
        set_value("#tax-teams", teams)
        assert page.locator("#tax-matrix span").count() == teams * 5
        assert f"{(teams - 1) * 5} avoidable" in page.locator("#tax-counts").inner_text()
    assert not errors, errors

    page.goto(urljoin(base, "profile.html"), wait_until="domcontentloaded")
    page.wait_for_selector("[data-domain-filter]")
    for domain in ("policy", "frugal-ai", "geospatial", "institutions", "all"):
        click(f'[data-domain-filter="{domain}"]')
        assert page.locator(f'[data-domain-filter="{domain}"]').get_attribute("aria-pressed") == "true"
        assert page.locator("#profile-filter-status").inner_text().strip()
    click("#theme-toggle")
    assert page.locator("#theme-toggle").get_attribute("aria-pressed") == "true"
    click("#theme-toggle")
    for width in (320, 390, 768, 1180, 1440):
        page.set_viewport_size({"width": width, "height": 950})
        overflow = page.evaluate("""() => [...document.querySelectorAll(
            'body,.site-nav,.profile-hero,.profile-stat-card,.conviction-grid,.pillar-grid,.role-list,.systems-grid,.pub-list,.edu-grid'
        )].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className || el.tagName)""")
        assert not overflow, ("profile.html", width, overflow)

    page.goto(urljoin(base, "notebook.html"), wait_until="domcontentloaded")
    page.wait_for_selector(".nb-entry")
    assert page.locator(".nb-entry [data-inline-plot] canvas").count() >= 1
    for kind in ("lab", "research", "book", "writing", "all"):
        click(f'[data-nb-kind="{kind}"]')
        assert page.locator(f'[data-nb-kind="{kind}"]').get_attribute("aria-pressed") == "true"
    page.locator("#nb-search").fill("NYAY")
    assert page.locator(".nb-entry").count() >= 1
    click("#nb-reset")
    click('[data-open-marimo="nyay_land_mechanisms"]')
    page.wait_for_selector("#marimo-modal-backdrop.open")
    assert "wasm/nyay_land_mechanisms.html" in (page.locator("#marimo-iframe").get_attribute("src") or "")
    click("#marimo-modal-close")
    click('[data-open-marimo="form20former_applet"]')
    page.wait_for_selector("#marimo-modal-backdrop.open")
    assert "wasm/form20former_applet.html" in (page.locator("#marimo-iframe").get_attribute("src") or "")
    click("#marimo-modal-close")
    click('[data-open-marimo="corestack_05_use_stac"]')
    page.wait_for_selector("#marimo-modal-backdrop.open")
    assert "wasm/corestack_05_use_stac.html" in (page.locator("#marimo-iframe").get_attribute("src") or "")
    click("#marimo-modal-close")
    for width in (320, 390, 768, 1180, 1440):
        page.set_viewport_size({"width": width, "height": 950})
        overflow = page.evaluate("""() => [...document.querySelectorAll(
            'body,.site-nav,.nb-hero,.nb-featured-applet,.nb-marimo-grid,.geolibre-companion-card,.nb-feed,.nb-entry'
        )].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className || el.tagName)""")
        assert not overflow, ("notebook.html", width, overflow)
    assert not errors, errors
    print("Lab controls, Living Rights, Musings, Profile and Notebook passed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", nargs="?", default="http://localhost:8000/")
    parser.add_argument("--chromium", help="Use an existing Chromium executable")
    parser.add_argument("--no-webgl", action="store_true", help="Exercise the overhead map fallback")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=args.chromium, args=["--disable-webgl"] if args.no_webgl else []
        )
        check_demos(browser.new_page(reduced_motion="reduce"), args.base)
        browser.close()
