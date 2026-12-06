"""Game46 Solitaire: real offline standalone HTML with 2 complete 240-second
timed practice sessions per Chromium/Edge, 13 viewport sizes and native storage.
Official published rules: https://blog.jawaker.com/solitaire-rules/
This does NOT certify online competitive 2-player matches or Jawaker scoring.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'solitaire-46'
SIZES=[(320,740),(360,800),(375,812),(390,844),(414,896),
       (560,850),(650,850),(651,850),(700,850),(768,900),
       (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def resume_after_reload(page):
    """Support both the current #game deep-link auto-resume and legacy home Resume.
    The stored state is compared before calling this helper in each test.
    """
    resume=page.locator('[data-action="resume"]').first
    if resume.count():
        resume.click()
    else:
        assert page.evaluate('location.hash')=='#game', 'Saved game did not restore its URL'
        assert page.locator('.game-toolbar').is_visible(), 'Saved game did not restore its playable table'

def stored(page):return page.evaluate('k=>JSON.parse(localStorage.getItem(k)||"null")',KEY)
def state(page):return stored(page)['active']['state']
def verify(s):
 assert s['kind']=='solitaire'
 assert s['variant']=='jawaker-timed-practice'
 assert s['phase'] in ('play','over')
 assert s['deadlineAt']>0 and 0<=s['timeRemaining']<=240
 assert len(s['tableau'])==7 and len(s['foundations'])==4
 cards=[c['id'] for c in s['stock']]+[c['id'] for c in s['waste']]
 cards += [c['id'] for col in s['tableau'] for c in col]
 cards += [c['id'] for col in s['foundations'] for c in col]
 assert len(cards)==52 and len(set(cards))==52
def main():
 assert HTML.is_file(),'build web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'game':46,'browser':BROWSER,'sessions':[],'viewports':[],'errors':[],
         'scope':'local timed practice ONLY, not official multiplayer'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for number in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     page.clock.install()
     seed=46000+number*1117
     page.add_init_script("let __s="+str(seed)+";Math.random=()=>((__s=(Math.imul(__s,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="solitaire"]').first.click()
      page.locator('[data-action="sol-mode"]').first.click()
      page.locator('[data-new-sol-mode="timed"]').first.click()
      verify(state(page))
      assert page.locator('.sol-timer').count()==1
      assert '04:00' in page.locator('.sol-timer').inner_text()
      assert 'غير متاحة' in page.locator('.sol-mode-note').inner_text()
      if number==1:
       for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        assert page.locator('.solitaire-board').count()==1
        assert page.locator('.sol-pile').count()==7
        assert page.locator('.foundation').count()==4
        assert page.locator('[data-action="sol-draw"]').count()==1
        # Every face-up tableau card must stay inside the felt board at all
        # screen sizes; clickability alone hides the historical CSS overlap.
        metrics=page.evaluate("""()=>{
          const board=document.querySelector('.solitaire-board').getBoundingClientRect();
          const controls=document.querySelector('.sol-controls').getBoundingClientRect();
          const visible=[...document.querySelectorAll('.sol-pile .playing-card')]
            .map(c=>c.getBoundingClientRect());
          return {bottom:board.bottom,controlsTop:controls.top,
            lowestCard:Math.max(...visible.map(r=>r.bottom)),visible:visible.length};
        }""")
        assert metrics['visible']>=7,('missing face-up tableau cards',w,metrics)
        assert metrics['lowestCard']<=metrics['bottom']+1,('tableau overlaps controls',w,metrics)
        assert metrics['controlsTop']>=metrics['bottom']-2,('controls overlap board',w,metrics)
        result['viewports'].append({'width':w,'height':h,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,name in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-solitaire-'+name+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      reloads=draws=undos=0
      for action in range(16):
       if action in (6,12):
        old=json.dumps(state(page),sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==old
        resume_after_reload(page)
        reloads+=1
       if action in (4,10) and page.locator('[data-action="sol-undo"]:not([disabled])').count():
        page.locator('[data-action="sol-undo"]').first.click()
        undos+=1
       else:
        page.locator('[data-action="sol-draw"]').first.click()
        draws+=1
       verify(state(page))
       assert not errors,errors
      # Fast-forward uses the virtual browser clock, not host wall-clock waits.
      page.clock.fast_forward(241000)
      page.clock.run_for(1500)
      s=state(page);verify(s)
      assert s['phase']=='over' and s['timedOut']==True
      assert s['timeRemaining']==0 and s['winners']==[]
      assert reloads==2 and draws>=10
      assert '00:00' in page.locator('.sol-timer').inner_text()
      assert len(stored(page).get('records',[]))==1,'timeout must record the session once'
      frozen=json.dumps(s,sort_keys=True,ensure_ascii=False)
      # A finished match deliberately has a result surface that blocks all
      # further pointer interaction. Never force-click a post-game draw button.
      # The engine's draw/undo immutability is tested separately in Node.
      page.clock.run_for(1200)
      assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==frozen
      assert not errors,errors
      result['sessions'].append({'number':number,'completed':'TIMEOUT',
              'draws':draws,'undos':undos,'reloads':reloads,'PASS':True})
     finally:
      result['errors']+=errors
      ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['sessions'])==2 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game46 two completed 4-minute offline Solitaire sessions in '+BROWSER)
if __name__=='__main__':main()
