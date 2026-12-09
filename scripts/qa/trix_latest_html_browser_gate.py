"""Real-browser acceptance gate for the pinned, self-contained Game 04 HTML.

Source: gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html
Generated from commit e5fb01642fd53acca04f60c53892550d2b53c161.

Run from repository root:
  python -m playwright install chromium
  python scripts/qa/trix_latest_html_browser_gate.py

For installed Firefox, WebKit or Edge use QA_BROWSER=firefox/webkit/edge.
Set QA_HTML_PATH=dist/Fattet-L3bet.html to test the current build instead
of the historically pinned Game 04 artifact. Only pinned mode requires
its embedded snapshot SHA; both modes run real browser assertions.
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
import datetime
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML_OVERRIDE = os.environ.get('QA_HTML_PATH')
HTML = (pathlib.Path(HTML_OVERRIDE).resolve() if HTML_OVERRIDE else
        ROOT / 'gh-pages' / 'Fattet_L3bet_Offline_Latest_Game04_20261129.html')
SOURCE_SHA = 'e5fb01642fd53acca04f60c53892550d2b53c161'
KEY = 'fattet-l3bet-v1'
VIEWPORTS = [
    (320, 740), (360, 800), (375, 812), (390, 844), (414, 896),
    (560, 850), (650, 850), (651, 850), (700, 850), (768, 900),
    (850, 900), (1366, 768), (1920, 1080)
]
MATCH_COUNT = 4
SCREENSHOT_WIDTHS = (320, 390, 768, 1366, 1920)
SCREENSHOTS = ROOT / 'qa-evidence' / 'trix-04'



class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        return


def resume_after_reload(page):
    """Support both the current #game deep-link auto-resume and legacy home Resume.
    The stored state is compared before calling this helper in each test.
    """
    resume=page.locator('[data-action="resume"]').first
    if resume.count():
        resume.click()
    else:
        assert page.evaluate('location.hash')=='#game', 'Saved game did not restore its URL'
        assert page.locator('.game-toolbar').is_visible(), 'Saved game did not restore its playable table'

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
    if not HTML_OVERRIDE and SOURCE_SHA not in html:
        raise AssertionError('HTML was not built from the required source snapshot')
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
        'source_commit': os.environ.get('GITHUB_SHA', SOURCE_SHA) if HTML_OVERRIDE else SOURCE_SHA,
        'file': str(HTML.relative_to(ROOT)) if HTML.is_relative_to(ROOT) else str(HTML),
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
                # The owner's direct review URL must use this exact freshly-built
                # standalone HTML. Verify both themes, actual localStorage,
                # and that visiting 400 never destroys an unfinished Game04.
                review=browser.new_context(viewport={'width':390,'height':844},locale='ar')
                review_page=review.new_page()
                # Control the browser clock for the theme-only inspection: a legal
                # 20s timeout or queued bot must not race the presentation test.
                # The independent timed-play tests cover real turn progression.
                review_page.clock.install()
                # install() only mocks timers; it does NOT freeze their flow.
                # Freeze *before navigation* so an automated bot cannot take
                # a legal turn while verifying that switching room themes
                # preserves the initial four hands. Clock expiry is tested
                # separately with time advancement in the six-game gate.
                review_page.clock.pause_at(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(seconds=1))
                review_errors=[]
                review_page.on('pageerror',lambda err:review_errors.append(str(err)))
                try:
                    review_page.goto(url+'?play=trix-complex',wait_until='domcontentloaded',timeout=15000)
                    assert review_page.locator('body').get_attribute('data-active-game')=='trix-complex'
                    opened=state(review_page)
                    assert opened['variant']=='trix-complex'
                    assert len(opened['hands'])==4 and all(len(h)==13 for h in opened['hands'])
                    assert review_page.locator('.scoreboard .individual-scores b').count()==4
                    before=json.dumps(opened,sort_keys=True)
                    for theme in ('2','1'):
                        review_page.locator('[data-action="room-themes"]').click()
                        review_page.locator('[data-room-theme="'+theme+'"]').click()
                        assert review_page.locator('body').get_attribute('data-room-theme')==theme
                        assert json.dumps(state(review_page),sort_keys=True)==before, 'Changing theme mutated deal'
                        for width,height in ((320,740),(390,844),(1366,900)):
                            review_page.set_viewport_size({'width':width,'height':height})
                            assert review_page.locator('.scoreboard .individual-scores b').count()==4
                            assert review_page.evaluate('document.documentElement.scrollWidth-innerWidth')<=2
                            assert review_page.locator('.hand [data-card]').count()==13
                            if width in (390,1366):
                                SCREENSHOTS.mkdir(parents=True,exist_ok=True)
                                review_page.screenshot(path=str(SCREENSHOTS/('%s-review-theme-%s-%d.png'%(name,theme,width))),full_page=True)
                    review_page.reload(wait_until='domcontentloaded')
                    assert state(review_page)==opened,'Direct-link state changed on native reload'
                    assert review_page.locator('body').get_attribute('data-active-game')=='trix-complex'
                    review_page.goto(url+'?play=400',wait_until='domcontentloaded')
                    assert review_page.locator('#dialog').evaluate('(el)=>el.open'), 'Changing game must prompt for saved active match'
                    assert state(review_page)==opened, '400 deep link silently destroyed saved Trix Complex'
                    review_page.locator('#dialog [data-action="resume"]').click()
                    assert review_page.locator('body').get_attribute('data-active-game')=='trix-complex'
                    assert not review_errors,review_errors
                    report['owner_review']={'direct':'PASS','both_themes':'PASS','save':'PASS','cross_game_confirmation':'PASS'}
                finally:
                    review.close()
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
                        page.locator('[data-launch="trix-complex"]').first.click()
                        if match_number == MATCH_COUNT:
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
                                s.king=0;s.turn=0;
                                localStorage.setItem(key,JSON.stringify(store));
                            }""", KEY)
                            # Real browser pagehide saves the in-memory match.
                            # Apply the test fixture once, AFTER pagehide has run,
                            # but BEFORE the next document reads localStorage.
                            # Do not reapply on later per-phase reloads.
                            page.add_init_script("""(() => {
                              const mark='qa-game04-owner-sequence-fixture';
                              if(sessionStorage.getItem(mark))return;
                              sessionStorage.setItem(mark,'1');
                              const key='fattet-l3bet-v1',raw=localStorage.getItem(key);
                              if(!raw)return;
                              const data=JSON.parse(raw),s=data.active.state;
                              const owner=s.hands.findIndex(h=>h.some(c=>c.id==='H7'));
                              if(owner!==0){
                                const from=s.hands[owner].findIndex(c=>c.id==='H7');
                                const spare=s.hands[0][0];
                                s.hands[0][0]=s.hands[owner][from];
                                s.hands[owner][from]=spare;
                              }
                              s.king=0;s.turn=0;
                              delete data.active.turnClock;
                              localStorage.setItem(key,JSON.stringify(data));
                            })()""")
                            page.reload(wait_until='domcontentloaded')
                            resume_after_reload(page)
                        start = state(page)
                        assert start is not None and start['variant'] == 'trix-complex'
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
                                    const nodes=[...document.querySelectorAll('.scoreboard .individual-scores b')];
                                    return nodes.length === 4 && nodes.every(n =>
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
                        screenshots_taken = set()
                        clicks = 0
                        for step in range(1, 9501):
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
                            if (phase in ('contract', 'double', 'play', 'sequence')
                                    and phase not in reload_phases and s['turn'] == 0):
                                before = json.dumps(s, sort_keys=True, ensure_ascii=False)
                                page.reload(wait_until='domcontentloaded')
                                after = json.dumps(state(page), sort_keys=True, ensure_ascii=False)
                                assert before == after, (
                                    f'Native storage reload altered {phase} on human turn: '
                                    f'before={before[:250]} after={after[:250]}'
                                )
                                resume_after_reload(page)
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
                                choice = ('sequence' if match_number == MATCH_COUNT
                                          and s['kingdom'] == 1
                                          and len(s['remaining']) == 2
                                          else s['remaining'][0])
                                page.locator(f'[data-contract="{choice}"]').first.click()
                                clicks += 1
                            elif s['turn'] == 0 and s['phase'] == 'double':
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
                            raise AssertionError('Full eight-contract match exceeded step limit')

                        end = state(page)
                        assert end['phase'] == 'over'
                        assert len(end['history']) == 8
                        assert sum(end['scores']) == 0
                        assert sum(x['contract'] == 'complex' for x in end['history']) == 4
                        assert sum(x['contract'] == 'sequence' for x in end['history']) == 4
                        if match_number == MATCH_COUNT:
                            assert end['history'][0]['contract'] == 'sequence'
                            assert end['history'][1]['contract'] == 'complex'
                        assert {'contract', 'double', 'play', 'sequence'} <= reload_phases
                        records = record(page)
                        assert len(records) == 1, 'Expected exactly one completed-game record'
                        assert bool(records[0]['draw']) == bool(end.get('draw', False))
                        report['matches'].append({
                            'number': match_number, 'result': 'PASS', 'contracts': 8,
                            'clicks': clicks, 'native_reload_phases': sorted(reload_phases),
                            'steps': step, 'scores': end['scores']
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
    print('PASS: 4 complete matches (including sequence-first), 13 viewports, native browser storage/reload')


if __name__ == '__main__':
    main()
