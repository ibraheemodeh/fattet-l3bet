"""Game41 El Shayeb published Jawaker five-round offline acceptance.
Official Arabic https://blog.jawaker.com/shayeb-rules/
Official English https://blog.jawaker.com/en/el-shayeb-rules-en/
Two complete 5-round original HTML matches on Chromium/Edge; responsive screens and actual localStorage.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'oldmaid-41'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(page):return page.evaluate("key=>JSON.parse(localStorage.getItem(key)||'null')",KEY)
def state(page):
 d=saved(page)
 return d['active']['state'] if d and d.get('active') else None
def previous(s,p):
 a=(p+3)%4
 for _ in range(4):
  if s['hands'][a]:return a
  a=(a+3)%4
 raise AssertionError('No previous live player')
def valid(s):
 assert s and s['kind']=='oldmaid',s
 assert 1<=s['round']<=5 and len(s['hands'])==4 and len(s['scores'])==4
 assert s['phase'] in ('old-initial','old-discard','play','roundEnd','over'),s['phase']
 assert s['startTurn']==(s['dealer']+1)%4 and 0<=s['turn']<4
 assert len(s['discard'])%2==0
 cards=[c for row in s['hands'] for c in row]+s['discard']
 ids=[c['id'] for c in cards]
 assert len(ids)==49 and len(set(ids))==49,'49 cards lost or duplicated'
 assert 'H13' in ids and all(k not in ids for k in ('S13','D13','C13'))
 discardRanks={}
 for c in s['discard']:discardRanks[c['r']]=discardRanks.get(c['r'],0)+1
 assert all(n%2==0 for n in discardRanks.values()),'unpaired cards were discarded'
 if s['phase']=='play':
  assert s['source']==previous(s,s['turn']),'must draw from previous seat'
 if s['phase']=='over':
  assert s['round']==5 and len(s['history'])==5
  assert len([c for row in s['hands'] for c in row])==1
  assert next(c for row in s['hands'] for c in row)['id']=='H13'
  score=[0,0,0,0]
  for i,row in enumerate(s['history']):
   assert row['round']==i+1 and len(set(row['order']))==4
   points=[300,150,75,25]
   for idx,p in enumerate(row['order']):
    assert row['delta'][p]==points[idx]
    score[p]+=points[idx]
   assert row['scores']==score
  assert score==s['scores']
  top=max(score)
  assert s['winners']==[p for p in range(4) if score[p]==top]
def pairs_for(hand):
 pending={};out=[]
 for c in hand:
  k=c['r']
  if k in pending:
   out.extend([pending.pop(k),c['id']])
  else:pending[k]=c['id']
 return out
def main():
 assert HTML.is_file(),'build web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 results={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=41000+match*1327
     page.add_init_script("let __shySeed="+str(seed)+";Math.random=()=>((__shySeed=(Math.imul(__shySeed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="oldmaid"]').first.click()
      s=state(page);valid(s)
      assert s['round']==1 and s['phase']=='old-initial'
      assert [len(h) for h in s['hands']]==[13 if i==s['startTurn'] else 12 for i in range(4)]
      assert page.locator('.felt-table').count()==1
      if match==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        layout=page.evaluate("""()=>({
         doc:document.documentElement.scrollWidth,inner:innerWidth,
         felt:document.querySelectorAll('.felt-table').length,
         hands:document.querySelectorAll('.felt-table .player-seat').length,
         match:document.querySelectorAll('.session-status').length})""")
        assert layout['doc']-layout['inner']<=2,('El Shayeb mobile horizontal overflow',width,layout)
        assert layout['felt']==1 and layout['match']==1
        results['viewports'].append({'width':width,'height':height,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       page.set_viewport_size({'width':1366,'height':900})
       page.screenshot(path=str(OUT/(BROWSER+'-oldmaid-desktop.png')),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/(BROWSER+'-oldmaid-mobile.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=botTicks=reloads=draws=discards=roundsAdvanced=0
      for step in range(12000):
       s=state(page)
       if step%17==0:valid(s)
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert len(s['history'])==s['round']
        oldDealer=s['dealer']
        page.locator('[data-action="next-round"]').first.click()
        next=state(page)
        assert next['dealer']==(oldDealer+1)%4 and next['round']==s['round']+1
        roundsAdvanced+=1
        continue
       if s['turn']!=0:
        page.clock.fast_forward(1600);botTicks+=1
        assert not errors,errors
        continue
       if human in (4,19) and reloads<2:
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap,'native localStorage loss'
        resume_saved_game(page)
        reloads+=1;s=state(page);valid(s)
       if s['phase'] in ('old-initial','old-discard'):
        for cid in pairs_for(s['hands'][0]):
         page.locator('[data-old-card="%s"]'%cid).first.click()
        page.locator('[data-action="old-discard"]').first.click()
        discards+=1
       elif s['phase']=='play':
        assert s['source']==previous(s,0)
        assert len(s['hands'][s['source']])>=1
        page.locator('[data-old-draw="0"]').first.click()
        draws+=1
       else:raise AssertionError('Unexpected human phase '+s['phase'])
       human+=1;assert not errors,errors
      else:raise AssertionError('5-round original HTML El Shayeb game did not finish')
      s=state(page);valid(s)
      assert s['phase']=='over' and roundsAdvanced==4 and human>=15 and botTicks>=15 and reloads==2
      assert len(saved(page).get('records',[]))==1
      assert not errors,errors
      results['matches'].append({'game':match,'rounds':s['round'],'humanActions':human,'draws':draws,
       'discardActions':discards,'botTicks':botTicks,'nativeReloads':reloads,'scores':s['scores'],
       'winner':s['winners'],'losses':[r['order'][-1] for r in s['history']],'PASS':True})
     finally:results['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(results['matches'])==2 and len(results['viewports'])==13 and not results['errors']
 print(json.dumps(results,ensure_ascii=False,indent=2))
 print('PASS Game41 El Shayeb 2 original HTML five-round matches in '+BROWSER+', 13 viewports, 49 card conservation, native localStorage and no pageerrors')
if __name__=='__main__':main()
