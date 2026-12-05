"""Game46 local 2-seat Solitaire race; tests actual standalone HTML in Chromium/Edge.
Four-minute two-board prototype and local score, NOT official online Jawaker scoring.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'solitaire-46'
SIZES=[(320,740),(360,800),(375,812),(390,844),(414,896),(560,850),(650,850),(651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def stored(page):return page.evaluate('k=>JSON.parse(localStorage.getItem(k)||"null")',KEY)
def state(page):return stored(page)['active']['state']
def verify(s):
 assert s['variant']=='jawaker-duel-local' and s['kind']=='solitaire'
 assert s['phase'] in ('play','over') and len(s['boards'])==2
 assert 0<=s['timeRemaining']<=240
 for i,p in enumerate(s['boards']):
  b=p['board'];cards=b['stock']+b['waste']+sum(b['tableau'],[])+sum(b['foundations'],[])
  assert len(cards)==52 and len(set(c['id'] for c in cards))==52
  expected=10*sum(len(t) for t in b['foundations'])-b['penalty']
  assert p['score']==expected,(i,p['score'],expected)
  assert s['scores'][i]==(p['totalScore'] if p['done'] else p['score'])
 if s['phase']=='over':
  assert s['draw']==(s['scores'][0]==s['scores'][1])
  assert s['winners']==([] if s['draw'] else [0 if s['scores'][0]>s['scores'][1] else 1])
def main():
 assert HTML.is_file(),'run npm run build:web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 report={'game':46,'browser':BROWSER,'sessions':[],'viewports':[],'errors':[],
 'scope':'local human versus CPU, provisional score formula, NOT Jawaker multiplayer'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for number in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=460000+number*373
     page.add_init_script('let __seed='+str(seed)+';Math.random=()=>((__seed=(Math.imul(__seed,1664525)+1013904223)>>>0)/4294967296);')
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="solitaire"]').first.click()
      page.locator('[data-action="sol-race-start"]').click()
      assert page.locator('dialog').evaluate('(e)=>e.open')
      page.locator('[data-new-sol-mode="duel"]').click()
      s=state(page);verify(s)
      assert '04:00' in page.locator('.sol-timer').inner_text()
      assert 'نظام نقاط جواكر' in page.locator('.sol-mode-note').inner_text()
      if number==1:
       for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        assert page.locator('.solitaire-board').count()==1
        assert page.locator('.sol-pile').count()==7
        assert page.locator('.foundation').count()==4
        metrics=page.evaluate('''()=>{const board=document.querySelector('.solitaire-board').getBoundingClientRect(); const c=document.querySelector('.solitaire-board+.sol-controls'); const visible=[...document.querySelectorAll('.sol-pile .playing-card')].map(x=>x.getBoundingClientRect());return {lowest:Math.max(...visible.map(v=>v.bottom)),bottom:board.bottom,doc:document.documentElement.scrollWidth,inner:innerWidth}}''')
        assert metrics['lowest']<=metrics['bottom']+1,(w,metrics)
        assert metrics['doc']-metrics['inner']<=2,(w,metrics)
        report['viewports'].append((w,h))
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-race-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      page.locator('[data-action="sol-draw"]').click()
      s=state(page);verify(s)
      assert len(s['boards'][0]['board']['waste'])==3
      assert len(s['boards'][1]['board']['waste'])==0
      page.reload(wait_until='domcontentloaded')
      resume_saved_game(page)
      s=state(page);verify(s)
      assert len(s['boards'][0]['board']['waste'])==3
      page.clock.run_for(2200)
      s=state(page);verify(s)
      assert s['botActions']>=1,'browser CPU did not play'
      if number==1:
       page.locator('[data-action="sol-race-finish"]').click()
       assert page.locator('dialog').evaluate('(e)=>e.open')
       page.locator('[data-action="sol-race-confirm-finish"]').click()
       s=state(page);verify(s)
       assert s['boards'][0]['done'] and not s['boards'][1]['done']
      page.clock.fast_forward(242000)
      page.clock.run_for(1300)
      s=state(page);verify(s)
      assert s['phase']=='over' and s['timeRemaining']==0
      assert page.locator('.result-panel').count()==1
      assert '00:00' in page.locator('.sol-timer').inner_text()
      assert len(stored(page).get('records',[]))==1
      assert not errors,errors
      report['sessions'].append({'number':number,'scores':s['scores'],
        'winner':s['winners'],'botActions':s['botActions'],'PASSED':True})
     finally:
      report['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(report['sessions'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False))
 print('PASS Game46 real local two-seat Solitaire race on '+BROWSER)
if __name__=='__main__':main()
