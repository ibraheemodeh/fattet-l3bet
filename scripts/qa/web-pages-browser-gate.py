"""Check navigation, records, settings, game roadmap and shared controls in the Web build."""
import functools
import http.server
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / 'dist' / 'Fattet-L3bet.html'
BROWSER = os.environ.get('QA_BROWSER', 'chromium')
OUTPUT = ROOT / 'qa-evidence' / 'web-pages'
PAGES = ('home', 'library', 'records', 'settings', 'roadmap')
SIZES = ((320, 740), (390, 844), (560, 844), (600, 844), (650, 844), (651, 844), (768, 900), (1366, 900))
STORAGE_KEY = 'fattet-l3bet-v1'
SAMPLE_RECORDS = [
    {'id': 'tarneeb', 'at': '2026-12-04T08:00:00Z', 'won': True, 'summary': '31 / 16'},
    {'id': '400', 'at': '2026-12-04T09:00:00Z', 'won': False, 'summary': '7 / 41'},
    {'id': 'chess', 'at': 'invalid', 'won': False, 'draw': True},
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def saved_data(page):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', STORAGE_KEY)


def wait_for_view(page, view):
    page.locator(f'body[data-page="{view}"]').wait_for(state='visible')


def navigate(page, view):
    link = page.locator(f'.nav-item[data-page="{view}"]')
    link.click()
    wait_for_view(page, view)
    assert link.get_attribute('aria-current') == 'page', view
    assert page.evaluate('location.hash') == '#' + view, view
    assert page.locator('main h1').inner_text().strip(), view


def check_layout(page, view, width):
    fit = page.evaluate("""() => {
      const rect=e=>e.getBoundingClientRect();
      const nav=rect(document.querySelector('.sidebar'));
      const navButtons=Array.from(document.querySelectorAll('.sidebar button')).map(rect);
      const back=document.querySelector('.game-toolbar>[data-page="home"]');
      const backBounds=back&&rect(back);
      const fitting=r=>r.left>=-.5&&r.right<=innerWidth+.5&&r.width>=44&&r.height>=44;
      return {
        width:document.documentElement.scrollWidth,
        navVisible:nav.width>0,
        backFits:!!backBounds&&fitting(backBounds),
        fitting:navButtons.every(fitting),
        inMobileNav:innerWidth>650||navButtons.every(r=>r.top>=nav.top-1&&r.bottom<=nav.bottom+1),
        views:navButtons.length
      };
    }""")
    assert fit['width'] == width, (view, width, fit)
    if view == 'game' and not fit['navVisible']:
        assert fit['backFits'], (view, width, fit)
    else:
        assert fit['navVisible'] and fit['fitting'] and fit['inMobileNav'] and fit['views'] == 5, (view, width, fit)


def check_game_nav_labels(page, width):
    """Desktop compact rail must not leak Arabic labels into the game.
    On premium mobile layouts the sidebar is intentionally hidden; then the
    visible toolbar home control must provide a working navigation escape.
    """
    metrics = page.evaluate("""() => {
      const railElement=document.querySelector('.app-sidebar');
      const rail=railElement.getBoundingClientRect();
      const railVisible=getComputedStyle(railElement).display!=='none' && rail.width>0;
      const links=[...railElement.querySelectorAll('.nav-item')].map(button=>{
        const label=button.querySelector('.nav-label');
        const box=label.getBoundingClientRect();
        const buttonBox=button.getBoundingClientRect();
        const style=getComputedStyle(label);
        return {
          name:button.getAttribute('aria-label'),
          text:label.textContent.trim(),
          display:style.display,
          fontSize:parseFloat(style.fontSize),
          withinRail:box.left>=rail.left-1&&box.right<=rail.right+1,
          withinButton:box.left>=buttonBox.left-1&&box.right<=buttonBox.right+1
        };
      });
      return {railVisible, links};
    }""")
    links=metrics['links']
    assert len(links)==5 and all(x['name']==x['text'] for x in links), (width,metrics)
    if width>650:
        assert metrics['railVisible'] and all(x['display']=='none' for x in links), (
            'desktop rail leaks text',width,metrics)
    elif metrics['railVisible']:
        assert all(x['display']!='none' and x['fontSize']<=10.1 and x['withinRail'] and x['withinButton']
                   for x in links), ('mobile game navigation clipped',width,metrics)
    else:
        # The 400 premium room intentionally hides the mobile sidebar.
        # Requiring the visible game-toolbar back control prevents a dead end.
        home=page.locator('.game-toolbar > [data-page="home"]')
        assert home.count()==1 and home.is_visible(), ('mobile navigation inaccessible',width)
        # Bots and timed turns rerender the toolbar. Read its bounds via a
        # locator-backed evaluate, which retries after transient DOM detach.
        # A bot can repaint the toolbar between is_visible() and geometry.
        # Retry until one connected, rendered 44px target is observable.
        page.wait_for_function("""() => {
          const el=document.querySelector('.game-toolbar > [data-page="home"]');
          if(!el||!el.isConnected)return false;
          const r=el.getBoundingClientRect();
          return r.width>=44&&r.height>=44;
        }""", timeout=3500)
        bounds=home.bounding_box()
        assert bounds and bounds['width']>=44 and bounds['height']>=44, (
            'mobile home target too small',width,bounds)
    if width in (390,1366):
        page.screenshot(path=str(OUTPUT / f'{BROWSER}-game-sidebar-{width}.png'),full_page=True)


def check_records(page):
    navigate(page, 'records')
    assert page.locator('.record h3').all_text_contents() == ['شطرنج', '٤٠٠', 'طرنيب']
    # Confirmed win/loss/draw totals plus the new unresolved-result tile.
    assert page.locator('.record-summary dd').all_text_contents() == ['٣', '١', '١', '١', '٠']
    assert page.locator('.record').first.locator('.record-info p').inner_text() == 'التاريخ غير متاح'
    for result, game in (('draw', 'شطرنج'), ('loss', '٤٠٠'), ('win', 'طرنيب')):
        button = page.locator(f'[data-record-filter="{result}"]')
        button.focus()
        button.press('Enter')
        assert button.get_attribute('aria-pressed') == 'true'
        assert button.evaluate('(button) => document.activeElement === button')
        assert page.locator('.record h3').all_text_contents() == [game]
    page.locator('[data-record-filter="pending"]').click()
    assert page.locator('.record').count() == 0, 'No pending outcomes in this known three-match fixture'
    page.locator('[data-record-filter="all"]').click()


def check_settings(page):
    navigate(page, 'settings')
    page.locator('[name="name"]').fill('ليان')
    page.locator('[name="speed"]').select_option('1400')
    page.locator('[name="theme"]').select_option('midnight')
    page.locator('[name="roomTheme"]').select_option('2')
    # Owner selected a single clean card deck; legacy selector must not return.
    assert page.locator('[name="cardStyle"]').count() == 0, "Rejected card skins must stay removed"
    page.locator('[name="handOrder"]').select_option('rank')
    page.locator('[name="largeCards"]').check()
    page.locator('[name="sound"]').uncheck()
    page.locator('#settings-form [type="submit"]').click()

    profile = saved_data(page)['profile']
    assert profile == {
        'name': 'ليان', 'speed': 1400, 'theme': 'midnight', 'roomTheme': '2',
        'cardStyle': 'clean', 'handOrder': 'rank', 'largeCards': True, 'sound': False
    }, profile
    page.reload()
    wait_for_view(page, 'settings')
    assert page.locator('[name="name"]').input_value() == 'ليان'
    assert page.locator('[name="handOrder"]').input_value() == 'rank'
    with page.expect_download() as event:
        page.locator('[data-action="backup-export"]').click()
    file = Path(event.value.path())
    backup = json.loads(file.read_text(encoding='utf8'))
    assert backup['profile'] == profile and backup['records'] == SAMPLE_RECORDS

    replacement = {**backup, 'profile': {**profile, 'name': 'سامي'}}
    page.locator('#backup-input').set_input_files({
        'name': 'backup.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(replacement, ensure_ascii=False).encode()
    })
    page.get_by_role('dialog', name='استعادة نسخة احتياطية؟').wait_for()
    assert saved_data(page)['profile'] == profile, 'import must wait for confirmation'
    page.locator('[data-action="backup-confirm-import"]').click()
    wait_for_view(page, 'home')
    assert page.locator('main h1').inner_text() == 'أهلًا، سامي'
    assert saved_data(page)['records'] == SAMPLE_RECORDS


def check_game_controls(page, width):
    navigate(page, 'roadmap')
    assert page.locator('progress').get_attribute('value') == '50'
    assert page.locator('.roadmap-games [data-launch]').count() == 50
    assert page.locator('.roadmap-group').count() == 3
    assert 'وجود محرك تشغيل لا يعني اعتماد قواعد اللعبة' in page.locator('.roadmap-overview').inner_text()

    page.locator('.roadmap-games [data-launch="400"]').click()
    wait_for_view(page, 'game')
    assert page.locator('body').get_attribute('data-active-game') == '400'
    assert page.evaluate('location.hash') == '#game'
    page.locator('.game-toolbar [data-action="pause"]').click()
    assert page.locator('.game-toolbar [data-action="pause"]').get_attribute('aria-label') == 'استئناف'
    page.go_back()
    wait_for_view(page, 'roadmap')
    page.go_forward()
    wait_for_view(page, 'game')
    assert page.locator('.game-toolbar [data-action="pause"]').get_attribute('aria-label') == 'إيقاف مؤقت', 'forward navigation should restart the game'
    assert page.locator('.pause-overlay').count() == 0
    page.locator('.game-toolbar [data-action="pause"]').click()
    saved_game = saved_data(page)['active']
    page.locator('.game-toolbar [data-action="room-themes"]').click()
    page.get_by_role('dialog', name='اختر ثيم الطاولة').wait_for()
    page.locator('[data-room-theme="1"]').click()
    assert page.locator('body').get_attribute('data-room-theme') == '1'
    # The 20-second turn clock legitimately freezes and restarts around a theme
    # dialog. Preserve every game rule/score/hand while allowing that time delta.
    restored_game=saved_data(page)['active']
    assert {k:v for k,v in restored_game.items() if k!='turnClock'} == {k:v for k,v in saved_game.items() if k!='turnClock'}, 'switching themes changed the deal or game state'
    if 'turnClock' in saved_game:
        assert restored_game['turnClock']['signature']==saved_game['turnClock']['signature'], 'theme changed the active seat clock'
        assert restored_game['turnClock']['remainingMs']<=saved_game['turnClock']['remainingMs']+1000, 'theme reset the turn clock'
    page.locator('.game-toolbar [data-action="rules"]').click()
    page.get_by_role('dialog', name='٤٠٠').wait_for()
    page.get_by_role('button', name='إغلاق').click()
    check_layout(page, 'game', width)
    check_game_nav_labels(page, width)
    # Game03's approved HUD now groups four original seat points beneath two team totals.
    # Preserve the actual points rather than testing an obsolete flat DOM shape.
    assert page.locator('[data-approved-six-scoreboard] [data-400-team-total]').count() == 2
    assert page.locator('[data-approved-six-scoreboard] [data-400-player-score]').count() == 4
    assert [int(x) for x in page.locator('[data-approved-six-scoreboard] [data-400-team-total]').all_inner_texts()] == [0, 0]
    page.locator('.game-toolbar > [data-page="home"]').click()
    wait_for_view(page, 'home')
    page.locator('[data-action="resume"]').click()
    wait_for_view(page, 'game')
    assert page.locator('body').get_attribute('data-active-game') == '400'
    assert page.locator('.game-toolbar [data-action="pause"]').get_attribute('aria-label') == 'إيقاف مؤقت', 'resume must unpause timers and AI actions'
    assert page.locator('.pause-overlay').count() == 0



def check_tarneeb_counter_layout(page, width):
    if page.locator('body').get_attribute('data-page') == 'game':
        page.locator('.game-toolbar > [data-page="home"]').click()
        wait_for_view(page, 'home')
    navigate(page, 'library')
    page.locator('[data-launch="tarneeb"]').first.click()
    if page.locator('[data-new-game="tarneeb"]').count():
        page.locator('[data-new-game="tarneeb"]').click()
    wait_for_view(page, 'game')
    assert page.locator('body').get_attribute('data-active-game') == 'tarneeb'
    boxes = page.evaluate("""() => {
      const rect = e => { const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}; };
      return Array.from({length:4},(_,p)=>{
        const seat=document.querySelector('.felt-table>.player-'+p);
        const counter=seat?.querySelector('[data-seat-counter="'+p+'"]');
        const label=counter?.querySelector('small');
        return {seat:seat&&rect(seat),counter:counter&&rect(counter),label:label&&rect(label)};
      });
    }""")
    assert all(x['seat'] and x['counter'] and x['label'] for x in boxes), 'Every Tarneeb seat needs its own counter'
    if width <= 650:
        for p, x in enumerate(boxes):
            b, seat, label = x['counter'], x['seat'], x['label']
            assert b['left'] >= -1 and b['right'] <= width + 1, (width,p,'counter clipped',x)
            assert b['width'] >= 48 and b['height'] >= 32, (width,p,'counter unreadably small',x)
            assert label['height'] <= 16, (width,p,'Arabic label split into lines',x)
            overlap_x = max(0, min(b['right'],seat['right'])-max(b['left'],seat['left']))
            overlap_y = max(0, min(b['bottom'],seat['bottom'])-max(b['top'],seat['top']))
            assert overlap_x*overlap_y < 3, (width,p,'counter overlaps player name chip',x)
    if width in (320,390,1366):
        page.screenshot(path=str(OUTPUT / f'{BROWSER}-tarneeb-counters-{width}.png'))

def main():
    assert BUILD.is_file(), 'Run npm run build:web before testing'
    OUTPUT.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(QuietHandler, directory=str(BUILD.parent))
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/{BUILD.name}'
        try:
            with sync_playwright() as playwright:
                launch = {'channel': 'msedge'} if BROWSER == 'edge' else {}
                browser = playwright.chromium.launch(headless=True, **launch)
                try:
                    for width, height in SIZES:
                        with browser.new_context(viewport={'width': width, 'height': height},
                                                 locale='ar', reduced_motion='reduce') as context:
                            page = context.new_page()
                            page.set_default_timeout(8000)
                            errors = []
                            requests = []
                            page.on('pageerror', lambda error: errors.append(str(error)))
                            page.on('request', lambda request: requests.append(request.url))
                            page.goto(url)
                            page.evaluate('([key, records]) => localStorage.setItem(key, JSON.stringify({version:1, records}))',
                                          [STORAGE_KEY, SAMPLE_RECORDS])
                            page.reload()
                            for view in PAGES:
                                navigate(page, view)
                                check_layout(page, view, width)
                                if width in (320, 1366) and view != 'library':
                                    page.screenshot(path=str(OUTPUT / f'{BROWSER}-{view}-{width}.png'))
                            if width in (320, 1366):
                                page.goto(url + '#settings')
                                page.reload()
                                wait_for_view(page, 'settings')
                                navigate(page, 'records')
                                page.go_back()
                                wait_for_view(page, 'settings')
                                page.go_forward()
                                wait_for_view(page, 'records')
                                check_records(page)
                                check_settings(page)
                                check_game_controls(page, width)
                            else:
                                # Game controls' full interaction scenario runs at 320/1366.
                                # The sidebar geometry gate must run at ALL responsive widths.
                                navigate(page, 'library')
                                page.locator('[data-launch="400"]').first.click()
                                wait_for_view(page, 'game')
                                check_game_nav_labels(page, width)
                            if width in (320, 390, 1366):
                                check_tarneeb_counter_layout(page, width)
                            assert not errors, (width, errors)
                            assert all(request.startswith(url) for request in requests), requests
                            print(f'{BROWSER} {width}px: five Web pages and navigation PASS', flush=True)
                finally:
                    browser.close()
        finally:
            server.shutdown()
    print(f'PASS Web pages, history, records, backup, roadmap and game controls on {BROWSER}')


if __name__ == '__main__':
    main()
