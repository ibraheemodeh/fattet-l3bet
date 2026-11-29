"""Game11 Saudi Hand Partnership — actual GUI opening of 57 point groups through original buttons.
A deterministic but deck-conserving production-engine state is pinned to put
known 10/J/Q and 8/9/10 runs into the human hand. It uses actual DOM events,
the real Rummy stage/commit implementation, and native browser localStorage.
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
  const x=JSON.parse(localStorage.getItem(key));
  return x && x.active && x.active.state;
 }""",KEY)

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
    assert state(page)['partner'] is True
    assert state(page)['variant']=='hand-saudi-partner'
    assert state(page)['saudiFirstTeam'] is None
    assert page.locator('.scoreboard .score-team').count()==2
    page.evaluate("""key=>{
      const save=JSON.parse(localStorage.getItem(key));
      const s=save.active.state;
      const ids=['0-H10','0-H11','0-H12','0-D8','0-D9','0-D10'];
      const sources=[...s.hands,s.stock,s.discard];
      ids.forEach((id,i)=>{
        let origin=null,index=-1;
        for(const bucket of sources){
          const found=bucket.findIndex(c=>c.id===id);
          if(found>=0){origin=bucket;index=found;break;}
        }
        if(!origin)throw Error('Missing production deck card '+id);
        const tmp=s.hands[0][i];
        s.hands[0][i]=origin[index];origin[index]=tmp;
      });
      const all=[...s.hands.flat(),...s.stock,...s.discard];
      if(all.length!==106||new Set(all.map(c=>c.id)).size!==106)
        throw Error('Initial fixture does not conserve deck');
      s.phase='meld';s.turn=0;s.pending=[];s.melds=[];
      s.opened=Array(s.players).fill(false);s.openedTurn=Array(s.players).fill(null);
      s.added=Array(s.players).fill(false);s.mustMeld=false;s.melded=false;
      localStorage.setItem(key,JSON.stringify(save));
    }""",KEY)
    page.reload(wait_until='domcontentloaded')
    page.locator('[data-action="resume"]').first.click()
    assert state(page)['phase']=='meld'
    for group in (['0-H10','0-H11','0-H12'],['0-D8','0-D9','0-D10']):
     for id in group:
      page.locator('[data-more-card="%s"]'%id).first.click()
     button=page.locator('[data-more-action="stage"]').first
     assert not button.is_disabled(),group
     button.click()
    s=state(page)
    assert len(s['pending'])==2
    assert [g['model']['value'] for g in s['pending']]==[30,27]
    assert len(s['hands'][0])==9
    assert s['opened'][0] is False
    before=json.dumps(s,sort_keys=True,ensure_ascii=False)
    page.reload(wait_until='domcontentloaded')
    assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
    page.locator('[data-action="resume"]').first.click()
    page.locator('[data-game-choice="commit"]').first.click()
    s=state(page)
    assert s['opened'][0] is True
    assert s['saudiFirstTeam']==0 and s['saudiFirstTeamBest']==57
    assert s['threshold']==51
    assert len(s['melds'])==2
    assert not s['pending']
    assert sum(g['model']['value'] for g in s['melds'])==57
    assert len(s['hands'][0])==9
    played={c['id'] for group in s['melds'] for c in group['cards']}
    assert played==set(['0-H10','0-H11','0-H12','0-D8','0-D9','0-D10'])
    allcards=sum(s['hands'],[])+s['stock']+s['discard']+sum((g['cards'] for g in s['melds']),[])
    assert len(allcards)==106 and len(set(c['id'] for c in allcards))==106
    assert not errors,errors
    print(json.dumps({'browser':BROWSER,'real_GUI_two_groups':True,'opening':57,'saudiFirstTeam':0,'oppositeTeamRequires':58,
      'native_reload_mid_uncommitted_opening':True,'stock_integrity':106,
      'page_errors':errors},ensure_ascii=False))
    print('PASS Game11 Saudi Hand Partnership real-browser 57-point opening, staging two groups, native reload and commit')
    context.close()
   finally:
    browser.close()
 finally:
  server.shutdown();server.server_close()

if __name__=='__main__':
 main()
