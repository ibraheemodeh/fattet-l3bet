"""First three games: exact production offline HTML full-match browser acceptance.

This is not engine-only testing. Exercises actual DOM controls, 52-card
dealing, bot timer, saved results, native localStorage reload and responsive UI
in a REAL Chromium or Microsoft Edge. Runs against pinned exact-source
single-file HTML used by the approved Game 04:
  gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html

  QA_BROWSER=chromium python scripts/qa/first_three_offline_final_browser.py
  QA_BROWSER=edge python scripts/qa/first_three_offline_final_browser.py

No shortcuts set scores or deal cards to fake wins.
"""
import http.server
import json
import os
from pathlib import Path
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ARTIFACT = ROOT / 'gh-pages' / 'Fattet_L3bet_Offline_Latest_Game04_20261129.html'
GAME_IDS = ('tarneeb', 'syrian', '400')
KEY = 'fattet-l3bet-v1'
VIEWPORTS = (
    (320, 740), (360, 800), (375, 812), (390, 844), (414, 896),
    (560, 850), (650, 850), (651, 850), (700, 850), (768, 900),
    (850, 900), (1366, 768), (1920, 1080)
)

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def stored(page):
    return page.evaluate("""key => {
        const data = JSON.parse(localStorage.getItem(key) || '{}');
        return {active: data.active, records: data.records || []};
    }""", KEY)

