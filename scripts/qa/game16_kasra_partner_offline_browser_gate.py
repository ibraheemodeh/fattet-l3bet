"""Actual Chromium / Edge partner Kasra Game16 UI acceptance, built from current checkout.

Source: dist/Fattet-L3bet.html created using npm run build:web.

Run from repository root:
  python -m playwright install chromium
  python scripts/qa/trix_latest_html_browser_gate.py

For installed Firefox, WebKit or Edge use QA_BROWSER=firefox/webkit/edge.
This requires navigation to 127.0.0.1 to be allowed. Unlike V8/mock-DOM
checks, this exercises REAL browser events, DOM, and native localStorage.
Do not mark PASS if the browser is not installed or localhost is blocked.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / 'dist' / 'Fattet-L3bet.html'
SOURCE_SHA = os.environ.get('GITHUB_SHA', 'LOCAL_SOURCE_UNPINNED')
KEY = 'fattet-l3bet-v1'
VIEWPORTS = [
    (320, 740), (360, 800), (375, 812), (390, 844), (414, 896),
    (560, 850), (650, 850), (651, 850), (700, 850), (768, 900),
    (850, 900), (1366, 768), (1920, 1080)
]
MATCH_COUNT = 4
SCREENSHOT_WIDTHS = (320, 390, 768, 1366, 1920)
SCREENSHOTS = ROOT / 'qa-evidence' / 'kasra-partner-16'



class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        return


def state(page):
    return page.evaluate("""key => {
        const data = JSON.parse(localStorage.getItem(key) || 'null');
        return data && data.active && data.active.state;
    }""", KEY)


def record(page):
    return page.evaluate("""key => {
        const data = JSON.parse(localStorage.getItem(key) || 'null');
        return data && data.records || [];
    }""", KEY)


def launch(playwright):
    choice = os.environ.get('QA_BROWSER', 'chromium').lower().strip()
    if choice not in ('chromium', 'firefox', 'webkit', 'edge'):
        raise ValueError('QA_BROWSER must be chromium, firefox, webkit or edge')
    kw = {'headless': True}
    if choice == 'edge':
        return choice, playwright.chromium.launch(channel='msedge', **kw)
    if choice == 'chromium' and os.environ.get('PLAYWRIGHT_CHROMIUM'):
        kw['executable_path'] = os.environ['PLAYWRIGHT_CHROMIUM']
    return choice, getattr(playwright, 'chromium' if choice == 'edge' else choice).launch(**kw)


def main():
    if not HTML.is_file():
        raise RuntimeError('Offline HTML file missing: ' + str(HTML))
    html = HTML.read_text(encoding='utf-8')
    if 'kasra' not in html:
        raise AssertionError('Generated HTML lacks Game 07 catalog route')
    if 'تعادل، انتهت المباراة' not in html or 'pendingDoubles' not in html:
        raise AssertionError('Offline HTML is missing required current fixes')

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True

    server = Server(
        ('127.0.0.1', 0),
        lambda *args, **kwargs: Handler(*args, directory=str(HTML.parent), **kwargs)
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/%s' % (server.server_address[1], HTML.name)
    report = {
        'source_commit': SOURCE_SHA,
        'official_rules': 'https://blog.jawaker.com/kasra-rules/',
        'file': str(HTML.relative_to(ROOT)),
        'browser': None,
        'native_storage': True,
        'viewport_results': [],
        'matches': [],
        'page_errors': []
    }
    try:
        with sync_playwright() as playwright:
            name, browser = launch(playwright)
            report['browser'] = name
            try:
                for match_number in range(1, MATCH_COUNT + 1):
                    # New browser context resets native storage and is independent
                    # of other matches; page.reload retains the same origin.
                    context = browser.new_context(
                        viewport={'width': 1366, 'height': 900},
                        locale='ar'
                    )
                    page = context.new_page()
                    errors = []
                    page.on('pageerror', lambda err: errors.append(str(err)))
                    page.clock.install()
                    try:
                        page.goto(url, wait_until='domcontentloaded', timeout=15000)
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="kasra-partner"]').first.click()
                        if match_number in (3, MATCH_COUNT):
                            # One deterministic exceptional fixture, created
                            # from production-dealt 52-card state: make human
                            # the first kingdom owner so we can choose Trix
                            # (sequence) BEFORE Complex via actual UI button.
                            page.evaluate("""key => {
                                const store=JSON.parse(localStorage.getItem(key));
                                const s=store.active.state;
                                const owner=s.hands.findIndex(h=>h.some(c=>c.id==='H7'));
                                if(owner!==0){
                                    const from=s.hands[owner].findIndex(c=>c.id==='H7');
                                    const spare=s.hands[0][0];
                                    s.hands[0][0]=s.hands[owner][from];
                                    s.hands[owner][from]=spare;
                                }
                                const kh=s.hands.findIndex(h=>h.some(c=>c.id==='H13'));
                                if(kh!==0){
                                    const from=s.hands[kh].findIndex(c=>c.id==='H13');
                                    const free=s.hands[0].findIndex(c=>c.id!=='H7');
                                    const spare=s.hands[0][free];
                                    s.hands[0][free]=s.hands[kh][from];
                                    s.hands[kh][from]=spare;
                                }
                                if(new Set(s.hands.flat().map(c=>c.id)).size!==52)throw Error('Bad Kasra fixture');
                                s.king=0;s.turn=0;
                                localStorage.setItem(key,JSON.stringify(store));
                            }""", KEY)
                            page.reload(wait_until='domcontentloaded')
                            page.locator('[data-action="resume"]').first.click()
                        start = state(page)
                        assert start is not None and start['variant'] == 'kasra-partner' and start['partner'] is True
                        assert start['complex'] is False
                        assert start['closedDoubling'] is False
                        assert start['remaining'] == ['complex','tarneeb','lasttwo','sequence']
                        assert len(start['hands']) == 4
                        assert sorted(len(hand) for hand in start['hands']) == [13] * 4
                        assert len(set(card['id'] for hand in start['hands'] for card in hand)) == 52

                        if match_number == 1:
                            for width, height in VIEWPORTS:
                                page.set_viewport_size({'width': width, 'height': height})
                                view = page.evaluate("""() => ({
                                    toolbar: !!document.querySelector('.game-toolbar'),
                                    width: document.documentElement.scrollWidth,
                                    inner: innerWidth,
                                    hands: document.querySelectorAll('.hand [data-card]').length
                                })""")
                                score_bidi = page.evaluate("""() => {
                                    const nodes=[...document.querySelectorAll('.scoreboard .score-team b')];
                                    return nodes.length === 2 && nodes.every(n =>
                                        getComputedStyle(n).direction === 'ltr');
                                }""")
                                assert score_bidi, f'Incorrect negative-score bidi direction at {width}px'
                                assert view['toolbar'], f'No toolbar at {width}px'
                                assert view['hands'] == 13, f'Incorrect human hand at {width}px'
                                assert view['width'] - view['inner'] <= 2, (
                                    f'Horizontal page overflow at {width}px: {view}'
                                )
                                if width <= 650:
                                    geometry = page.evaluate("""() => {
                                        const hand=document.querySelector('.hand');
                                        const cards=[...hand.querySelectorAll('[data-card]')];
                                        const x=cards.map(c=>c.getBoundingClientRect().left);
                                        return {
                                            spacing: Math.abs(x[1]-x[0]),
                                            scrollable: hand.scrollWidth-hand.clientWidth,
                                            overflowX: getComputedStyle(hand).overflowX,
                                            visibleHint: getComputedStyle(
                                                document.querySelector('.hand-label'),
                                                '::after'
                                            ).content.includes('مرّر')
                                        };
                                    }""")
                                    assert geometry['spacing'] >= 63, (
                                        f'Unreadable, overlapped mobile cards at {width}: {geometry}'
                                    )
                                    assert geometry['scrollable'] > 200, (
                                        f'Cannot swipe full hand at {width}: {geometry}'
                                    )
                                    assert geometry['overflowX'] == 'auto', geometry
                                    assert geometry['visibleHint'], (
                                        f'Swipe hint missing at {width}'
                                    )
                                report['viewport_results'].append({
                                    'width': width, 'height': height, 'status': 'PASS'
                                })
                            page.set_viewport_size({'width': 1366, 'height': 900})

                        reload_phases = set()
                        kheart_doubled = False
                        screenshots_taken = set()
                        clicks = 0
                        for step in range(1, 18001):
                            s = state(page)
                            assert s, 'Browser lost active game from native localStorage'
                            if s['phase'] == 'over':
                                break
                            phase = s['phase']
                            # Real screenshots of the active game state, not a
                            # mock screenshot or contract-only start screen.
                            if match_number == 1 and phase in ('play', 'sequence') and phase not in screenshots_taken:
                                SCREENSHOTS.mkdir(parents=True, exist_ok=True)
                                for width in SCREENSHOT_WIDTHS:
                                    page.set_viewport_size({'width': width, 'height': 900})
                                    page.screenshot(
                                        path=str(SCREENSHOTS / ('%s-%s-%d.png' % (name, phase, width))),
                                        full_page=True
                                    )
                                page.set_viewport_size({'width': 1366, 'height': 900})
                                screenshots_taken.add(phase)
                            if s.get('closedDoubling') and phase == 'double' and s['doubledTurns'] < 4:
                                assert s['doubles'] == {}, 'Closed doubling shown too early'
                            # Assert exact native restoration at a human turn:
                            # bot turns can legitimately advance through queued
                            # timers while the browser is loading the document.
                            if (phase in ('contract', 'trump', 'double', 'play', 'sequence')
                                    and phase not in reload_phases and s['turn'] == 0):
                                before = json.dumps(s, sort_keys=True, ensure_ascii=False)
                                page.reload(wait_until='domcontentloaded')
                                after = json.dumps(state(page), sort_keys=True, ensure_ascii=False)
                                assert before == after, (
                                    f'Native storage reload altered {phase} on human turn: '
                                    f'before={before[:250]} after={after[:250]}'
                                )
                                page.locator('[data-action="resume"]').first.click()
                                reload_phases.add(phase)
                                s = state(page)
                            shown = page.locator('.hand [data-card]').evaluate_all(
                                'nodes => nodes.map(node => node.dataset.card)'
                            )
                            allowed = {c['id'] for c in s['hands'][0]}
                            assert set(shown).issubset(allowed), 'Hidden opponent card in player hand'
                            if s['phase'] == 'roundEnd':
                                page.locator('[data-action="next-round"]').first.click()
                                clicks += 1
                            elif s['turn'] == 0 and s['phase'] == 'contract':
                                choice = ('sequence' if match_number == 3
                                          and s['kingdom'] == 1
                                          and len(s['remaining']) == 4
                                          else s['remaining'][0])
                                page.locator(f'[data-contract="{choice}"]').first.click()
                                clicks += 1
                            elif s['turn'] == 0 and s['phase'] == 'trump':
                                # In Kasra the human kingdom owner must choose the trump suit.
                                page.locator('[data-trump="S"]').first.click()
                                clicks += 1
                            elif s['turn'] == 0 and s['phase'] == 'double':
                                if (match_number == MATCH_COUNT and s['round'] == 1
                                        and s['contract'] == 'complex'):
                                    sel='input[name="double-card"][value="H13"]'
                                    assert page.locator(sel).count() == 1
                                    page.locator(sel).check()
                                    kheart_doubled = True
                                page.locator('[data-action="double"]').first.click()
                                clicks += 1
                            elif s['turn'] == 0 and s['phase'] in ('play', 'sequence'):
                                legal = page.locator('.hand [data-card]:not([disabled])')
                                if legal.count():
                                    legal.first.click()
                                else:
                                    assert s['phase'] == 'sequence', 'Trick move has no legal card'
                                    page.locator('[data-action="pass"]').first.click()
                                clicks += 1
                            else:
                                page.clock.fast_forward(1600)
                            assert not errors, 'Browser JavaScript error: ' + str(errors)
                        else:
                            raise AssertionError('Full sixteen-contract match exceeded step limit')

                        end = state(page)
                        assert end['phase'] == 'over'
                        assert len(end['history']) == 16
                        assert sum(end['scores']) == 0
                        assert end['partner'] is True
                        assert end['complex'] is False
                        assert end['closedDoubling'] is False
                        assert sorted([x['contract'] for x in end['history']]) == sorted(
                            ['complex','tarneeb','lasttwo','sequence'] * 4)
                        expected = {'complex': -500, 'tarneeb': 130, 'lasttwo': -130,
                                    'sequence': 500}
                        assert all(sum(h['delta']) == expected[h['contract']]
                                   for h in end['history']), 'Jawaker five-contract scoring totals differ'
                        teams=[end['scores'][0]+end['scores'][2],end['scores'][1]+end['scores'][3]]
                        top=max(teams)
                        winners=[i for i in range(4) if teams[i%2] == top]
                        assert end['winners'] == winners, (
                            'Partners 0+2 vs 1+3 must both receive the winning team outcome')
                        assert bool(end['draw']) == (teams[0]==teams[1])
                        assert sum(x['contract'] == 'complex' for x in end['history']) == 4
                        assert sum(x['contract'] == 'tarneeb' for x in end['history']) == 4
                        assert sum(x['contract'] == 'lasttwo' for x in end['history']) == 4
                        assert sum(x['contract'] == 'sequence' for x in end['history']) == 4
                        if match_number == 3:
                            assert end['history'][0]['contract'] == 'sequence'
                            assert end['history'][1]['contract'] == 'complex'
                        assert {'contract', 'trump', 'double', 'play', 'sequence'} <= reload_phases
                        if match_number == MATCH_COUNT:
                            assert kheart_doubled, 'H13 GUI doubling must be exercised in Match4'
                        records = record(page)
                        assert len(records) == 1, 'Expected exactly one completed-game record'
                        assert bool(records[0]['draw']) == bool(end.get('draw', False))
                        report['matches'].append({
                            'number': match_number, 'result': 'PASS', 'contracts': 16,
                            'clicks': clicks, 'native_reload_phases': sorted(reload_phases),
                            'steps': step, 'H13LiveDoubled': kheart_doubled, 'scores': end['scores'], 'teamScores': teams, 'winners': winners
                        })
                    except Exception as exc:
                        report['matches'].append({
                            'number': match_number, 'result': 'FAIL', 'error': str(exc)
                        })
                        raise
                    finally:
                        report['page_errors'] += errors
                        context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        print(json.dumps(report, ensure_ascii=False, indent=2))

    assert len(report['matches']) == MATCH_COUNT
    assert len(report['viewport_results']) == len(VIEWPORTS)
    assert not report['page_errors']
    print('PASS Game 16: four full Kasra Partner matches, 16 contracts, 13 viewports and native storage')


if __name__ == '__main__':
    main()
