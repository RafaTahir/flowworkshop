"""Check the public industry comparison on a local Flow server."""
import os
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/")
ORIGIN = urlsplit(BASE).netloc
SECTOR_PATH = "/nyc/industries/21"
SOURCE_INDUSTRY = "Mining, Quarrying, and Oil and Gas Extraction"
OTHER_INDUSTRY = "Public Administration"
COMPARE_PATH = "/#/nyc/compare"
DRAFT_PATH = COMPARE_PATH + "?left=21&choose=right"


def pair_path(measure="establishments"):
    return COMPARE_PATH + "?left=21&right=92&measure=" + measure


def choose_voice(group, phrase):
    group.get_by_role("button", name="Speak an industry", exact=True).press("Enter")
    manual = group.get_by_role("button", name="Use device dictation", exact=True)
    editor = group.get_by_role("textbox", name="Review your spoken answer", exact=True)
    expect(manual.or_(editor).first).to_be_visible()
    if manual.is_visible():
        manual.press("Enter")
    editor.fill(phrase)
    group.get_by_role("button", name="Use this answer", exact=True).press("Enter")


def expect_draft(page, check_focus=True):
    expect(page).to_have_url(BASE + DRAFT_PATH)
    heading = page.get_by_role("heading", level=1, name="Choose a second industry", exact=True)
    expect(heading).to_be_visible()
    if check_focus:
        expect(heading).to_be_focused()
    expect(page.get_by_text("Compare with " + SOURCE_INDUSTRY, exact=False)).to_be_visible()
    expect(page.get_by_role("link", name="‹ " + SOURCE_INDUSTRY + " evidence", exact=True)).to_have_attribute("href", SECTOR_PATH)
    choices = page.get_by_role("region", name="Choose the second industry", exact=True)
    expect(choices.get_by_role("link", name=re.compile(r"NAICS \d"))).to_have_count(19)
    expect(choices.get_by_role("link", name=re.compile(r"^Mining"))).to_have_count(0)
    expect(page.get_by_role("table")).to_have_count(0)
    expect(page.get_by_text("Download comparison", exact=True)).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    return choices


def expect_pair(page, measure="establishments", check_focus=True):
    expect(page).to_have_url(BASE + pair_path(measure))
    heading = page.get_by_role("heading", level=1, name="Compare NYC industries", exact=True)
    expect(heading).to_be_visible()
    if check_focus:
        expect(heading).to_be_focused()
    table = page.get_by_role("table")
    expect(table.locator("tbody tr")).to_have_count(5)
    expect(table.get_by_role("columnheader", name=re.compile(r"^Mining"))).to_be_visible()
    expect(table.get_by_role("columnheader", name=re.compile(r"^Public Administration"))).to_be_visible()
    expect(page.get_by_role("button", name="Download comparison", exact=True)).to_be_visible()
    return table


