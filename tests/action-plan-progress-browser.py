"""Run with FLOW_TEST_URL pointing to the local Vite or preview server."""
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/")
FINANCE = "/#/entry/new-york?industry=52"


def enter(page, path):
    page.goto(BASE + path, wait_until="domcontentloaded")


def task(page, name):
    return page.get_by_role("checkbox", name=name, exact=True)


def local_only(context):
    context.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(BASE).netloc else route.abort())


def download(page):
    with page.expect_download() as event:
        page.get_by_role("button", name="Download plan", exact=True).click()
    return event.value.path().read_text("utf-8")


with sync_playwright() as playwright:
    executable = os.environ.get("FLOW_CHROMIUM_PATH")
    browser = playwright.chromium.launch(headless=True, executable_path=executable)
    try:
        errors = []
        for width in [360, 1440]:
            context = browser.new_context(viewport={"width": width, "height": 860}, reduced_motion="reduce")
            local_only(context)
            context.on("page", lambda page: page.on("pageerror", lambda error: errors.append(str(error))))
            first, other, saved = context.new_page(), context.new_page(), context.new_page()
            for page in [first, other, saved]:
                page.set_default_timeout(30000)
            enter(first, FINANCE)
            enter(other, FINANCE)
            enter(saved, "/#/saved")
            expect(first.get_by_role("checkbox")).to_have_count(6)
            expect(first.locator("input:visible, textarea:visible, select:visible")).to_have_count(0)
            first.get_by_role("button", name="View next task · By day 30 Talk to potential customers").press("Enter")
            customer = task(first, "Talk to potential customers")
            expect(customer).to_be_focused()
            customer.press("Space")
            expect(task(other, "Talk to potential customers")).to_be_checked()
            entry = saved.get_by_role("link", name="New York City Finance and Insurance", exact=False)
            expect(entry).to_contain_text("1 of 6 tasks complete")
            task(other, "Test one offer").click()
            expect(task(first, "Test one offer")).to_be_checked()
            expect(entry).to_contain_text("2 of 6 tasks complete")
            first.get_by_role("button", name="Save plan", exact=True).click()
            expect(other.get_by_role("button", name="Saved", exact=True)).to_have_attribute("aria-pressed", "true")
            first.get_by_role("button", name="Saved", exact=True).click()
            expect(entry).to_be_visible()
            expect(entry).to_contain_text("Next · Compare three alternatives")
            assert first.evaluate("document.documentElement.scrollWidth <= innerWidth")
            first.reload(wait_until="domcontentloaded")
            expect(task(first, "Test one offer")).to_be_checked()
            content = download(first)
            assert "2 of 6 tasks complete" in content and "[x] Test one offer" in content
            assert "[ ] Compare three alternatives" in content and "NAICS 52" in content and "https://" in content
            enter(other, "/#/entry/new-york")
            expect(task(other, "Talk to potential customers")).not_to_be_checked()
            for checkbox in first.get_by_role("checkbox").all():
                if not checkbox.is_checked():
                    checkbox.click()
            expect(first.get_by_text("Plan complete. Download your checklist and market evidence.", exact=True)).to_be_visible()
            expect(entry).to_contain_text("All tasks complete")
            assert "All checklist tasks complete." in download(first)
            for checkbox in first.get_by_role("checkbox").all():
                checkbox.click()
            expect(entry).to_have_count(0)
            context.close()
            print(f"PASS cross-tab, saved work, keyboard, scoped progress, completed plan, downloads at {width}px", flush=True)

        context = browser.new_context()
        local_only(context)
        context.add_init_script("""
          const original = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (key.startsWith('flow-public-action-step-v1:') && !window.allowWrites) throw new DOMException('Storage full', 'QuotaExceededError');
            return original.call(this, key, value);
          };
        """)
        page = context.new_page()
        enter(page, FINANCE)
        task(page, "Talk to potential customers").click()
        expect(page.get_by_text("Some changes are kept only in this tab.", exact=False)).to_be_visible()
        assert "1 of 6 tasks complete" in download(page)
        page.get_by_role("navigation", name="Main navigation").get_by_role("link", name="Saved work").click()
        expect(page.get_by_role("link", name="New York City Finance and Insurance", exact=False)).to_contain_text("1 of 6 tasks complete")
        page.evaluate("window.allowWrites = true")
        page.get_by_role("button", name="Retry saving").click()
        expect(page.get_by_role("button", name="Retry saving")).to_have_count(0)
        page.reload(wait_until="domcontentloaded")
        page.get_by_role("link", name="New York City Finance and Insurance", exact=False).click()
        expect(task(page, "Talk to potential customers")).to_be_checked()
        context.close()
        assert not errors, errors
        print("PASS storage failure, download before retry, in-tab navigation, and recovery across reload", flush=True)
    finally:
        browser.close()
