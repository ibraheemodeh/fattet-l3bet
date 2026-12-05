"""Four independent real Chromium sessions playing one full scored round
as FOUR humans (no bots) for Tarneeb, Syrian 41, 400 and Trix Complex.
Run the real Node game server at http://127.0.0.1:8787 first.
"""
import json
import urllib.request
from playwright.sync_api import sync_playwright

BASE='http://127.0.0.1:8787'
GAMES=['tarneeb','syrian','400','trix-complex']


def snapshot(page):
    return page.evaluate('() => snapshot')


def refresh(page):
    page.evaluate('() => refresh()')
    return snapshot(page)


def select_action(page, v):
    s=v['state']
    phase=s['phase']
    if phase=='bid':
        if v['game']=='tarneeb':
            selector='[data-bid="13"]'
            if not page.locator(selector).count():
                selector='[data-bid="pass"]'
        else:
            filled=sum(x is not None for x in s['bids'])
            selector='[data-bid="13"]' if filled==3 else '[data-bid="2"]'
    elif phase=='trump':
        selector='[data-trump="S"]'
    elif phase=='contract':
        selector='[data-contract="'+s['remaining'][0]+'"]'
    elif phase=='double':
        selector='[data-double="1"]'
    elif phase in ('play','sequence'):
        selector=('.hand [data-card="'+v['legal'][0]+'"]'
                  if v['legal'] else '[data-pass="1"]')
    else:
        raise AssertionError('unexpected phase '+phase)
    page.locator(selector).first.click()
    page.wait_for_function('(rev) => snapshot && snapshot.revision > rev',
                           arg=v['revision'],timeout=12000)


def main():
    with urllib.request.urlopen(BASE+'/api/health',timeout=10) as resp:
        assert json.load(resp)['ok']
    report=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        try:
            for game in GAMES:
                contexts=[browser.new_context(viewport={'width':390 if i==3 else 1366,
                                                      'height':844 if i==3 else 900},
                                               locale='ar') for i in range(4)]
                errors=[]
                try:
                    pages=[c.new_page() for c in contexts]
                    for pg in pages:
                        pg.on('pageerror',lambda err:errors.append(str(err)))
                    host=pages[0]
                    host.goto(BASE,wait_until='domcontentloaded')
                    host.locator('#name').fill('player 1')
                    host.locator('#game').select_option(game)
                    host.locator('#create').click()
                    host.wait_for_function('() => snapshot && snapshot.code')
                    code=snapshot(host)['code']
                    for seat in range(1,4):
                        page=pages[seat]
                        page.goto(BASE+'?room='+code,wait_until='domcontentloaded')
                        page.locator('#name').fill('player '+str(seat+1))
                        page.locator('#join').click()
                        page.wait_for_function('() => snapshot && snapshot.seat === '+str(seat))
                    refresh(host)
                    assert sum(x is not None for x in snapshot(host)['seats'])==4
                    host.locator('[data-start="humans"]').click()
                    host.wait_for_function("() => snapshot && snapshot.status === 'playing'")
                    for page in pages[1:]:refresh(page)
                    actions=0
                    for step in range(1,400):
                        views=[refresh(pg) for pg in pages]
                        assert len({v['revision'] for v in views})==1,'4 browser revisions differ'
                        for i,v in enumerate(views):
                            assert v['seat']==i
                            assert all(not v['state']['hands'][p] for p in range(4) if p!=i), (
                                'private hands leaked to seat '+str(i))
                            assert 'pendingDoubles' not in v['state']
                        s=views[0]['state']
                        if s['phase'] in ('roundEnd','over'):
                            break
                        turn=s['turn']
                        select_action(pages[turn],views[turn])
                        actions+=1
                        assert not errors,errors
                    else:
                        raise AssertionError('four-human round stalled: '+game)
                    all_views=[refresh(pg) for pg in pages]
                    first=all_views[0]
                    assert first['state']['history'],game+' missing score history'
                    assert all(x['state']['history']==first['state']['history'] for x in all_views)
                    assert all(x['revision']==first['revision'] for x in all_views)
                    assert not errors
                    report.append({'game':game,'code':code,'actions':actions,'rounds':len(s['history']),
                                   'status':'PASS','errors':errors})
                finally:
                    for c in contexts:c.close()
        finally:
            browser.close()
    assert len(report)==4
    print(json.dumps(report,ensure_ascii=False,indent=2))
    print('PASS: four distinct human browsers, four games, full network-scored round each, no leaked hands')


if __name__=='__main__':
    main()
