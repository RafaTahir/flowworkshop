"""Check quota-related reset and keyboard recovery against a running Flow app."""
import json
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


pilot = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/") + "/nyc/investing/pilot"
tally_key = "flow-nyc-screening-tally-v1"
expect.set_options(timeout=45000)


def run(page):
    button = lambda name: page.get_by_role("button", name=name, exact=True)
    heading = lambda name: page.get_by_role("heading", name=name, exact=True)
    page.add_init_script("""const key = 'flow-nyc-screening-tally-v1';
        for (const name of ['setItem', 'removeItem']) {
            const original = Storage.prototype[name];
            Storage.prototype[name] = function(k, ...args) {
                if (k === key && this === sessionStorage && window.refuseTally?.includes(name))
                    throw new DOMException('Test storage refusal', 'QuotaExceededError');
                return original.call(this, k, ...args);
            };
        }""")
    page.goto(pilot, wait_until="domcontentloaded")
    expect(heading("0 of 10 answers")).to_be_visible()
    initial = {"counts": {"free": 8, "monthly": 1, "neither": 0}, "last": "monthly"}
    page.evaluate("([k,v]) => sessionStorage.setItem(k,v)", [tally_key, json.dumps(initial)])
    page.reload(wait_until="domcontentloaded")
    expect(heading("9 of 10 answers")).to_be_visible()
    button("Start an interview").press("Enter")
    button("Neither option").press("Enter")
    page.reload(wait_until="domcontentloaded")
    expect(button("Count this answer")).to_be_disabled()
    expect(page.locator(".fs-summary")).to_have_count(0)
    button("Neither option").press("Enter")
    button("Count this answer").press("Enter")
    expect(heading("Answer counted")).to_be_focused()
    page.reload(wait_until="domcontentloaded")
    expect(heading("Return the device")).to_be_visible()
    expect(page.locator(".fs-summary")).to_have_count(0)
    expect(button("Next interview")).to_have_count(0)
    button("Return to tally").press("Enter")
    expect(heading("10 of 10 answers")).to_be_visible()
    expect(button("Start an interview")).to_have_count(0)

    page.evaluate("window.refuseTally = ['setItem']")
    button("Start a new tally").press("Enter")
    expect(button("Keep tally")).to_be_focused()
    button("Keep tally").press("Enter")
    expect(button("Start a new tally")).to_be_focused()
    button("Start a new tally").press("Enter")
    button("Clear this tally").press("Enter")
    expect(heading("Test a $5 screening subscription")).to_be_focused()
    assert page.evaluate("key => sessionStorage.getItem(key)", tally_key) is None
    page.reload(wait_until="domcontentloaded")
    expect(heading("0 of 10 answers")).to_be_visible()

    page.evaluate("([k,v]) => sessionStorage.setItem(k,v)", [tally_key, json.dumps(initial)])
    page.reload(wait_until="domcontentloaded")
    page.evaluate("window.refuseTally = ['setItem', 'removeItem']")
    button("Start a new tally").press("Enter")
    button("Clear this tally").press("Enter")
    expect(heading("0 of 10 answers")).to_be_visible()
    expect(page.get_by_text("Reloading may restore earlier counts.", exact=False)).to_be_visible()
    expect(button("Retry saving")).to_be_enabled()
    assert json.loads(page.evaluate("key => sessionStorage.getItem(key)", tally_key)) == initial
    page.evaluate("window.refuseTally = []")
    button("Retry saving").press("Enter")
    expect(button("Retry saving")).to_have_count(0)
    page.reload(wait_until="domcontentloaded")
    expect(heading("0 of 10 answers")).to_be_visible()


with sync_playwright() as driver:
    browser = driver.chromium.launch(headless=True, executable_path=os.environ.get("FLOW_CHROMIUM_PATH"))
    try:
        page = browser.new_page(viewport={"width": 360, "height": 760}, service_workers="block")
        page.set_default_navigation_timeout(60000)
        page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(pilot).netloc else route.abort())
        run(page)
        print("Tenth answer, private participant reload, quota-only reset, blocked reset, empty retry and keyboard focus passed.")
    finally:
        browser.close()
