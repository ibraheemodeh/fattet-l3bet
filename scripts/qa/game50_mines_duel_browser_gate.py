"""Game 50: actual Chromium/Edge local two-seat Mines scoring UI gate.
Same-grid bot competition is a local prototype, NOT full Jawaker multiplayer.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'mines-50'
SIZES=[(320,740),(360,800),(375,812),(390,844),(414,896),(560,850),(650,850),(651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(p):return p.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(p):return saved(p)['active']['state']
def validate(s):
 assert s['variant']=='jawaker-duel-local' and s['kind']=='mines'
 assert s['width']==10 and s['height']==25 and s['bombs']==40
 assert len(s['boards'])==2 and s['timeRemaining']<=300
 p,q=s['boards']
 assert len(p['cells'])==250 and len(q['cells'])==250
 assert sum(c['mine'] for c in p['cells'])==40
 assert [c['mine'] for c in p['cells']]==[c['mine'] for c in q['cells']]
 assert all(p['cells'][i]['open'] and q['cells'][i]['open'] for i in s['sharedOpening'])
 for b in s['boards']:
  assert b['lives']==3-b['hits']
  assert b['opened']==sum(c['open'] and not c['mine'] for c in b['cells'])
  assert b['score']==10*(b['opened']-b['initialOpened'])-100*b['hits']
  if b['done']:assert b['totalScore']==b['score']+b['bonus']
 if s['phase']=='over':
  assert s['draw']==(s['scores'][0]==s['scores'][1])
  assert s['winners']==([] if s['draw'] else [0 if s['scores'][0]>s['scores'][1] else 1])
def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 report={'browser':BROWSER,'sessions':[],'viewports':[],'errors':[],'scope':'two-seat local CPU, no network'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for attempt in [1,2]:
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="mines"]').first.click()
      page.locator('[data-action="mines-duel"]').click()
      page.locator('[data-action="mines-confirm-duel"]').click()
      s=state(page);validate(s)
      assert page.locator('.mine-grid-practice .mine-cell').count()==250
      assert page.locator('.mine-grid-practice .mine-cell:not(.opened)[data-n]').count()==0, 'hidden cell metadata leaks numbers'
      assert page.locator('.mine-grid-practice .mine-cell.opened:not([data-n])').count()==0, 'opened numbers missing'
      assert page.locator('.mine-grid-practice .mine-cell:not(.opened):not([aria-label$="، مغلق"])').count()==0, 'closed cell label must be blind'
      assert page.locator('.mine-grid-practice .mine-cell.opened:not([aria-label*="الألغام المجاورة"])').count()==0, 'opened cells need spoken clue'
      if attempt==1:
       for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        info=page.evaluate("()=>({width:innerWidth,doc:document.documentElement.scrollWidth,cells:document.querySelectorAll('.mine-grid-practice .mine-cell').length})")
        assert info['cells']==250 and info['doc']-info['width']<=2,(w,info)
        report['viewports'].append((w,h))
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-duel-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      i=next(i for i,c in enumerate(s['boards'][0]['cells']) if not c['open'])
      page.locator('[data-action="flag-mode"]').click()
      page.locator('[data-mine="%d"]'%i).click()
      s=state(page);validate(s)
      assert s['boards'][0]['cells'][i]['flag'] and not s['boards'][1]['cells'][i]['flag']
      page.locator('[data-action="flag-mode"]').click()
      current=state(page)
      safe=next(i for i,c in enumerate(current['boards'][0]['cells']) if not c['open'] and not c['mine'] and not c['flag'])
      page.locator('[data-mine="%d"]'%safe).click()
      s=state(page);validate(s)
      assert s['boards'][0]['score']>=10,'actual human safe move must score'
      assert page.locator('.mine-grid-practice .mine-cell:not(.opened)[data-n]').count()==0
      assert page.locator('.mine-grid-practice .mine-cell.opened:not([data-n])').count()==0
      page.reload(wait_until='domcontentloaded')
      resume_saved_game(page)
      s=state(page);validate(s)
      assert s['boards'][0]['cells'][i]['flag']
      assert s['boards'][0]['score']>=10
      page.clock.run_for(2200)
      s=state(page);validate(s)
      assert s['botActions']>=1,'CPU must actually make a move in browser'
      page.clock.fast_forward(302000)
      page.clock.run_for(1800)
      s=state(page);validate(s)
      assert s['phase']=='over',('not terminal',s['timeRemaining'])
      if s['timeRemaining']>0:
       assert any(b['reason']=='lives' for b in s['boards']),('early finish requires a life-exit',s)
      assert len(saved(page).get('records',[]))==1
      if s['timeRemaining']==0:assert '00:00' in page.locator('.mine-timer').inner_text()
      assert page.locator('.result-panel').count()==1
      assert page.locator('.result-panel .individual-scores b').count()==2, 'final scores for both seats are missing'
      shown=[int(x) for x in page.locator('.result-panel .individual-scores b').all_text_contents()]
      assert shown==s['scores'], ('final HTML scoreboard mismatches engine',shown,s['scores'])
      assert not errors,errors
      report['sessions'].append({'attempt':attempt,'scores':s['scores'],'winners':s['winners'],'PASSED':True})
     finally:
      report['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(report['sessions'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False))
 print('PASS Game50 two-seat local Chromium/Edge '+BROWSER)
if __name__=='__main__':main()