def play(browser, url, game, screenshots):
    context=browser.new_context(viewport={'width':1366,'height':900}, locale='ar')
    page=context.new_page()
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.install()
    report={'game':game,'matches':0,'rounds':0,'clicks':0,'reconnects':0,
            'viewport_count':0,'errors':[]}
    try:
        page.goto(url,wait_until='domcontentloaded',timeout=20000)
        page.locator('[data-page="library"]').first.click()
        page.locator('[data-launch="'+game+'"]').first.click()
        s=stored(page)['active']['state']
        assert s['kind']==('tarneeb' if game=='tarneeb' else 'individual')
        if game!='tarneeb': assert s['variant']==game
        assert len(s['hands'])==4 and all(len(h)==13 for h in s['hands'])
        assert len(set(c['id'] for h in s['hands'] for c in h))==52
        # Test thirteen real viewport dimensions on the *live original game*.
        for width,height in VIEWPORTS:
            page.set_viewport_size({'width':width,'height':height})
            geom=page.evaluate("""() => ({
                width: document.documentElement.scrollWidth,
                viewport: window.innerWidth,
                toolbar: !!document.querySelector('.game-toolbar'),
                cards: document.querySelectorAll('.hand [data-card]').length
            })""")
            assert geom['toolbar'], ('toolbar missing', game,width)
            assert geom['cards']==13, ('hand not visible',game,width,geom)
            assert geom['width']<=geom['viewport']+2, ('horizontal document overflow',game,width,geom)
            report['viewport_count']+=1
        page.set_viewport_size({'width':1366,'height':900})

        screenshots.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(screenshots/(game+'-start.png')),full_page=True)
        reloaded=set()
        rounds=0
        for step in range(1,30001):
            data=stored(page)
            active=data['active']
            assert active and active['id']==game
            s=active['state']
            phase=s['phase']
            if phase=='over':
                break
            assert page.locator('.game-toolbar').count()==1
            if phase not in reloaded and phase in ('bid','trump','play','roundEnd'):
                before=json.dumps(s,sort_keys=True,ensure_ascii=False)
                page.reload(wait_until='domcontentloaded')
                after=json.dumps(stored(page)['active']['state'],sort_keys=True,ensure_ascii=False)
                assert before==after,('native storage mismatch',game,phase)
                assert page.locator('[data-action="resume"]').count()>0,('resume missing',game,phase)
                page.locator('[data-action="resume"]').first.click()
                report['reconnects']+=1
                reloaded.add(phase)
                s=stored(page)['active']['state']
                phase=s['phase']
            if phase=='roundEnd':
                page.locator('[data-action="next-round"]').first.click()
                report['clicks']+=1
            elif phase=='collect':
                page.clock.fast_forward(1800)
            elif s['turn']==0:
                if phase=='bid':
                    if game=='tarneeb':
                        if s['bid']<13:
                            page.locator('[data-bid="13"]').first.click()
                        else:
                            page.locator('[data-action="bid-pass"]').first.click()
                    else:
                        # Avoid artificial redeals: obey 400 bid floors and
                        # provide enough total to satisfy the minimum bids.
                        minimum=(5 if s['scores'][0]>=50 else 4 if s['scores'][0]>=40
                                 else 3 if s['scores'][0]>=30 else 2) if game=='400' else 2
                        bid=max(minimum,13 if 13 not in s['bids'] else minimum)
                        page.locator('[data-individual-bid="'+str(bid)+'"]').first.click()
                    report['clicks']+=1
                elif phase=='trump':
                    page.locator('[data-trump="H"]').first.click()
                    report['clicks']+=1
                elif phase=='play':
                    allowed=page.locator('.hand [data-card]:not([disabled])')
                    assert allowed.count()>0,('no playable card',game,s['turn'])
                    allowed.first.click()
                    report['clicks']+=1
                else:
                    raise AssertionError('unhandled human phase '+phase)
            else:
                page.clock.fast_forward(1800)
            assert not errors,errors
            current=stored(page)['active']['state']
            assert current['round']>=1
            if len(current['history'])>rounds:
                rounds=len(current['history'])
                last=current['history'][-1]
                assert len(last['tricks']) in (2,4),('tricks absent',game)
                assert sum(last['tricks'])==13,('bad trick conservation',game,rounds)
        else:
            raise AssertionError('no final winner after 30,000 UI/bot steps: '+game)
        end=stored(page)
        final=end['active']['state']
        assert final['phase']=='over'
        assert report['clicks']>0
        assert len(final['history'])==rounds and rounds>=1
        assert len(end['records'])==1,('expected one final saved record',game,len(end['records']))
        assert {'bid','play','roundEnd'}.issubset(reloaded),('incomplete native reload phases',game,reloaded)
        assert not errors
        if game=='tarneeb':
            assert len(final['scores'])==2 and any(n>=final['target'] for n in final['scores'])
            assert len(final['winners'])==2
        else:
            assert len(final['scores'])==4
            assert len(final['winners']) in (2,4)
            assert any(final['scores'][i]>=41 and final['scores'][(i+2)%4]>0 for i in range(4))
        page.screenshot(path=str(screenshots/(game+'-finished.png')),full_page=True)
        report.update({'matches':1,'rounds':rounds,'reconnect_phases':sorted(reloaded),
                       'winners':final['winners'],'scores':final['scores'],
                       'viewport_count':len(VIEWPORTS)})
        return report
    finally:
        report['errors']=errors
        context.close()

def main():
    raw=ARTIFACT.read_text(encoding='utf8')
    assert '<script type="module">' in raw
    assert 'tarneeb' in raw and 'syrian' in raw and '400' in raw
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address=True
    server=Server(('127.0.0.1',0),lambda *args,**kw:Handler(*args,directory=str(ARTIFACT.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%d/%s' %(server.server_address[1],ARTIFACT.name)
    choice=os.environ.get('QA_BROWSER','chromium').strip().lower()
    assert choice in ('chromium','edge')
    results=[]
    try:
        with sync_playwright() as p:
            browser=(p.chromium.launch(channel='msedge',headless=True) if choice=='edge'
                     else p.chromium.launch(headless=True))
            try:
                shots=ROOT/'qa-evidence'/'first-three-offline'/choice
                for game in GAME_IDS:
                    item=play(browser,url,game,shots)
                    print('OFFLINE_FINAL_PASS',json.dumps(item,ensure_ascii=False),flush=True)
                    results.append(item)
            finally:
                browser.close()
    finally:
        server.shutdown();server.server_close()
    assert len(results)==3 and all(x['matches']==1 for x in results)
    print('PASS: 3 actual full offline matches, 13 responsive viewports each, native state reload, '+choice)

if __name__=='__main__':
    main()
