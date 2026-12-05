"""Game48: replay ONE entire original shuffled Spider deal with real browser clicks.

The opening stock/tableau is produced by the unmodified engine using PRNG seed
111; every move is produced using ONLY face-up information and checked against
an independent face-down-masked policy. No state is pre-solved or seeded with
foundations. This proves a reproducible example, NOT the general win rate.
"""
import http.server,json,os,pathlib,socketserver,subprocess,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'spider-48'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def record(page):return page.evaluate('key=>JSON.parse(localStorage.getItem(key)||"null")',KEY)
def state(page):return record(page)['active']['state']
def validate(s):
 assert s['kind']=='spider' and s['variant']=='jawaker-timed-practice'
 cards=s['stock']+sum(s['tableau'],[])+sum(s['completed'],[])
 assert len(cards)==104 and len({c['id'] for c in cards})==104
 assert s['timeRemaining']>0 and not s.get('timedOut',False)
def run():
 assert HTML.is_file(),'npm run build:web is mandatory'
 proc=subprocess.run(['node','scripts/qa/game48_spider_visible_replay.cjs','111'],
  cwd=ROOT,text=True,capture_output=True,check=True)
 path=json.loads(proc.stdout)
 assert path['completed']==8 and path['winners']==[0],path
 assert path['moves']==498 and path['draws']==5 and path['checked']==503
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 errors=[]
 report={'game':48,'browser':BROWSER,'seed':111,'moves':0,'deals':0,
  'scope':'one original shuffled full game; visible-only offline QA policy; not a win-rate or official Jawaker solver'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
    page=ctx.new_page()
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(url,wait_until='domcontentloaded')
    page.locator('[data-page="library"]').first.click()
    page.locator('[data-launch="spider"]').first.click()
    page.locator('[data-action="spider-mode"]').click()
    # Seed EXACTLY at the start of the selected timed deal, not at page init,
    # so theme / library / previous untimed shuffle cannot consume RNG draws.
    page.evaluate("""()=>{
       let seed=111;
       Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    }""")
    page.locator('[data-new-spider-mode="timed"]').click()
    s=state(page);validate(s)
    assert len(s['stock'])==50 and len(s['completed'])==0 and s['moves']==0
    opening='|'.join(c['id'] for c in s['stock']+sum(s['tableau'],[]))
    assert opening==path['initial'],'original random deal differs from Node replay'
    for step,action in enumerate(path['actions']):
     if step==260:
      before=state(page)
      page.reload(wait_until='domcontentloaded')
      resume_saved_game(page)
      assert state(page)==before,'saved match changed after real browser reload'
     if action['type']=='draw':
      page.locator('[data-action="spider-draw"]:not([disabled])').click(timeout=12000)
      report['deals']+=1
     else:
      src=action['from'];index=action['index'];to=action['to']
      start='[data-spider-column="%d"][data-spider-index="%d"]'%(src,index)
      page.locator(start).click(position={'x':8,'y':8},timeout=12000)
      current=state(page)
      targetPile=current['tableau'][to]
      if targetPile:
       target='[data-spider-column="%d"][data-spider-index="%d"]'%(to,len(targetPile)-1)
      else:target='.empty-pile[data-spider-column="%d"]'%to
      page.locator(target).click(position={'x':8,'y':8},timeout=12000)
      report['moves']+=1
     if (step+1)%50==0 or step+1==len(path['actions']):
      now=state(page);validate(now)
      assert now['moves']==step+1,('UI move not applied',step,action,now['moves'])
      print('game48 real browser progress',BROWSER,step+1,'/',len(path['actions']),flush=True)
    done=state(page);validate(done)
    assert done['phase']=='over' and done['winners']==[0] and len(done['completed'])==8
    assert len(done['stock'])==0 and all(not p for p in done['tableau'])
    assert len(record(page).get('records',[]))==1
    assert page.locator('.spider-completed span.done').count()==8
    assert page.locator('.result-panel').count()==1
    OUT.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=str(OUT/(BROWSER+'-natural-seed111-won-desktop.png')),full_page=True)
    page.set_viewport_size({'width':390,'height':844})
    page.screenshot(path=str(OUT/(BROWSER+'-natural-seed111-won-mobile.png')),full_page=True)
    assert not errors,errors
    report.update({'remainingSeconds':done['timeRemaining'],'foundations':len(done['completed']),
       'recorded':True,'PASS':True})
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert report['moves']==498 and report['deals']==5 and report['PASS']
 print(json.dumps(report,ensure_ascii=False))
 print('PASS Game48 one naturally shuffled complete Spider win via '+BROWSER+' physical pointer clicks')
if __name__=='__main__':run()
