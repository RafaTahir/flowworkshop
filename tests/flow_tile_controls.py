"""Exercise user-facing tile choices and the reviewed transcript editor."""
from playwright.sync_api import expect


def choose_tile(group, value):
    summary = group.locator('.answer-summary')
    if summary.count() and summary.get_attribute('aria-expanded') == 'false':
        summary.click()
    group.locator(f'button[data-option-value="{value}"]').click()


def answer_note(group, text):
    group.locator('.answer-summary').click()
    preset = group.get_by_role('button', name=text, exact=True)
    if preset.count():
        preset.click()
        return
    group.locator('.flow-voice > button').first.click()
    manual = group.get_by_role('button', name='Use device dictation', exact=True)
    editor = group.get_by_role('textbox', name='Review your spoken answer')
    expect(manual.or_(editor).first).to_be_visible()
    if manual.is_visible():
        manual.click()
    editor.fill(text)
    group.get_by_role('button', name='Use this answer').click()


def enter_digits(group, amount):
    group.locator('.answer-summary').click()
    for digit in amount:
        group.get_by_role('button', name=digit, exact=True).click()
    group.get_by_role('button', name='Use amount').click()

