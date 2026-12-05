"""Game48: actual user-pointer final Spider move on standalone HTML in Chromium/Edge.

Builds a deterministic, legal 7/8-foundation fixture from the engine's own
104 unique cards. This DOES NOT prove a full random Spider deal was solved.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'spider-48'
def record(page):
 return page.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(page):return record(page)['active']['state']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def near_win(page):
 return page.evaluate("""key=>{
  const data=JSON.parse(localStorage.getItem(key)),s=data.active.state;
  if(s.kind!=='spider'||s.variant!=='jawaker-timed-practice')throw Error('wrong mode');
  const cards=[...s.stock,...s.tableau.flat(),...s.completed.flat()];
  if(cards.length!==104||new Set(cards.map(c=>c.id)).size!==104)throw Error('bad source deck');
  const rank=c=>c.r===14?1:c.r, byRank=Array.from({length:14},()=>[]);
  for(const c of cards)byRank[rank(c)].push({...c,up:true});
  for(let r=1;r<=13;r++)if(byRank[r].length!==8)throw Error('bad rank '+r);
  const stacks=Array.from({length:8},(_,copy)=>
    Array.from({length:13},(_,index)=>byRank[13-index][copy]));
  s.completed=stacks.slice(0,7);
  s.tableau=[stacks[7].slice(0,12),[stacks[7][12]],...Array.from({length:8},()=>[])];
  s.stock=[];s.phase='play';s.winners=[];s.undos=[];s.moves=37;
  s.timedOut=false;s.finishedEarly=false;s.deadlineAt=Date.now()+600000;
  s.timeRemaining=600;
  localStorage.setItem(key,JSON.stringify(data));
  return {cards:cards.length,unique:new Set(cards.map(c=>c.id)).size,
          seven:s.completed.length,lastPile:s.tableau[0].map(c=>c.r),
          lastAce:s.tableau[1][0].r};
 }""",KEY)
def verify(page):
 s=state(page)
 assert s['kind']=='spider' and s['variant']=='jawaker-timed-practice'
 all_cards=s['stock']+sum(s['tableau'],[])+sum(s['completed'],[])
 assert len(all_cards)==104 and len({c['id'] for c in all_cards})==104
 assert len(s['completed'])==8
 assert all(len(p)==13 for p in s['completed'])
 assert all(not p for p in s['tableau'])
 assert s['stock']==[]
 assert s['phase']=='over' and s['winners']==[0] and not s.get('timedOut',False)
 assert 0<s['timeRemaining']<=600
 assert page.locator('.result-panel').count()==1
 assert len(record(page).get('records',[]))==1
 assert page.locator('.spider-completed span.done').count()==8
 return s
def main():
 assert HTML.is_file(),'build web before testing'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 report={'game':48,'browser':BROWSER,'scope':'browser-played final legal move from an artificial near-win fixture, NOT a solved random match',
         'finalMoves':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for attempt in (1,2):
     context=browser.new_context(viewport={'width':1366 if attempt==1 else 390,
                                                'height':850 if attempt==1 else 844},locale='ar')
     page=context.new_page();page.clock.install()
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="spider"]').first.click()
      page.locator('[data-action="spider-mode"]').click()
      page.locator('[data-new-spider-mode="timed"]').click()
      setup=near_win(page)
      assert setup['cards']==104 and setup['unique']==104 and setup['seven']==7
      assert setup['lastAce']==14 and setup['lastPile']==list(range(13,1,-1))
      page.reload(wait_until='domcontentloaded')
      resume_saved_game(page)
      assert page.locator('.spider-completed span.done').count()==7
      assert page.locator('.spider-columns .sol-pile').count()==10
      assert page.locator('[data-spider-column="1"][data-spider-index="0"]').count()==1
      # Select Ace (column 2), then the exposed 2 in column 1. All moves
      # are actual Playwright click events dispatched by the real app.
      page.locator('[data-spider-column="1"][data-spider-index="0"]').click()
      page.locator('[data-spider-column="0"][data-spider-index="11"]').click()
      s=verify(page)
      snapshot=json.dumps(s,sort_keys=True,ensure_ascii=False)
      page.clock.run_for(1100)
      assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snapshot
      assert not errors,errors
      OUT.mkdir(parents=True,exist_ok=True)
      page.screenshot(path=str(OUT/(BROWSER+'-last-move-win-'+str(attempt)+'.png')),full_page=True)
      report['finalMoves'].append({'attempt':attempt,'win':s['winners'],
        'completedFoundations':len(s['completed']),'remainingSeconds':s['timeRemaining']})
     finally:
      report['errors']+=errors;context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(report['finalMoves'])==2 and not report['errors']
 print(json.dumps(report,ensure_ascii=False))
 print('PASS Game48 actual final legal UI move yields eight completed Spider foundations on '+BROWSER)
if __name__=='__main__':main()
