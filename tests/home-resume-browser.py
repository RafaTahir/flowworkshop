"""Verify returning-home transitions against a local server or Vercel build."""
import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("FLOW_TEST_URL", "http://127.0.0.1:5173").rstrip("/")
FINANCE = "/#/entry/new-york?industry=52"


def visit(page, path):
    page.goto(BASE + path, wait_until="domcontentloaded")


def local_only(context):
    context.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(BASE).netloc else route.abort())


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=os.environ.get("FLOW_CHROMIUM_PATH"))
    try:
        errors = []
        context = browser.new_context(viewport={"width": 320, "height": 800}, reduced_motion="reduce")
        local_only(context)
        context.on("page", lambda page: page.on("pageerror", lambda error: errors.append(str(error))))
        home, work = context.new_page(), context.new_page()
        visit(home, "/#/nyc")
        expect(home.get_by_role("heading", level=1)).to_be_visible()
        resume = home.locator(".fe-home-resume")
        expect(resume).to_have_count(0)
        first_requests = home.evaluate("performance.getEntriesByType('resource').map(row => row.name)")
        assert not any(('/features/nyc/' in url and '/boroughAtlasRoute.ts' not in url) or '/features/client/' in url for url in first_requests)

        visit(work, FINANCE)
        work.get_by_role("button", name="Save plan", exact=True).click()
        expect(resume).to_have_count(0)
        work.get_by_role("checkbox", name="Talk to potential customers", exact=True).click()
        expect(resume).to_contain_text("Continue your plan")
        expect(resume).to_contain_text("New York City · 1 of 6 tasks complete")
        expect(resume).to_have_attribute("href", "#/entry/new-york?industry=52")
        assert home.evaluate("document.documentElement.scrollWidth <= innerWidth")
        home.reload(wait_until="domcontentloaded")
        expect(resume).to_contain_text("1 of 6 tasks complete")
        resume.press("Enter")
        expect(home.get_by_role("checkbox", name="Talk to potential customers", exact=True)).to_be_checked()

        visit(home, "/#/nyc")
        visit(work, "/#/entry/london")
        work.get_by_role("checkbox", name="Test one offer", exact=True).click()
        expect(resume).to_have_attribute("href", "#/saved")
        expect(resume).to_contain_text("2 plans in progress")
        resume.click()
        expect(home.get_by_role("heading", name="Saved work", exact=True)).to_be_visible()
        expect(home.locator(".fe-saved-plan")).to_have_count(2)
        visit(home, "/#/")
        visit(work, FINANCE)
        expect(work.get_by_role("checkbox")).to_have_count(6)
        for box in work.get_by_role("checkbox").all():
            if not box.is_checked():
                box.click()
        expect(resume).to_contain_text("London · 1 of 6 tasks complete")
        visit(work, "/#/entry/london")
        work.get_by_role("checkbox", name="Test one offer", exact=True).click()
        expect(resume).to_have_count(0)

        queens = FINANCE + "&borough=queens"
        queens_path = "/nyc/investing/launch-plans/queens"
        visit(work, queens)
        work.get_by_role("checkbox").first.check()
        work.get_by_role("button", name="Save plan", exact=True).click()
        expect(resume).to_contain_text("Queens halal investing launch plan · 1 of 6 tasks complete")
        expect(resume).to_have_attribute("href", queens_path)
        resume.press("Enter")
        expect(home).to_have_url(BASE + queens_path)
        expect(home.get_by_role("checkbox").first).to_be_checked()
        expect(home.get_by_role("checkbox").nth(1)).not_to_be_checked()
        visit(home, "/#/saved")
        scoped = home.locator('.fe-saved-plan[href="' + queens_path + '"]')
        expect(scoped).to_contain_text("Queens halal investing launch plan")
        expect(scoped).to_contain_text("1 of 6 tasks complete")
        expect(home.locator('.fe-saved-plan[href="' + FINANCE[1:] + '"]')).to_contain_text("6 of 6 tasks complete")
        scoped.press("Enter")
        expect(home).to_have_url(BASE + queens_path)
        home.reload(wait_until="domcontentloaded")
        expect(home.get_by_role("checkbox").first).to_be_checked()
        expect(home.get_by_role("button", name="Saved", exact=True)).to_be_visible()
        visit(home, FINANCE + "&borough=brooklyn")
        expect(home.get_by_role("checkbox").first).not_to_be_checked()
        expect(home.get_by_role("button", name="Save plan", exact=True)).to_be_visible()
        context.close()

        blocked = browser.new_context(viewport={"width": 320, "height": 800})
        local_only(blocked)
        blocked.add_init_script("Object.defineProperty(window, 'localStorage', {get() {throw new DOMException('Storage blocked', 'SecurityError');}})")
        page = blocked.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        visit(page, "/#/nyc")
        expect(page.get_by_role("heading", level=1)).to_be_visible()
        expect(page.locator(".fe-home-resume")).to_have_count(0)
        page.get_by_role("link", name="Open the New York market-entry plan", exact=True).click()
        page.get_by_role("checkbox", name="Talk to potential customers", exact=True).click()
        page.get_by_role("link", name="‹ Home", exact=True).click()
        expect(page.locator(".fe-home-resume")).to_contain_text("1 of 6 tasks complete · In this tab")
        blocked.close()
        assert not errors, errors
        print("PASS first visit, bookmark only, single and multiple plans, completion, cross-tab updates, mobile, bundle isolation and storage denial")
    finally:
        browser.close()
