"""Game07 solo Trix real browser: PUBLIC King/Queen doubles, reload, trick scoring.

Run after installing Python playwright browser:
    python scripts/qa/game07_trix_solo_open_doubling_browser_gate.py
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


def one_case(contract, card_id):
    html = HTML.read_text('utf-8')
    assert 'trix' in html and 'pendingDoubles' in html
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(('127.0.0.1', 0), lambda *args, **kw:
                    Handler(*args, directory=str(HTML.parent), **kw))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/%s' % (server.server_address[1], HTML.name)
    errors = []
    summary = {'source_sha': SHA, 'browser': None, 'contract': contract,
               'native_reload': False, 'public_before_play': False,
               'doubled_card': card_id, 'played_cards': 0, 'steps': 0,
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
                # human owns H7 and the selected H13 or S12 double.
                page.evaluate("""([key,id]) => {
                    const s=Trix.create({variant:'trix',
                        complex:false,partner:false,closedDoubling:false});
                    const required=['H7',id];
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
                        active:{id:'trix',key:'solo-final-qa',
                                recorded:false,state:s}
                    };
                    localStorage.setItem(key,JSON.stringify(storage));
                }""", [KEY, card_id])
                page.reload(wait_until='domcontentloaded')
                resume_saved_game(page)
                assert state(page)['phase'] == 'contract'
                assert state(page)['partner'] is False
                assert state(page)['variant'] == 'trix'
                assert page.locator('.scoreboard .individual-scores b').count() == 4
                assert state(page)['king'] == 0
                page.locator(f'[data-contract="{contract}"]').click()
                s = state(page)
                assert s['phase'] == 'double' and s['turn'] == 0
                # Owner-approved direct-card selection: no legacy checkboxes.
                eligible = page.locator(f'.hand[data-trix-doubling-hand] [data-trix-double-card="{card_id}"]')
                assert eligible.count() == 1 and eligible.is_visible(), 'Eligible double must illuminate the physical card'
                assert eligible.get_attribute('aria-pressed') == 'false'
                eligible.click()
                assert page.locator(f'[data-trix-double-card="{card_id}"]').get_attribute('aria-pressed') == 'true'
                assert page.locator('[data-trix-double-selected-count]').inner_text().strip() == 'اخترت 1 ورقة'
                page.locator('[data-action="double"]').click()
                s = state(page)
                assert s['doubles'].get(card_id) == 0
                assert s['pendingDoubles'] == {} and s['phase'] == 'double'
                notice = page.locator(f'.felt-table>.player-0 [data-doubled-card="{card_id}"][data-double-owner="0"]')
                assert notice.count() == 1 and notice.is_visible(), (
                    'Open Trix solo doubled card must appear next to its declaring seat')
                assert page.locator('.trix-double-announcements').count() == 0, (
                    'Rejected central doubling announcement must not return')
                assert 'QA' in page.locator('.felt-table>.player-0').inner_text(), (
                    'Public doubled card must be attached to the correct player')
                summary['public_before_play'] = True
                before = json.dumps(s, sort_keys=True, ensure_ascii=False)
                page.reload(wait_until='domcontentloaded')
                after = json.dumps(state(page), sort_keys=True, ensure_ascii=False)
                assert after == before, 'Public King/Queen doubling lost on native reload'
                resume_saved_game(page)
                assert page.locator(f'[data-doubled-card="{card_id}"]').is_visible(), (
                    'Public doubling not visible after browser reload')
                summary['native_reload'] = True
                for turn in range(3):
                    page.clock.fast_forward(1700)
                    s = state(page)
                    if turn < 2:
                        assert s['phase'] == 'double' and s['doubles'].get(card_id) == 0
                s = state(page)
                assert s['phase'] == 'play' and s['doubledTurns'] == 4
                assert s['doubles'].get(card_id) == 0
                assert s['pendingDoubles'] == {}
                assert page.locator(f'[data-doubled-card="{card_id}"]').is_visible(), (
                    'Public doubling not shown when play starts')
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
                        loss = 0
                        for thrown in s['trick']:
                            card = thrown['card']
                            if contract == 'king' and card['id'] == 'H13':
                                loss += 75
                            if contract == 'queens' and card['r'] == 12:
                                loss += 25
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
                    raise AssertionError('Doubled Trix Solo round stalled')
                final=state(page)
                assert final['taken'] == tricks_checked == 13
                assert final['delta'] == expected
                assert len(final['history']) == 1
                assert final['history'][0]['contract'] == contract
                assert final['hands'] == [[],[],[],[]]
                assert sum(final['delta']) == (-75 if contract=='king' else -100), 'Doubled penalty total mismatch'
                summary['first_contract_score_sum'] = sum(final['delta'])
                summary['solo_deltas'] = list(final['delta'])
                assert sum(summary['solo_deltas']) == (-75 if contract=='king' else -100)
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
    print('PASS Game07: real browser visible '+contract+' double, native reload, 13-trick independent score oracle and solo deltas')


if __name__ == '__main__':
    one_case('king','H13')
    one_case('queens','S12')
