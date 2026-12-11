"""Game05 partnership real Chromium / Edge UI: secret King double, reload, independent trick scoring.

Run after installing Python playwright browser:
    python scripts/qa/game05_partner_nonzero_doubling_browser_gate.py
Use QA_BROWSER=edge for actual Microsoft Edge. No mocks, no JS game-engine patch.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / 'dist/Fattet-L3bet.html'
KEY = 'fattet-l3bet-v1'
SHA = os.environ.get('GITHUB_SHA', 'LOCAL_SOURCE_UNPINNED')


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def state(page):
    return page.evaluate("""key => JSON.parse(localStorage.getItem(key)).active.state""", KEY)


def main():
    html = HTML.read_text('utf-8')
    assert 'trix-complex-partner' in html and 'pendingDoubles' in html
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(('127.0.0.1', 0), lambda *args, **kw:
                    Handler(*args, directory=str(HTML.parent), **kw))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/%s' % (server.server_address[1], HTML.name)
    errors = []
    summary = {'source_sha': SHA, 'browser': None, 'contract': 'complex',
               'native_reload': False, 'private_before_reveal': False,
               'doubled_card': 'H13', 'played_cards': 0, 'steps': 0,
               'first_contract_score_sum': None, 'errors': []}
    try:
        with sync_playwright() as p:
            choice = os.getenv('QA_BROWSER', 'chromium').lower().strip()
            assert choice in ('chromium', 'edge', 'firefox', 'webkit')
            kw = {'headless': True}
            if choice == 'edge':
                browser = p.chromium.launch(channel='msedge', **kw)
            else:
                if choice == 'chromium' and os.getenv('PLAYWRIGHT_CHROMIUM'):
                    kw['executable_path'] = os.getenv('PLAYWRIGHT_CHROMIUM')
                browser = getattr(p, choice).launch(**kw)
            summary['browser'] = choice
            try:
                context = browser.new_context(viewport={'width': 1366, 'height': 900})
                page = context.new_page()
                page.on('pageerror', lambda err: errors.append(str(err)))
                page.clock.install()
                page.goto(url, wait_until='domcontentloaded')
                # Fixture is initialized through the REAL production Trix engine
                # on a genuine localhost origin. We swap cards only to guarantee
                # human owns the H7 + H13 + S12 stress scenario.
                page.evaluate("""key => {
                    const s=Trix.create({variant:'trix-complex-partner',
                        complex:true,partner:true,closedDoubling:true});
                    const required=['H7','H13','S12'];
                    const pinned=new Set(required);
                    for(const id of required) {
                        const owner=s.hands.findIndex(hand=>hand.some(c=>c.id===id));
                        if(owner===0)continue;
                        const from=s.hands[owner].findIndex(c=>c.id===id);
                        const to=s.hands[0].findIndex(c=>!pinned.has(c.id));
                        if(to<0)throw Error('No unpinned swap target');
                        const displaced=s.hands[0][to];
                        s.hands[0][to]=s.hands[owner][from];
                        s.hands[owner][from]=displaced;
                    }
                    if(!required.every(id=>s.hands[0].some(c=>c.id===id)))
                        throw Error('Fixture did not preserve required cards');
                    s.king=0;s.turn=0;
                    const storage={
                        version:1,
                        profile:{name:'QA',speed:850,sound:false,theme:'emerald',
                                 cardStyle:'classic',largeCards:false,handOrder:'suit'},
                        records:[],favorites:[],
                        active:{id:'trix-complex-partner',key:'partner-final-qa',
                                recorded:false,state:s}
                    };
                    localStorage.setItem(key,JSON.stringify(storage));
                }""", KEY)
                page.reload(wait_until='domcontentloaded')
                resume_saved_game(page)
                assert state(page)['phase'] == 'contract'
                assert state(page)['partner'] is True
                assert state(page)['variant'] == 'trix-complex-partner'
                assert page.locator('.scoreboard .score-team b').count() == 2
                assert state(page)['king'] == 0
                page.locator('[data-contract="complex"]').click()
                s = state(page)
                assert s['phase'] == 'double' and s['turn'] == 0
                eligible = page.locator('[data-trix-double-card="H13"]')
                assert eligible.count() == 1
                assert eligible.get_attribute('aria-pressed') == 'false'
                assert 'trix-double-eligible' in (eligible.get_attribute('class') or '')
                assert eligible.evaluate('(el) => getComputedStyle(el).boxShadow') != 'none'
                eligible.click()
                assert page.locator('[data-trix-double-selected-count]').get_attribute('data-trix-double-selected-count') == '1'
                assert eligible.get_attribute('aria-pressed') == 'true'
                page.locator('[data-action="double"]').click()
                s = state(page)
                assert s['pendingDoubles'].get('H13') == 0
                assert s['doubles'] == {} and s['phase'] == 'double'
                assert page.locator('[data-doubled-card="H13"]').count() == 0, (
                    'Closed doubled King leaked in player-facing HTML before reveal')
                summary['private_before_reveal'] = True
                before = json.dumps(s, sort_keys=True, ensure_ascii=False)
                page.reload(wait_until='domcontentloaded')
                after = json.dumps(state(page), sort_keys=True, ensure_ascii=False)
                assert after == before, 'Pending closed doubling lost on native reload'
                resume_saved_game(page)
                summary['native_reload'] = True
                for turn in range(3):
                    page.clock.fast_forward(1700)
                    s = state(page)
                    if turn < 2:
                        assert s['phase'] == 'double' and s['doubles'] == {}
                s = state(page)
                assert s['phase'] == 'play' and s['doubledTurns'] == 4
                assert s['doubles'].get('H13') == 0
                assert s['pendingDoubles'] == {}
                assert page.locator('[data-doubled-card="H13"]').is_visible(), (
                    'Closed doubled King not revealed to players when bidding ends')
                expected = [0, 0, 0, 0]
                tricks_checked = 0
                for step in range(1, 2501):
                    summary['steps'] = step
                    s = state(page)
                    if s['phase'] == 'roundEnd':
                        break
                    assert s['phase'] in ('play', 'collect')
                    if s['phase'] == 'collect':
                        # Independently account for *every* scored card and
                        # every doubling transfer, from the actual four-card
                        # trick rendered by the original application.
                        loss = 15
                        for thrown in s['trick']:
                            card = thrown['card']
                            if card['id'] == 'H13':
                                loss += 75
                            if card['r'] == 12:
                                loss += 25
                            if card['s'] == 'D':
                                loss += 10
                            if card['id'] in s['doubles']:
                                bonus = 75 if card['id'] == 'H13' else 25
                                expected[s['doubles'][card['id']]] += bonus
                                loss += bonus
                        expected[s['turn']] -= loss
                        assert s['delta'] == expected, (
                            'Independent scoring oracle disagrees at trick '
                            + str(tricks_checked + 1))
                        tricks_checked += 1
                        page.clock.fast_forward(1700)
                    elif s['turn'] == 0:
                        legal = page.locator('.hand [data-card]:not([disabled])')
                        assert legal.count() > 0, 'No legal human card'
                        legal.first.click()
                        summary['played_cards'] += 1
                    else:
                        page.clock.fast_forward(1700)
                    assert not errors, errors
                else:
                    raise AssertionError('Doubled complex round stalled')
                final=state(page)
                assert final['taken'] == tricks_checked == 13
                assert final['delta'] == expected
                assert len(final['history']) == 1
                assert final['history'][0]['contract'] == 'complex'
                assert final['hands'] == [[],[],[],[]]
                assert sum(final['delta']) == -500, 'Doubled penalty not balanced'
                summary['first_contract_score_sum'] = sum(final['delta'])
                summary['partner_team_deltas'] = [
                    final['delta'][0] + final['delta'][2],
                    final['delta'][1] + final['delta'][3]
                ]
                assert sum(summary['partner_team_deltas']) == -500
                summary['tricks_independently_scored'] = tricks_checked
                summary['errors'] = errors
                context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    assert not errors
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    print('PASS Game05: real browser partner hidden H13 double, native reload, 13-trick oracle and team deltas')


if __name__ == '__main__':
    main()
