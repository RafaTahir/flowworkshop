"""Check search focus, filtered results and mobile planning in a production preview."""
import os
from playwright.sync_api import expect, sync_playwright
from flow_tile_controls import answer_note

url = os.environ.get('FLOW_TEST_URL', 'http://127.0.0.1:4173')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get('FLOW_CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    for width in (360, 390, 760, 1165, 1440):
        page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
        page.goto(url + '/#/research', wait_until='domcontentloaded')
        expect(page.get_by_role('link', name='Plan my entry').first).to_be_visible()
        page.locator('.flow-header').get_by_role('button', name='Search', exact=True).click()
        answer_note(page.get_by_role('group', name='Find a market or city', exact=True), 'Malaysia')
        page.get_by_role('button', name='Search markets', exact=True).click()
        assert page.evaluate('document.activeElement.id') == 'explore-markets', width
        assert page.locator('.market-country-card:visible').count() == 1, width
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'), width
        page.close()
    browser.close()
print('PASS: search focus, filtering, mobile planning and no overflow at five widths')
