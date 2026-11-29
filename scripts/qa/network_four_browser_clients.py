"""Real Chromium test: four separate private browser contexts per game.

Requires a RUNNING Node room server at NETWORK_BASE_URL
(default http://127.0.0.1:8787). All game moves are made by CLICKING
the real multiplayer UI, never by mutating the server state.

Each of the four games must finish an actual 13-card round with
four people/independent browser sessions, followed by a reconnect test.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.environ.get('NETWORK_BASE_URL', 'http://127.0.0.1:8787')
GAMES = ('tarneeb', 'syrian', '400', 'trix-complex')
BROWSER = os.environ.get('QA_BROWSER','chromium').lower()
if BROWSER not in ('chromium','edge'):
    raise ValueError('QA_BROWSER must be chromium or edge')
SCREENSHOT_DIR = Path('qa-evidence/network-four')

def current(page):
    return page.evaluate("""() => {
        if(!snapshot || !snapshot.state) return null;
        return {seat:snapshot.seat, revision:snapshot.revision,
          phase:snapshot.state.phase, turn:snapshot.state.turn,
          bid:snapshot.state.bid, bidder:snapshot.state.bidder,
          bids:snapshot.state.bids, remaining:snapshot.state.remaining,
          status:snapshot.status, history:snapshot.state.history,
          cardCount:snapshot.state.handCounts,
          game:snapshot.game};
    }""")

def enter(browser, game):
    contexts = [
        browser.new_context(viewport={'width': 390 if i == 0 else 1366,
                                      'height': 840}, locale='ar')
        for i in range(4)
    ]
    pages = [context.new_page() for context in contexts]
    errors = [[] for _ in pages]
    for i, page in enumerate(pages):
        page.on('pageerror', lambda exc, n=i: errors[n].append(str(exc)))
        page.goto(BASE, wait_until='domcontentloaded')
        page.locator('#name').fill('Player ' + str(i))
    pages[0].locator('#game').select_option(game)
    pages[0].locator('#create').click()
    pages[0].locator('#roomTag').wait_for(state='visible')
    pages[0].wait_for_function(
        "() => document.getElementById('roomTag').textContent.trim().length===6")
    code=pages[0].locator('#roomTag').inner_text().strip()
    assert len(code)==6
    for i in range(1,4):
        pages[i].locator('#roomCode').fill(code)
        pages[i].locator('#join').click()
        pages[i].wait_for_function(
            "code => document.getElementById('roomTag').textContent.trim()===code",
            arg=code)
    pages[0].locator('[data-start="humans"]').click()
    for page in pages:
        page.wait_for_function(
            "() => snapshot && snapshot.status==='playing' && snapshot.state")
    for i,page in enumerate(pages):
        s=current(page)
        assert s['seat']==i and s['game']==game
        assert page.locator('.hand [data-card]').count()==13
        assert page.locator('.seats .seat').count()==4
        assert page.locator('.seat').filter(has_text='🤖').count()==0
    return contexts,pages,errors,code

def move(page,s):
    phase=s['phase']
    if phase=='bid':
        if s['game']=='tarneeb':
            if s['bidder'] is None:
                page.locator('[data-bid="7"]').click()
            else:
                page.locator('[data-bid="pass"]').click()
        else:
            number=7 if all(x is None for x in s['bids']) else 2
            page.locator('[data-bid="'+str(number)+'"]').click()
    elif phase=='trump':
        page.locator('[data-trump="H"]').click()
    elif phase=='contract':
        page.locator('[data-contract="'+s['remaining'][0]+'"]').click()
    elif phase=='double':
        page.locator('[data-double="1"]').click()
    elif phase in ('play','sequence'):
        hand=page.locator('.hand [data-card]:not([disabled])')
        if hand.count():
            hand.first.click()
        else:
            assert phase=='sequence','No legal trick-taking action'
            page.locator('[data-pass="1"]').click()
    else:
        raise AssertionError('Unexpected phase '+phase)

def run_game(browser,game):
    contexts,pages,errors,code=enter(browser,game)
    steps=0
    screenshot_taken=False
    try:
        page0=pages[0]
        while steps<170:
            # The host view must be current even after another player moves.
            page0.evaluate("async () => await refresh()")
            master=current(page0)
            if master['phase'] in ('play','sequence') and not screenshot_taken:
                SCREENSHOT_DIR.mkdir(parents=True,exist_ok=True)
                page0.screenshot(path=str(SCREENSHOT_DIR / (BROWSER+'-'+game+'-mobile.png')),full_page=True)
                screenshot_taken=True
            if master['history']:
                break
            seat=master['turn']
            player=pages[seat]
            # Force a fresh snapshot from the actual HTTP server before acting;
            # all four contexts have independent localStorage, networking and DOM.
            player.evaluate("refresh()")
            player.wait_for_function("rev => snapshot && snapshot.revision>=rev",
                                     arg=master['revision'])
            s=current(player)
            assert s['turn']==seat
            assert player.locator('.hand [data-card]').count()==s['cardCount'][seat]
            before=s['revision']
            move(player,s)
            player.wait_for_function(
                "rev => snapshot && snapshot.revision>rev",arg=before,
                timeout=10000)
            steps+=1
        assert steps<170,game+' did not complete one real-browser round'
        for i,page in enumerate(pages):
            # A true reload uses the saved seat token, not an in-memory mock.
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function(
                "() => snapshot && snapshot.state && snapshot.state.history.length===1")
            s=current(page)
            assert s['seat']==i and len(s['history'])==1
            assert s['cardCount']==[0,0,0,0]
            assert page.locator('.hand [data-card]').count()==0
            # The backend restricts round advance to host; the frontend
            # must not expose a misleading action button to guests.
            if s['phase']=='roundEnd':
                next_count=page.locator('[data-next="1"]').count()
                assert next_count==(1 if i==0 else 0),(
                    'next-round button leaked to wrong seat',game,i,next_count)
                if i!=0:
                    assert 'بانتظار صاحب الغرفة' in page.locator('#controls').inner_text()
            assert errors[i]==[],(game,i,errors[i])
        assert screenshot_taken,'missing actual in-round mobile screenshot'
        end=current(pages[0])
        if game=='trix-complex':
            assert end['history'][0]['contract']=='complex'
        else:
            assert sum(end['history'][0]['tricks'])==13
        return {'game':game,'browser':BROWSER,'code':code,'four_browser_contexts':True,
                'ui_clicks':steps,'scored_round':True,
                'real_reload_reconnect':True,'page_errors':sum(map(len,errors))}
    finally:
        for ctx in contexts:ctx.close()

def main():
    results=[]
    with sync_playwright() as p:
        browser=(p.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
                 else p.chromium.launch(headless=True))
        try:
            for game in GAMES:
                record=run_game(browser,game)
                print('PASS',json.dumps(record,ensure_ascii=False),flush=True)
                results.append(record)
        finally:
            browser.close()
    assert len(results)==4
    print('PASS: 4 games x 4 genuine isolated '+BROWSER+' user sessions, scored rounds and reconnect')

if __name__=='__main__':
    main()
