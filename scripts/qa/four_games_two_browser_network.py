"""Four first games: actual two-browser online room and one real scored round.
Run server separately: npm run start:network
Then: python scripts/qa/four_games_two_browser_network.py

This is a staging-browser network MVP test; it is not a public
multi-region latency/disconnect/scale certification.
"""
import json
import pathlib
import urllib.request
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8787'
GAMES = ['tarneeb', 'syrian', '400', 'trix-complex']
CAPTURES = pathlib.Path('qa-evidence/network-01-04')


def state(page):
    return page.evaluate("""() => snapshot""")


def refresh(page):
    page.evaluate("""() => refresh()""")
    return state(page)


def assert_private(view):
    assert view, 'missing connected room'
    hand = view['state']['hands']
    me = view['seat']
    assert len(hand) == 4
    assert all(len(hand[i]) == 0 for i in range(4) if i != me), 'opponent private cards leaked'
    assert 'pendingDoubles' not in view['state'], 'hidden doubling leaked'


def move(page, s):
    st = s['state']
    if st['phase'] == 'roundEnd':
        return False
    if st['phase'] == 'bid':
        if s['game'] == 'tarneeb':
            available = page.locator('[data-bid="13"]')
            if available.count():
                available.first.click()
            else:
                page.locator('[data-bid="pass"]').first.click()
        else:
            page.locator('[data-bid="13"]').first.click()
    elif st['phase'] == 'trump':
        page.locator('[data-trump="S"]').first.click()
    elif st['phase'] == 'contract':
        page.locator('[data-contract="' + st['remaining'][0] + '"]').first.click()
    elif st['phase'] == 'double':
        page.locator('[data-double="1"]').first.click()
    elif st['phase'] in ('play', 'sequence'):
        if s['legal']:
            page.locator('.hand button[data-card="' + s['legal'][0] + '"]').first.click()
        else:
            assert st['phase'] == 'sequence'
            page.locator('[data-pass="1"]').first.click()
    else:
        raise AssertionError('unexpected phase ' + st['phase'])
    page.wait_for_function('(r) => snapshot && snapshot.revision > r', arg=s['revision'], timeout=15000)
    return True


def main():
    with urllib.request.urlopen(BASE + '/api/health', timeout=15) as response:
        assert json.load(response)['ok']
    CAPTURES.mkdir(parents=True, exist_ok=True)
    report = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            for game in GAMES:
                contexts = [
                    browser.new_context(viewport={'width': 1366, 'height': 900}, locale='ar'),
                    browser.new_context(viewport={'width': 390, 'height': 844}, locale='ar')
                ]
                try:
                    host = contexts[0].new_page()
                    guest = contexts[1].new_page()
                    errors = []
                    host.on('pageerror', lambda e: errors.append(str(e)))
                    guest.on('pageerror', lambda e: errors.append(str(e)))
                    host.goto(BASE, wait_until='domcontentloaded')
                    host.locator('#name').fill('Host '+game)
                    host.locator('#game').select_option(game)
                    host.locator('#create').click()
                    host.wait_for_function("() => snapshot && snapshot.code && snapshot.seat === 0")
                    code = state(host)['code']
                    guest.goto(BASE + '?room=' + code, wait_until='domcontentloaded')
                    guest.locator('#name').fill('Guest '+game)
                    guest.locator('#join').click()
                    guest.wait_for_function("() => snapshot && snapshot.code && snapshot.seat === 1")
                    assert state(guest)['code'] == code
                    refresh(host)
                    host.locator('[data-start="bots"]').click()
                    host.wait_for_function("() => snapshot && snapshot.status === 'playing'")
                    refresh(guest)
                    assert state(guest)['status'] == 'playing'
                    first_rev = state(host)['revision']
                    actions = 0
                    for step in range(1, 1400):
                        a = refresh(host)
                        b = refresh(guest)
                        assert a['revision'] == b['revision'], 'client revisions diverged'
                        assert_private(a)
                        assert_private(b)
                        assert a['state']['handCounts'] == b['state']['handCounts']
                        s = a['state']
                        if s['phase'] in ('roundEnd', 'over'):
                            break
                        seat = s['turn']
                        assert seat in (0, 1), 'server did not advance bot seats'
                        page = host if seat == 0 else guest
                        view = a if seat == 0 else b
                        assert move(page,view)
                        actions += 1
                        assert not errors, errors
                    else:
                        raise AssertionError('game stalled after 1400 human actions: ' + game)
                    a = refresh(host)
                    b = refresh(guest)
                    assert a['state']['history'] and b['state']['history']
                    assert a['revision'] == b['revision']
                    assert a['state']['history'] == b['state']['history']
                    assert all(n == 0 for n in a['state']['handCounts']), 'round not completed'
                    for width,page in [(1366,host),(390,guest)]:
                        page.screenshot(path=str(CAPTURES / (game + '-' + str(width) + '.png')), full_page=True)
                    report.append({'game':game,'room':code,'human_actions':actions,
                                   'rounds':len(a['state']['history']),
                                   'end_phase':a['state']['phase'],
                                   'status':'PASS','javascript_errors':errors})
                finally:
                    for context in contexts:
                        context.close()
        finally:
            browser.close()
    assert len(report) == 4
    print(json.dumps(report,ensure_ascii=False,indent=2))
    print('PASS: all four games, two separate real Chromium contexts, full HTTP-scored round, hidden hands')


if __name__ == '__main__':
    main()
