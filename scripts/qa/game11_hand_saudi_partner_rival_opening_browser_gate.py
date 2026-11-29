"""Game11 Saudi Partner real-browser rival-team opening gate.
Uses a deterministic deck-conserving test fixture only for setup; actual card
selection/staging/cancel/commit is performed through production DOM controls.
Official: https://blog.jawaker.com/hand-saudi-partner-rules/
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):
  pass

def state(page):
 return page.evaluate("""key=>{
   const x=JSON.parse(localStorage.getItem(key)||'null');
   return x&&x.active&&x.active.state;
 }""",KEY)

def conserved(s):
 cards=sum(s['hands'],[])+s['stock']+s['discard']+sum((g['cards'] for g in s['melds']+s['pending']),[])
 assert len(cards)==106
 assert len(set(c['id'] for c in cards))==106

def stage(page,ids):
 for card_id in ids:
  page.locator('[data-more-card="%s"]'%card_id).first.click()
 button=page.locator('[data-more-action="stage"]').first
 assert not button.is_disabled()
 button.click()

def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/%s'%(server.server_address[1],HTML.name)
 errors=[]
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
             else pw.chromium.launch(headless=True))
   try:
    context=browser.new_context(viewport={'width':390,'height':844},locale='ar')
    page=context.new_page()
    page.clock.install()
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(url,wait_until='domcontentloaded')
    page.locator('[data-page="library"]').first.click()
    page.locator('[data-launch="hand-saudi-partner"]').first.click()
    assert state(page)['variant']=='hand-saudi-partner'
    page.evaluate("""key=>{
     const save=JSON.parse(localStorage.getItem(key)),s=save.active.state;
     const ids=['0-H10','0-H11','0-H12','0-D8','0-D9','0-D10','0-D11'];
     const sources=[...s.hands,s.stock,s.discard];
     ids.forEach((id,i)=>{
      let origin=null,index=-1;
      for(const bucket of sources){
       const found=bucket.findIndex(c=>c.id===id);
       if(found>=0){origin=bucket;index=found;break;}
      }
      if(!origin)throw Error('Missing natural card '+id);
      const prior=s.hands[0][i];s.hands[0][i]=origin[index];origin[index]=prior;
     });
     s.phase='meld';s.turn=0;s.pending=[];s.melds=[];
     s.opened=Array(s.players).fill(false);s.opened[1]=true;
     s.openedTurn=Array(s.players).fill(null);s.openedTurn[1]=-1;
     s.added=Array(s.players).fill(false);s.mustMeld=false;s.melded=false;
     s.saudiFirstTeam=1;s.saudiFirstTeamBest=57;
     s.threshold=51;
     const all=[...s.hands.flat(),...s.stock,...s.discard];
     if(all.length!==106||new Set(all.map(c=>c.id)).size!==106)
      throw Error('Fixture changed deck');
     localStorage.setItem(key,JSON.stringify(save));
    }""",KEY)
    page.reload(wait_until='domcontentloaded')
    page.locator('[data-action="resume"]').first.click()
    assert 'الافتتاح 58 نقطة' in page.locator('.rummy-top').inner_text()
    s=state(page);conserved(s)
    assert s['saudiFirstTeam']==1 and s['saudiFirstTeamBest']==57
    stage(page,['0-H10','0-H11','0-H12']) # 30
    stage(page,['0-D8','0-D9','0-D10']) # 27 => 57 < 58
    s=state(page)
    assert sum(g['model']['value'] for g in s['pending'])==57
    assert page.locator('[data-game-choice="commit"]').count()==0
    assert not s['opened'][0]
    page.locator('[data-game-choice="cancel"]').first.click()
    s=state(page);assert s['pending']==[]
    stage(page,['0-H10','0-H11','0-H12']) # 30
    stage(page,['0-D9','0-D10','0-D11']) # 29 => 59 >= 58
    s=state(page)
    assert sum(g['model']['value'] for g in s['pending'])==59
    assert page.locator('[data-game-choice="commit"]').count()==1
    before=json.dumps(s,sort_keys=True,ensure_ascii=False)
    page.reload(wait_until='domcontentloaded')
    assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
    page.locator('[data-action="resume"]').first.click()
    page.locator('[data-game-choice="commit"]').first.click()
    s=state(page);conserved(s)
    assert s['opened'][0] and s['saudiFirstTeam']==1
    assert s['saudiFirstTeamBest']==57
    assert s['threshold']==51
    assert sum(g['model']['value'] for g in s['melds'])==59
    assert not errors,errors
    print(json.dumps({'browser':BROWSER,'rival_required':58,
          'rival_57_rejected':True,'rival_59_accepted':True,
          'native_reloaded_pending_opening':True,'physical_cards':106},ensure_ascii=False))
    context.close()
   finally:
    browser.close()
 finally:
  server.shutdown();server.server_close()

if __name__=='__main__':
 main()
