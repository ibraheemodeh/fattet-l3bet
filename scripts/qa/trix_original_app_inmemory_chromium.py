"""Run the ORIGINAL bundled Fattet L3bet UI inside sandboxed Chromium.

    npm run build:web
    python scripts/qa/trix_original_app_inmemory_chromium.py

This deliberately uses page.set_content on about:blank and an in-memory
localStorage adapter, because some secure runners forbid ALL navigations.
It proves original app Chromium DOM/render/event flow only; it CANNOT prove
native browser persistence, file://, localhost, real reload or Edge.
"""
import json
import os
import pathlib
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / 'dist' / 'Fattet-L3bet.html'
KEY = 'fattet-l3bet-v1'
VIEWPORTS = [(320, 740), (375, 812), (768, 900), (1366, 900), (1920, 1080)]


def state(page):
    return page.evaluate("""key => {
        const data = JSON.parse(localStorage.getItem(key) || 'null');
        return data && data.active && data.active.state;
    }""", KEY)


def create_page(browser, html, saved, errors):
    page = browser.new_page(viewport={'width': 1366, 'height': 900})
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.clock.install()
    # This is a deliberately labelled test double, NOT native localStorage.
    page.evaluate("""({key, value}) => {
        const items = new Map(value == null ? [] : [[key, value]]);
        Object.defineProperty(window, 'localStorage', {configurable: true, value: {
            get length() {return items.size},
            key(index) {return [...items.keys()][index] ?? null},
            getItem(k) {return items.has(String(k)) ? items.get(String(k)) : null},
            setItem(k, v) {items.set(String(k), String(v))},
            removeItem(k) {items.delete(String(k))},
            clear() {items.clear()}
        }});
    }""", {'key': KEY, 'value': saved})
    page.set_content(html, wait_until='load', timeout=15000)
    page.locator('#app .sidebar').wait_for(timeout=10000)
    if errors:
        raise AssertionError(f'Application JavaScript errors: {errors}')
    return page


def run():
    if not HTML.is_file():
        raise RuntimeError('Run npm run build:web first: missing ' + str(HTML))
    html = HTML.read_text(encoding='utf-8')
    report = {'mode': 'original-app-Chromium-about-blank',
              'native_localStorage': False, 'real_reload': False,
              'viewports': [], 'human_actions': 0, 'steps': 0,
              'fresh_document_restores': 0, 'javascript_errors': []}
    with sync_playwright() as play:
        chrome = os.environ.get('PLAYWRIGHT_CHROMIUM')
        launch = {'headless': True}
        if chrome:
            launch['executable_path'] = chrome
        browser = play.chromium.launch(**launch)
        try:
            page = create_page(browser, html, None, report['javascript_errors'])
            page.locator('[data-page="library"]').first.click()
            page.locator('[data-launch="trix-complex"]').first.click()
            assert state(page)['variant'] == 'trix-complex', 'Wrong game launched'
            for width, height in VIEWPORTS:
                page.set_viewport_size({'width': width, 'height': height})
                metrics = page.evaluate("""() => ({
                    overflow: document.documentElement.scrollWidth - innerWidth,
                    toolbar: !!document.querySelector('.game-toolbar')
                })""")
                assert metrics['toolbar'], f'Game toolbar missing at {width}px'
                assert metrics['overflow'] <= 2, f'Horizontal overflow at {width}px: {metrics}'
                report['viewports'].append({'width': width, 'height': height, 'status': 'PASS'})
            page.set_viewport_size({'width': 1366, 'height': 900})
            restored = set()
            for step in range(1, 8001):
                report['steps'] = step
                s = state(page)
                assert s, 'Original application lost active state'
                if s['phase'] == 'over':
                    break
                phase = s['phase']
                if s.get('closedDoubling') and phase == 'double' and s['doubledTurns'] < 4:
                    assert s['doubles'] == {}, 'Closed doubling leaked before round start'
                if phase in ('contract', 'play', 'sequence') and phase not in restored:
                    saved = page.evaluate('key => localStorage.getItem(key)', KEY)
                    before = json.dumps(s, sort_keys=True, ensure_ascii=False)
                    page.close()
                    page = create_page(browser, html, saved, report['javascript_errors'])
                    after = json.dumps(state(page), sort_keys=True, ensure_ascii=False)
                    assert after == before, f'Reopening changed {phase} state'
                    resume_saved_game(page)
                    restored.add(phase)
                    report['fresh_document_restores'] += 1
                    s = state(page)
                shown = page.locator('.hand [data-card]').evaluate_all(
                    'nodes => nodes.map(node => node.dataset.card)')
                assert set(shown).issubset({card['id'] for card in s['hands'][0]}), \
                    'Opponent hand card leaked into human hand'
                phase = s['phase']
                if phase == 'roundEnd':
                    page.locator('[data-action="next-round"]').first.click()
                    report['human_actions'] += 1
                elif s['turn'] == 0 and phase == 'contract':
                    page.locator(f'[data-contract="{s["remaining"][0]}"]').first.click()
                    report['human_actions'] += 1
                elif s['turn'] == 0 and phase == 'double':
                    page.locator('[data-action="double"]').first.click()
                    report['human_actions'] += 1
                elif s['turn'] == 0 and phase in ('play', 'sequence'):
                    legal = page.locator('.hand [data-card]:not([disabled])')
                    if legal.count():
                        legal.first.click()
                    else:
                        assert phase == 'sequence', 'No legal trick card for human'
                        page.locator('[data-action="pass"]').first.click()
                    report['human_actions'] += 1
                else:
                    page.clock.fast_forward(1600)
                assert not report['javascript_errors'], report['javascript_errors']
            final = state(page)
            assert final['phase'] == 'over', 'Full original Chromium match stalled'
            assert len(final['history']) == 8, 'Expected four kingdoms × two contracts'
            assert sum(final['scores']) == 0, 'Game total does not conserve points'
            assert {'contract', 'play', 'sequence'} <= restored, 'Missing restore phases'
            report['match'] = 'PASS'
            report['status'] = 'PASS_WITH_STORAGE_SHIM_ONLY'
            page.close()
        except Exception as exc:
            report['status'] = 'FAIL'
            report['failure'] = str(exc)
            raise
        finally:
            browser.close()
            print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    run()
