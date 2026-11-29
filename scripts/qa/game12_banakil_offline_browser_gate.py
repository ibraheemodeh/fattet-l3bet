"""Game12 Banakil real UI: solo 150 and partnership 222.
Official rules: https://blog.jawaker.com/banakil-rules/
Actual DOM clicks, 106 physical cards, independent scores, native reload,
real Chromium and Edge, 13 mobile/desktop viewport checks.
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
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
EVIDENCE=ROOT/'qa-evidence'/'game-12'

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):
  pass

def current(page):
 return page.evaluate("""key=>{
  const data=JSON.parse(localStorage.getItem(key)||'null');
  return data?.active?.state??null;
 }""",KEY)

def records(page):
 return page.evaluate("""key=>{
  const data=JSON.parse(localStorage.getItem(key)||'null');
  return data?.records||[];
 }""",KEY)

def point(c):
 return 4 if c.get('joker') else 2 if c['r']==2 else 1 if c['r']>=7 else 0.5

def conserved(s):
 allcards=sum(s['hands'],[])+s['stock']+s['discard']
 for g in s['melds']+s['pending']:
  allcards+=g['cards']
 assert len(allcards)==106,('card total',len(allcards))
 assert len(set(c['id'] for c in allcards))==106
 assert sum(bool(c.get('joker')) for c in allcards)==2
 assert sum(c['r']==2 for c in allcards)==8

def scoring(s):
 h=s['history'][-1]
 n=s['players']
 assert len(h['delta'])==n and h['scores']==s['scores']
 w=h['winner']
 if w is None:
  assert h['delta']==[0]*n
  return
 instant=(s['openedTurn'][w]==s['turnNumber'] and not s['added'][w])
 expected=[0]*n
 if instant:
  other_opened=any(s['opened'][p] for p in range(n) if p%2!=w%2)
  expected[w]=51 if other_opened else 102
 else:
  for p in range(n):
   laid=[c for g in s['melds'] if g['owner']==p for c in g['cards']]
   expected[p]=sum(map(point,laid))-sum(map(point,s['hands'][p]))
  expected[w]+=20
 assert h['delta']==expected,('independent Banakil score',expected,h['delta'])

def main():
 assert HTML.is_file(),'build web before UI test'
 class Threaded(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=Threaded(('127.0.0.1',0),
  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'sourceSha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
            else pw.chromium.launch(headless=True))
   try:
    for players in (2,4):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda exc:errors.append(str(exc)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="banakil"]').first.click()
      if players==2:
       page.locator('[data-banakil-players="2"]').first.click()
       page.locator('[data-new-banakil-players="2"]').first.click()
      s=current(page)
      assert s['variant']=='banakil' and s['kind']=='rummy'
      assert s['players']==players and s['partner']==(players==4)
      assert s['turn']==0 and s['phase']=='discardFirst'
      assert sorted(map(len,s['hands']))==[18]*(players-1)+[19]
      assert len(s['stock'])==106-18*players-1
      conserved(s)
      assert page.locator('[data-banakil-players="%d"]'%players).first.is_disabled()
      if players==2:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        v=page.evaluate("""()=>({
         scroll:document.documentElement.scrollWidth,
         inner:window.innerWidth,
         cards:document.querySelectorAll('[data-more-card]').length
        })""")
        assert v['scroll']-v['inner']<=2,('horizontal overflow',width,v)
        assert v['cards']==19,('first hand cards',width,v)
        result['viewports'].append({'width':width,'pass':True})
       page.set_viewport_size({'width':1366,'height':900})
      EVIDENCE.mkdir(parents=True,exist_ok=True)
      page.screenshot(path=str(EVIDENCE/('banakil-%d-%s-desktop.png'%(players,BROWSER))),
                      full_page=True)
      steps=0
      scoreCount=0
      reloads=set()
      humanClicks=0
      while steps<30000:
       steps+=1
       s=current(page)
       assert s,'missing game state'
       if s['phase']=='over':
        break
       if s['phase']=='roundEnd':
        if len(s['history'])>scoreCount:
         scoring(s);scoreCount=len(s['history'])
        page.locator('[data-action="next-round"]').first.click()
        humanClicks+=1
        continue
       if steps%350==0:conserved(s)
       if s['turn']==0:
        own={c['id'] for c in s['hands'][0]}
        displayed=set(page.locator('[data-more-card]').evaluate_all(
          'nodes=>nodes.map(n=>n.dataset.moreCard)'))
        assert displayed<=own,'opponent cards leaked as playable'
        if s['phase']=='draw':
         if players==2 and 'draw' not in reloads:
          snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
          page.reload(wait_until='domcontentloaded')
          assert json.dumps(current(page),sort_keys=True,ensure_ascii=False)==snap
          page.locator('[data-action="resume"]').first.click()
          reloads.add('draw')
          s=current(page)
         if s['discard'] and not s.get('opened',[False])[0] and players==2 and 'fire' not in reloads:
          page.locator('[data-game-choice="draw:discard"]').first.click()
          assert current(page)['mustMeld'] is False
          reloads.add('fire')
         else:
          page.locator('[data-game-choice="draw:stock"]').first.click()
         humanClicks+=1
        elif s['phase'] in ('meld','discardFirst'):
         if s['phase']=='meld' and 'meld' not in reloads and players==4:
          snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
          page.reload(wait_until='domcontentloaded')
          assert json.dumps(current(page),sort_keys=True,ensure_ascii=False)==snap
          page.locator('[data-action="resume"]').first.click()
          reloads.add('meld')
          s=current(page)
         chosen=s['hands'][0][-1]['id']
         page.locator('[data-more-card="%s"]'%chosen).first.click()
         btn=page.locator('[data-more-action="rummy-discard"]').first
         assert not btn.is_disabled()
         btn.click()
         humanClicks+=2
        else:raise AssertionError('Unknown human phase: '+s['phase'])
       else:
        page.clock.fast_forward(1550)
       assert not errors,errors
      else:
       raise AssertionError('Banakil real browser match stalled mode=%d phase=%s round=%d scores=%s'%(
        players,s['phase'],s['round'],s['scores']))
      s=current(page)
      assert s['phase']=='over'
      assert max([s['scores'][0]+s['scores'][2],s['scores'][1]+s['scores'][3]]
                  if players==4 else s['scores'])>=(222 if players==4 else 150)
      scoring(s)
      conserved(s)
      scores=[s['scores'][0]+s['scores'][2],s['scores'][1]+s['scores'][3]] if players==4 else s['scores']
      assert s['winners']==[i for i in range(players) if scores[i%2 if players==4 else i]==max(scores)]
      assert len(records(page))==1
      assert not errors,errors
      result['matches'].append({'players':players,'rounds':len(s['history']),
       'actions':steps,'humanClicks':humanClicks,'reloads':sorted(reloads),'pass':True})
     finally:
      result['errors']+=errors
      context.close()
   finally:
    browser.close()
 finally:
  server.shutdown();server.server_close()
 assert len(result['matches'])==2 and len(result['viewports'])==13
 assert not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game12 Banakil actual solo 150 and partner 222 score matches through browser DOM')

if __name__=='__main__':
 main()
