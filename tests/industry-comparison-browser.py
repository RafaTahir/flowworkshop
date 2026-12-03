"""Check the public industry comparison on a local Flow server."""
import os
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/")


def choose_voice(group, phrase):
    group.get_by_role("button", name="Speak an industry", exact=True).click()
    manual = group.get_by_role("button", name="Use device dictation", exact=True)
    editor = group.get_by_role("textbox", name="Review your spoken answer", exact=True)
    expect(manual.or_(editor).first).to_be_visible()
    if manual.is_visible():
        manual.click()
    editor.fill(phrase)
    group.get_by_role("button", name="Use this answer", exact=True).click()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("FLOW_CHROMIUM_PATH"))
    try:
        errors = []
        for width in [320, 1280]:
            context = browser.new_context(viewport={"width": width, "height": 840}, reduced_motion="reduce")
            context.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(BASE).netloc else route.abort())
            page = context.new_page()
            page.set_default_timeout(30000)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(BASE + "/#/nyc/compare", wait_until="domcontentloaded")
            expect(page.get_by_role("heading", name="Compare NYC industries")).to_be_visible()
            expect(page.locator(".flow-compare-table tbody tr")).to_have_count(5)
            first = page.get_by_role("button", name=re.compile("^First industry"))
            second = page.get_by_role("button", name=re.compile("^Second industry"))
            first.press("Enter")
            choices = page.get_by_role("region", name="Choose the first industry")
            expect(choices.get_by_role("link")).to_have_count(19)
            expect(choices.get_by_role("link", name=re.compile("^Retail Trade"))).to_have_count(0)
            choices.get_by_role("button", name="Close choices").press("Escape")
            expect(first).to_be_focused()
            first.click()
            choices.get_by_role("link", name=re.compile("^Mining")).press("Enter")
            expect(first).to_contain_text("Mining")
            second.click()
            options = page.get_by_role("region", name="Choose the second industry")
            choose_voice(options, "NAICS 21")
            expect(page.get_by_role("status").filter(has_text="already in the comparison")).to_be_visible()
            choose_voice(options, "NAICS ninety two")
            expect(second).to_contain_text("Public Administration")
            expect(page.get_by_text("These columns cover different employer groups.", exact=False)).to_be_visible()
            page.get_by_role("button", name="Jobs", exact=True).click()
            expect(page.get_by_role("table")).to_contain_text("Withheld")
            expect(page.get_by_role("table")).to_contain_text("Unavailable")
            expect(page.get_by_role("button", name="Jobs", exact=True)).to_have_attribute("aria-pressed", "true")
            page.get_by_role("button", name="Annual wages", exact=True).click()
            expect(page.locator(".flow-compare-period")).to_contain_text("2025 annual wage totals")
            expect(page.get_by_role("table")).to_contain_text("No row")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.reload(wait_until="domcontentloaded")
            expect(page.get_by_role("button", name="Annual wages", exact=True)).to_have_attribute("aria-pressed", "true")
            page.get_by_text("Coverage, withheld values and sources", exact=True).click()
            expect(page.get_by_text("Source checked 2026-12-03.", exact=True)).to_be_visible()
            with page.expect_download() as event:
                page.get_by_role("button", name="Download comparison").click()
            text = event.value.path().read_text("utf-8")
            assert "2025 annual wage totals" in text and "NAICS 92" in text and "Withheld" in text and "No row" in text
            assert "https://data.bls.gov/cew/data/api/2025/a/area/36005.csv" in text and "industry=92" in text
            assert page.get_by_role("link", name="Sector evidence for Public Administration").get_attribute("href") == "#/nyc/industries/92"
            assert page.get_by_role("link", name="90-day action plan for Public Administration").get_attribute("href") == "#/entry/new-york?industry=92"
            print(f"PASS comparison at {width}px, tile and spoken selections, duplicate recovery, source, different ownership, withheld and missing cells, download and links", flush=True)
            context.close()
        assert not errors, errors
    finally:
        browser.close()
