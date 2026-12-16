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
                    'body,.delimitation-tabs,.theatre-shell,.theatre-controls-bar,.theatre-sandbox,.choices,.vote-grid,.mini-controls'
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

    click('[data-theatre="unroll"]')
    click(".act-pill", 2)
    click(".options .choices button")
    set_value(".story-slider input", 32)
    assert "clipped" in outcome()
    click(".options .choices button", 1)
    assert "follows" in outcome()

    for group in page.locator(".mini-controls").all():
        for button in group.locator("button").all():
            button.evaluate("el => el.click()")
        group.locator(".motion-btn").evaluate("el => el.click()")
    assert page.locator(".motion-btn[aria-pressed=false]").count() == 8

    # Avoid fetching third-party tiles in the automated regression check.
    page.locator("#map-roads").evaluate("el => { if (el.checked) el.click() }")
    page.evaluate("location.hash = '#atlas'")
    page.wait_for_function("document.querySelector('#map-area').options.length === 116")
    for layer in range(3):
        click("#map-mode button", layer)
        for year in range(8):
            click("#map-years button", year)
            assert "mm" in page.locator("#map-result").inner_text()
    click("#himachal")
    page.wait_for_function("document.querySelector('#map-area').options.length === 68")
    click("#map-mode button", 1)
    assert page.locator("#map-area option").count() == 36
    assert "31,564" in page.locator("#map-result").inner_text()

    page.locator("#catalog-search").fill("zznomatch")
    assert page.locator(".catalog-card").count() == 0
    click("#cmd-open-btn")
    page.locator("#cmd-input").fill("migration flows")
    page.keyboard.press("Enter")
    page.wait_for_selector("#work-india_internal_migration_mapping:target")
    print("Field maps and portfolio navigation passed.")

    page.goto(urljoin(base, "musings.html"), wait_until="domcontentloaded")
    page.wait_for_selector("#tax-matrix span")
    for teams in (1, 10, 20):
        set_value("#tax-teams", teams)
        assert page.locator("#tax-matrix span").count() == teams * 5
        assert f"{(teams - 1) * 5} avoidable" in page.locator("#tax-counts").inner_text()
    assert not errors, errors
    print("Lab controls, Living Rights and Musings passed.")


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
