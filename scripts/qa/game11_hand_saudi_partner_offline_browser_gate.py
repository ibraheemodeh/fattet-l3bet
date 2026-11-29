"""Game 11 Saudi Saudi Hand Partnership — four genuine complete 5-round matches on Chromium/Edge.\nUses DOM buttons, native storage and independently checked published partner score.\n"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / 'dist' / 'Fattet-L3bet.html'
KEY = 'fattet-l3bet-v1'
BROWSER = os.environ.get('QA_BROWSER', 'chromium').lower()
SOURCE_SHA = os.environ.get('GITHUB_SHA', 'LOCAL_SOURCE_UNPINNED')
VIEWPORTS = [(320,740),(360,800),(375,812),(390,844),(414,896),
             (560,850),(650,850),(651,850),(700,850),(768,900),
             (850,900),(1366,768),(1920,1080)]
SCREEN_DIR = ROOT / 'qa-evidence' / 'hand-11'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def current(page):
    return page.evaluate("""key => {
        const save=JSON.parse(localStorage.getItem(key)||'null');
        return save && save.active && save.active.state;
    }""", KEY)

def records(page):
    return page.evaluate("""key => {
        const save=JSON.parse(localStorage.getItem(key)||'null');
        return save && save.records || [];
    }""", KEY)

def conserved(s):
    cards=sum(s['hands'],[])+s['stock']+s['discard']
    for g in s['melds']+s['pending']:
        cards+=g['cards']
    assert len(cards)==106, 'Hand must always preserve 106 cards'
    ids=[c['id'] for c in cards]
    assert len(ids)==len(set(ids)), 'Duplicate physical card was created'
    assert sum(bool(c.get('joker')) for c in cards)==2

def assert_scoring(s):
    h=s['history'][-1]
    assert h['scores']==s['scores']
    if h['winner'] is None:
        assert h['delta']==[0,0,0,0]
        return
    winner=h['winner']
    assert not s['hands'][winner]
    instant=(s['openedTurn'][winner]==s['turnNumber']
             and not s['added'][winner])
    scale=2 if instant else 1
    expected=[]
    for p,hand in enumerate(s['hands']):
        if p==winner:
            value=-30
        elif p%2==winner%2:
            value=0
        elif not s['opened'][p]:
            value=100
        else:
            value=sum(15 if c.get('joker') else 11 if c['r']==14
                      else min(10,c['r']) for c in hand)
        expected.append(value*scale)
    assert h['delta']==expected, ('Game11 independent team score mismatch: '+
                                  str({'expected':expected,'actual':h['delta']}))
    assert h['delta'][winner]+h['delta'][(winner+2)%4]==-30*scale

def serve():
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address=True
    server=Server(('127.0.0.1',0),
                  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    return server

def main():
    assert HTML.is_file(), 'Run npm run build:web first'
    assert 'hand-saudi-partner' in HTML.read_text('utf-8')
    server=serve()
    url='http://127.0.0.1:%d/%s' % (server.server_address[1],HTML.name)
    report={'sourceSha':SOURCE_SHA,'browser':BROWSER,'matches':[],
            'viewports':[],'errors':[]}
    try:
        with sync_playwright() as p:
            browser=(p.chromium.launch(channel='msedge',headless=True)
                     if BROWSER=='edge' else p.chromium.launch(headless=True))
            try:
                for match_index in range(4):
                    players=4
                    context=browser.new_context(viewport={'width':1366,'height':900},
                                                locale='ar')
                    page=context.new_page()
                    page.clock.install()
                    errors=[]
                    page.on('pageerror',lambda exc:errors.append(str(exc)))
                    try:
                        page.goto(url,wait_until='domcontentloaded',timeout=20000)
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="hand-partner"]').first.click()
                        assert page.locator('.scoreboard .score-team').count()==2
                        assert 'أنت وليان' in page.locator('.scoreboard').inner_text()
                        s=current(page)
                        assert s['kind']=='rummy' and s['variant']=='hand-saudi-partner' and s['partner']
                        assert s['players']==players
                        assert s['phase']=='discardFirst' and s['turn']==0
                        assert s['hands'][0] and len(s['hands'][0])==15
                        assert s['threshold']==51
                        assert s['saudiFirstTeam'] is None and s['saudiFirstTeamBest']==0
                        conserved(s)
                        if match_index==0:
                            for width,height in VIEWPORTS:
                                page.set_viewport_size({'width':width,'height':height})
                                viewport=page.evaluate("""() => ({
                                  pageWidth:document.documentElement.scrollWidth,
                                  inner:innerWidth,
                                  cards:document.querySelectorAll(
                                    '[data-more-card]').length,
                                  actions:document.querySelectorAll(
                                    '[data-more-action]').length
                                })""")
                                assert viewport['pageWidth']-viewport['inner']<=2, (
                                    'Horizontal document overflow: '+str(viewport))
                                assert viewport['cards']==15, str(viewport)
                                assert viewport['actions']>=1
                                report['viewports'].append({'width':width,'PASS':True})
                            page.set_viewport_size({'width':1366,'height':900})
                        steps=0
                        clicks=0
                        reloads=set()
                        scored=0
                        while steps<20000:
                            steps+=1
                            s=current(page)
                            assert s,'Saudi Partner game disappeared from native localStorage'
                            if s['saudiFirstTeam'] is not None:
                                assert s['saudiFirstTeam'] in (0,1)
                                assert s['saudiFirstTeamBest']>=51
                            if s['phase']=='over':
                                break
                            if s['phase']=='roundEnd':
                                if len(s['history'])>scored:
                                    assert_scoring(s)
                                    scored=len(s['history'])
                                if s['round']==5:
                                    raise AssertionError('Fifth round must end game')
                                page.locator('[data-action="next-round"]').first.click()
                                clicks+=1
                                continue
                            if match_index==0 and s['phase']=='meld' and s['turn']==0 and 'meld' not in reloads:
                                before=json.dumps(s,sort_keys=True,ensure_ascii=False)
                                page.reload(wait_until='domcontentloaded')
                                assert json.dumps(current(page),sort_keys=True,
                                                  ensure_ascii=False)==before
                                page.locator('[data-action="resume"]').first.click()
                                reloads.add('meld')
                                s=current(page)
                            if match_index==0 and s['phase']=='draw' and s['turn']==0 and 'draw' not in reloads:
                                before=json.dumps(s,sort_keys=True,ensure_ascii=False)
                                page.reload(wait_until='domcontentloaded')
                                assert json.dumps(current(page),sort_keys=True,
                                                  ensure_ascii=False)==before
                                page.locator('[data-action="resume"]').first.click()
                                reloads.add('draw')
                                s=current(page)
                            if match_index==0 and steps%250==0:
                                conserved(s)
                            if match_index==0 and steps>4 and not SCREEN_DIR.exists():
                                SCREEN_DIR.mkdir(parents=True,exist_ok=True)
                            if match_index==0 and s['phase']=='meld' and s['turn']==0 and (
                               not (SCREEN_DIR/('hand-saudi-partner-%s-mobile.png'%BROWSER)).exists()):
                                page.set_viewport_size({'width':390,'height':844})
                                page.screenshot(path=str(SCREEN_DIR/
                                             ('hand-saudi-partner-%s-mobile.png'%BROWSER)),full_page=True)
                                page.set_viewport_size({'width':1366,'height':900})
                                page.screenshot(path=str(SCREEN_DIR/
                                             ('hand-saudi-partner-%s-desktop.png'%BROWSER)),full_page=True)
                            if s['turn']==0:
                                shown=set(page.locator('[data-more-card]').evaluate_all(
                                    'nodes=>nodes.map(n=>n.dataset.moreCard)'))
                                owned={c['id'] for c in s['hands'][0]}
                                assert shown<=owned,'opponent hand cards exposed as playable cards'
                                if s['phase']=='draw':
                                    page.locator('[data-game-choice="draw:stock"]').first.click()
                                    clicks+=1
                                elif s['phase'] in ('meld','discardFirst'):
                                    last=s['hands'][0][-1]['id']
                                    page.locator('[data-more-card="%s"]'%last).first.click()
                                    control=page.locator('[data-more-action="rummy-discard"]').first
                                    assert control.count() and not control.is_disabled(), (
                                        'Cannot discard selected card in '+s['phase'])
                                    control.click()
                                    clicks+=2
                                else:
                                    raise AssertionError('Unhandled human phase '+s['phase'])
                            else:
                                page.clock.fast_forward(1550)
                            assert not errors,errors
                        else:
                            raise AssertionError('Hand complete 5-round match stalled '+
                                                 str((players,steps,current(page)['phase'])))
                        s=current(page)
                        assert s['phase']=='over'
                        assert s['round']==5 and len(s['history'])==5
                        assert_scoring(s)
                        conserved(s)
                        team=[s['scores'][0]+s['scores'][2],
                              s['scores'][1]+s['scores'][3]]
                        assert s['winners']==[i for i in range(4)
                                             if team[i%2]==min(team)]
                        assert len(records(page))==1,'game result saved more than once'
                        assert not errors,errors
                        report['matches'].append({'players':players,'result':'PASS',
                                                  'rounds':5,'clicks':clicks,
                                                  'steps':steps,'reloads':sorted(reloads)})
                    finally:
                        report['errors']+=errors
                        context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    assert len(report['matches'])==4 and len(report['viewports'])==13
    assert not report['errors'],report['errors']
    print(json.dumps(report,ensure_ascii=False,indent=2))
    print('PASS Game11: four 5-round Saudi Hand Partnership matches, real-browser storage and independent team scores')

if __name__=='__main__':
    main()
