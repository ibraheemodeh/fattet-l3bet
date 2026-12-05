"""Game20 Leekha — actual Chromium/Edge full match Jawaker offline UI gate.
Reference: https://blog.jawaker.com/leekha-rules/
Each full 101-point game: human 3-card exchange and legal card via DOM,
computer AI timers, 36 penalty points/round, native reload and 13 widths.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SOURCE_SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
EVIDENCE=ROOT/'qa-evidence'/'leekha-20'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def store(page):
 return page.evaluate("""k=>JSON.parse(localStorage.getItem(k)||'null')""",KEY)
def state(page):
 data=store(page)
 return data['active']['state'] if data and data.get('active') else None

def points(s):
 return [sum(x['delta'][p] for x in s['history']) for p in range(4)]

def main():
 assert HTML.is_file(),'must build HTML before browser tests'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),
  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'sourceSha':SOURCE_SHA,'browser':BROWSER,'matches':[],
         'viewports':[],'pageErrors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in range(1,3):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda exc:errors.append(str(exc)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="leekha"]').first.click()
      s=state(page)
      assert s['variant']=='leekha' and s['kind']=='penalties'
      assert s['partner'] is True and s['phase']=='exchange'
      assert sorted(len(x) for x in s['hands'])==[13]*4
      assert len(set(c['id'] for h in s['hands'] for c in h))==52
      if match==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        view=page.evaluate("""()=>({
         inner:innerWidth,
         page:document.documentElement.scrollWidth,
         hand:document.querySelectorAll('.more-cards [data-card],.more-cards [data-more-card]').length,
         score:document.querySelectorAll('.scoreboard .individual-scores b').length
        })""")
        assert view['page']-view['inner']<=2,('Leekha horizontal overflow',w,view)
        assert view['hand']==13 and view['score']==4,('Leekha hand/score render',w,view)
        hint_gap=page.evaluate("""()=>{
          const felt=document.querySelector('.more-felt');
          const hint=document.querySelector('.penalty-exchange-hint');
          return felt&&hint?hint.getBoundingClientRect().top-felt.getBoundingClientRect().bottom:-1;
        }""")
        assert hint_gap>=12,('exchange prompt must be separated from table',w,hint_gap)
        if w in (320,390,1366):
         royal=page.evaluate("""()=>{
           const host=document.querySelector('.more-cards');
           if(!host)return null;
           const c=document.createElement('button');
           c.className='playing-card card-royal red';
           c.disabled=true;
           c.innerHTML='<span class="card-corner">Q<i>♥</i></span><b><span class="royal-face"><span class="royal-crown">♛</span><strong>Q</strong><span class="royal-suit">♥</span></span></b><span class="card-corner bottom">Q<i>♥</i></span>';
           host.appendChild(c);
           const rect=el=>el.getBoundingClientRect();
           const center=rect(c.querySelector('.royal-face>strong'));
           const top=rect(c.querySelector('.card-corner'));
           const bottom=rect(c.querySelector('.card-corner.bottom'));
           const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
           const result={centerWidth:center.width,topOverlap:overlap(center,top),bottomOverlap:overlap(center,bottom),crownDisplay:getComputedStyle(c.querySelector('.royal-crown')).display,bottomDisplay:getComputedStyle(c.querySelector('.card-corner.bottom')).display};
           c.remove();
           return result;
         }""")
         assert royal and royal['centerWidth']>=10,('royal center rank unreadable',w,royal)
         assert not royal['topOverlap'] and not royal['bottomOverlap'],('royal rank overlaps corners',w,royal)
         assert royal['crownDisplay']=='none',('compact royal crown crowds rank',w,royal)
         if w<=650:assert royal['bottomDisplay']=='none',('compact face must not duplicate bottom rank',w,royal)
        result['viewports'].append({'width':w,'pass':True})
       page.set_viewport_size({'width':1366,'height':900})
       EVIDENCE.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(EVIDENCE/('leekha-%s-desktop.png'%BROWSER)),full_page=True)
      clicks=0
      seen_rounds=0
      reloads=set()
      forced=0
      for step in range(12000):
       s=state(page)
       assert s,'Leekha state lost'
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert len(s['history'])==seen_rounds+1
        assert sum(s['history'][-1]['delta'])==36
        assert s['scores']==points(s)
        seen_rounds+=1
        page.locator('[data-action="next-round"]').first.click()
        clicks+=1
        continue
       if s['phase']=='collect':
        page.clock.fast_forward(1600)
        continue
       if s['turn']!=0:
        page.clock.fast_forward(1600)
        continue
       if s['phase'] in ('exchange','play') and s['phase'] not in reloads:
        original=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==original
        resume_saved_game(page)
        reloads.add(s['phase'])
        s=state(page)
       own={c['id'] for c in s['hands'][0]}
       if s['phase']=='exchange':
        choices=[c['id'] for c in sorted(s['hands'][0],key=lambda c:-c['r'])[:3]]
        assert len(choices)==3
        for cardid in choices:
         page.locator('[data-more-card="%s"]'%cardid).first.click()
         clicks+=1
        button=page.locator('[data-more-action="exchange"]').first
        assert not button.is_disabled(),'Leekha selected three legal exchange cards'
        button.click()
        clicks+=1
       elif s['phase']=='play':
        shown=set(page.locator('.more-cards [data-card]').evaluate_all(
         'n=>n.map(c=>c.dataset.card)'))
        assert shown<=own,'No opponent cards exposed'
        legal=page.locator('.more-cards [data-card]:not([disabled])')
        assert legal.count()>0,'No legal player card'
        if s['trick'] and not any(c['s']==s['trick'][0]['card']['s'] for c in s['hands'][0]):
         must={c['id'] for c in s['hands'][0] if c['id'] in ('S12','D10')}
         if must:
          shown_legal=set(legal.evaluate_all('n=>n.map(c=>c.dataset.card)'))
          assert shown_legal==must,('mandatory telliykh',shown_legal,must)
          forced+=1
        legal.first.click()
        clicks+=1
       else:raise AssertionError('Unexpected human phase '+s['phase'])
       assert not errors,errors
      else:raise AssertionError('Leekha real browser match stalled')
      s=state(page)
      assert s['phase']=='over'
      assert len(s['history'])==seen_rounds+1
      assert sum(s['history'][-1]['delta'])==36
      assert s['scores']==points(s)
      assert any(v>=101 for v in s['scores'])
      triggers=[t for t in (0,1) if s['scores'][t]>=101 or s['scores'][t+2]>=101]
      if len(triggers)==1:
       t=1-triggers[0];expected=[t,t+2]
      else:
       team=[s['scores'][0]+s['scores'][2],s['scores'][1]+s['scores'][3]]
       expected=[p for p in range(4) if team[p%2]==min(team)]
      assert s['winners']==expected
      assert len(store(page).get('records',[]))==1
      assert clicks>80 and len(reloads)==2 and not errors
      result['matches'].append({'number':match,'rounds':len(s['history']),
        'scores':s['scores'],'humanClicks':clicks,'nativeReload':sorted(reloads),
        'telliykh':forced,'pass':True})
     finally:
      result['pageErrors']+=errors
      context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['matches'])==2 and len(result['viewports'])==13
 assert not result['pageErrors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game20 Leekha: 2 complete real browser games, exchange/telliykh, 13 widths and native reload')
if __name__=='__main__':main()
