"""Exercise reviewed speech, suggestion tiles and recovery against the local app."""
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/")


def answer(page, phrase):
    page.locator(".flow-voice > button").first.click()
    manual = page.get_by_role("button", name="Use device dictation", exact=True)
    review = page.get_by_role("textbox", name="Review your spoken answer", exact=True)
    expect(manual.or_(review).first).to_be_visible()
    if manual.is_visible():
        manual.click()
    review.fill(phrase)
    page.get_by_role("button", name="Use this answer", exact=True).click()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("FLOW_CHROMIUM_PATH"))
    try:
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(BASE).netloc else route.abort())
        page.set_default_timeout(30000)
        page.goto(BASE + "/#/markets", wait_until="domcontentloaded")
        page.get_by_role("button", name="Europe", exact=True).click()
        answer(page, "New Orleans")
        feedback = page.get_by_role("status").filter(has_text="No listed city matched")
        expect(feedback).to_be_visible()
        expect(feedback).to_be_focused()
        expect(page.get_by_role("link", name="New York City United States", exact=True)).to_be_visible()
        expect(page.get_by_role("button", name="All regions", exact=True)).to_have_attribute("aria-pressed", "true")
        assert page.url.endswith("#/markets")
        answer(page, "London or Paris")
        expect(page.locator(".fe-choice-grid a")).to_have_count(2)
        expect(page.get_by_role("status").filter(has_text="tap the choice you meant")).to_be_focused()
        page.get_by_role("button", name="Show all choices", exact=True).click()
        expect(page.locator(".fe-choice-grid a")).to_have_count(24)
        answer(page, "NYC please")
        expect(page.get_by_role("heading", name="Which industry?", exact=True)).to_be_visible()
        answer(page, "NAICS 5221")
        expect(page.get_by_role("status").filter(has_text="tap the suggested choice")).to_be_visible()
        assert page.url.endswith("#/markets/new-york")
        page.get_by_role("link", name="Finance and Insurance", exact=True).press("Enter")
        expect(page.get_by_role("heading", name="New York City", exact=True)).to_be_visible()
        assert page.url.endswith("#/entry/new-york?industry=52")
        page.get_by_role("link", name="Change industry", exact=True).click()
        answer(page, "NAICS code fifty two")
        expect(page.get_by_role("heading", name="New York City", exact=True)).to_be_visible()
        assert page.url.endswith("#/entry/new-york?industry=52")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto(BASE + "/#/nyc/muslim-markets", wait_until="domcontentloaded")
        profile = page.get_by_role("region", name="Selected borough details")
        answer(page, "Queensland")
        expect(profile.get_by_role("heading", name="Manhattan", exact=True)).to_be_visible()
        expect(page.get_by_role("status").filter(has_text="say its name again")).to_be_visible()
        answer(page, "Brooklyn or Queens")
        expect(profile.get_by_role("heading", name="Manhattan", exact=True)).to_be_visible()
        expect(page.get_by_role("status").filter(has_text="Brooklyn or Queens")).to_be_visible()
        answer(page, "Show me the borough of Queens")
        page.get_by_role("button", name="Read Queens details").press("Enter")
        expect(profile.get_by_role("heading", name="Queens", exact=True)).to_be_focused()
        print("PASS city and borough disambiguation, mobile map focus, recovery and spoken NAICS")
    finally:
        browser.close()
