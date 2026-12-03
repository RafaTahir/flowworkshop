"""Verify shared investing filters, browser history and both download fallbacks."""
import os
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/")


def selected_in_url(page):
    url = urlsplit(page.url)
    query = urlsplit(url.fragment).query if url.fragment.startswith("/nyc/investing") else url.query
    return parse_qs(query).get("filter", ["all"])[0]


def download(page, name):
    with page.expect_download() as event:
        page.get_by_role("button", name="Download " + name, exact=True).click()
    return event.value.path().read_text("utf-8")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("FLOW_CHROMIUM_PATH"))
    try:
        context = browser.new_context(viewport={"width": 320, "height": 850}, reduced_motion="reduce")
        context.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(BASE).netloc else route.abort())
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(30000)
        page.goto(BASE + "/#/nyc/investing?filter=selfDirected", wait_until="domcontentloaded")
        bank = page.get_by_role("button", name="Self-directed", exact=True)
        managed = page.get_by_role("button", name="Managed", exact=True)
        results = page.get_by_role("list", name="Product comparison", exact=True)
        expect(bank).to_have_attribute("aria-pressed", "true")
        assert urlsplit(page.url).path.rstrip("/") == "/nyc/investing" and not urlsplit(page.url).fragment
        assert page.get_by_role("link", name="Open the borough map", exact=True).get_attribute("href") == "/nyc/muslim-markets"
        assert page.get_by_role("link", name="Open the finance industry plan", exact=True).get_attribute("href") == "/#/entry/new-york?industry=52"
        expect(results.get_by_role("heading", name="Robinhood self-directed cash account", exact=True)).to_be_visible()
        for name, value in [("Screening", "screening"), ("Fund", "fund"), ("Mainstream membership", "mainstream"), ("All products", "all")]:
            button = page.get_by_role("button", name=name, exact=True)
            button.press("Enter")
            expect(button).to_have_attribute("aria-pressed", "true")
            expect(button).to_be_focused()
            assert selected_in_url(page) == value
            assert not urlsplit(page.url).fragment and urlsplit(page.url).path.rstrip("/") == "/nyc/investing"
            assert results.get_by_role("heading").count() > 0
        bank.press("Space")
        expect(bank).to_have_attribute("aria-pressed", "true")
        managed.press("Space")
        expect(managed).to_have_attribute("aria-pressed", "true")
        page.go_back()
        expect(bank).to_have_attribute("aria-pressed", "true")
        page.go_forward()
        expect(managed).to_have_attribute("aria-pressed", "true")
        page.reload(wait_until="domcontentloaded")
        expect(managed).to_have_attribute("aria-pressed", "true")
        before = page.evaluate("history.length")
        managed.click()
        assert page.evaluate("history.length") == before

        bank.click()
        expect(bank).to_have_attribute("aria-pressed", "true")
        comparison = download(page, "comparison")
        research = download(page, "research")
        expect(page.get_by_text("Research sent to downloads.", exact=True)).to_be_visible()
        assert "Robinhood self-directed cash account" in comparison and "Robinhood Gold ·" not in comparison
        assert "Robinhood Gold ·" in research and "What the evidence says about NYC demand" in research
        page.evaluate("""() => {
          window.workingObjectURL = URL.createObjectURL.bind(URL);
          URL.createObjectURL = () => { throw new Error('Downloads blocked for this test'); };
        }""")
        page.get_by_role("button", name="Download comparison", exact=True).click()
        comparison_text = page.get_by_role("textbox", name="Self-directed comparison text", exact=True)
        expect(comparison_text).to_be_focused()
        assert comparison_text.input_value() == comparison
        assert comparison_text.evaluate("el => el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        managed.press("Enter")
        expect(managed).to_have_attribute("aria-pressed", "true")
        expect(comparison_text).to_have_count(0)
        page.get_by_role("button", name="Download research", exact=True).click()
        research_text = page.get_by_role("textbox", name="Investing research text", exact=True)
        expect(research_text).to_be_focused()
        assert research_text.input_value() == research
        page.evaluate("() => { URL.createObjectURL = window.workingObjectURL; }")
        assert download(page, "research") == research
        expect(research_text).to_have_count(0)
        expect(page.get_by_text("Research sent to downloads.", exact=True)).to_be_visible()
        page.goto(BASE + "/#/nyc/investing?filter=missing", wait_until="domcontentloaded")
        expect(page.get_by_role("button", name="All products", exact=True)).to_have_attribute("aria-pressed", "true")
        expect(results.get_by_role("heading", name="Robinhood Gold", exact=True)).to_be_visible()
        assert not errors, errors
        print("PASS six category URLs, reload and browser history, keyboard focus, invalid category, matching selectable exports and download recovery")
    finally:
        browser.close()