def read_comparison_download(page, table, measure, activate):
    with page.expect_download() as event:
        activate(page.get_by_role("button", name="Download comparison", exact=True))
    download = event.value
    assert download.suggested_filename == f"flow-nyc-21-vs-92-{measure}.txt"
    text = download.path().read_text("utf-8")
    assert f"{SOURCE_INDUSTRY} / {OTHER_INDUSTRY}" in text
    assert "NAICS 21" in text and "NAICS 92" in text
    assert BASE + pair_path(measure) in text
    lines = set(text.splitlines())
    for row in table.locator("tbody tr, tfoot tr").all():
        assert "\t".join(row.locator("th,td").all_inner_texts()) in lines
    return text


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("FLOW_CHROMIUM_PATH"))
    try:
        errors = []
        for width in [320, 1280]:
            context = browser.new_context(viewport={"width": width, "height": 840}, has_touch=width == 320,
                                          reduced_motion="reduce", service_workers="block", accept_downloads=True)
            context.route("**/*", lambda route: route.continue_() if (
                urlsplit(route.request.url).netloc == ORIGIN and route.request.method in {"GET", "HEAD"}
            ) else route.abort())
            # Exercise device-dictation review without microphone or network speech recognition.
            context.add_init_script("""(() => {
                Object.defineProperty(window, 'SpeechRecognition', { value: undefined });
                Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined });
                if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: undefined });
            })()""")
            page = context.new_page()
            page.set_default_timeout(30000)
            page.on("pageerror", lambda error: errors.append(str(error)))

            def activate(element):
                if width == 320:
                    element.tap()
                else:
                    element.press("Enter")

            page.goto(BASE + SECTOR_PATH, wait_until="domcontentloaded")
            expect(page.get_by_role("heading", name=SOURCE_INDUSTRY, exact=True)).to_be_visible()
            start = page.get_by_role("link", name="Compare two industries", exact=True)
            expect(start).to_have_attribute("href", DRAFT_PATH)
            activate(start)
            expect_draft(page)

            page.reload(wait_until="domcontentloaded")
            choices = expect_draft(page, check_focus=False)
            other = choices.get_by_role("link", name=re.compile(r"^Public Administration"))
            expect(other).to_have_attribute("href", pair_path().removeprefix("/"))
            if width == 320:
                activate(other)
            else:
                choose_voice(choices, "NAICS 21")
                expect(page.get_by_role("status").filter(has_text="already in the comparison")).to_be_visible()
                expect_draft(page, check_focus=False)
                choose_voice(choices, "NAICS ninety two")
            expect_pair(page)

            page.go_back()
            expect_draft(page)
            page.go_back()
            expect(page).to_have_url(BASE + SECTOR_PATH)
            expect(page.get_by_role("heading", name=SOURCE_INDUSTRY, exact=True)).to_be_visible()
            page.go_forward()
            expect_draft(page)
            page.go_forward()
            table = expect_pair(page)
            expect(page.get_by_text("These columns cover different employer groups.", exact=False)).to_be_visible()
            activate(page.get_by_role("button", name="Jobs", exact=True))
            expect(table).to_contain_text("Withheld")
            expect(table).to_contain_text("Unavailable")
            expect(page.get_by_role("button", name="Jobs", exact=True)).to_have_attribute("aria-pressed", "true")
            activate(page.get_by_role("button", name="Annual wages", exact=True))
            expect(page.locator(".flow-compare-period")).to_contain_text("2025 annual wage totals")
            expect(table).to_contain_text("No row")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.reload(wait_until="domcontentloaded")
            table = expect_pair(page, "annualWages", check_focus=False)
            expect(page.get_by_role("button", name="Annual wages", exact=True)).to_have_attribute("aria-pressed", "true")
            activate(page.get_by_text("Coverage, withheld values and sources", exact=True))
            expect(page.get_by_text("Source checked 2026-12-03.", exact=True)).to_be_visible()
            text = read_comparison_download(page, table, "annualWages", activate)
            assert "2025 annual wage totals" in text and "Withheld" in text and "No row" in text
            assert "https://data.bls.gov/cew/data/api/2025/a/area/36005.csv" in text and "industry=92" in text
            assert page.get_by_role("link", name="Sector evidence for Public Administration").get_attribute("href") == "/nyc/industries/92"
            assert page.get_by_role("link", name="90-day action plan for Public Administration").get_attribute("href") == "#/entry/new-york?industry=92"

            if width != 320:
                # The generic route still opens the default pair and supports editing either side.
                page.goto(BASE + COMPARE_PATH, wait_until="domcontentloaded")
                expect(page.get_by_role("table").locator("tbody tr")).to_have_count(5)
                first = page.get_by_role("button", name=re.compile(r"^First industry"))
                expect(first).to_contain_text("Finance and Insurance")
                first.press("Enter")
                choices = page.get_by_role("region", name="Choose the first industry", exact=True)
                expect(choices.get_by_role("link", name=re.compile(r"^Retail Trade"))).to_have_count(0)
                choices.get_by_role("button", name="Close choices").press("Escape")
                expect(first).to_be_focused()
                first.press("Enter")
                choices.get_by_role("link", name=re.compile(r"^Mining")).press("Enter")
                expect(page).to_have_url(BASE + COMPARE_PATH + "?left=21&right=44-45&measure=establishments")
                expect(page.get_by_role("columnheader", name=re.compile(r"^Mining"))).to_be_visible()
                expect(page.get_by_role("columnheader", name=re.compile(r"^Retail Trade"))).to_be_visible()
                second = page.get_by_role("button", name=re.compile(r"^Second industry"))
                second.press("Enter")
                choose_voice(page.get_by_role("region", name="Choose the second industry", exact=True), "NAICS ninety two")
                table = expect_pair(page, check_focus=False)
                assert "Establishments · Covered worksites" in read_comparison_download(page, table, "establishments", activate)
            print(f"PASS comparison at {width}px: source-first choice, history and refresh, matching five-borough download", flush=True)
            context.close()
        assert not errors, errors
    finally:
        browser.close()
