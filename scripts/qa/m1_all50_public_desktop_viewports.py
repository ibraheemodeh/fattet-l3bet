"""M1 live PUBLIC Pages: all 50 HTML games at required 1366x768 and 1920x1080.
Real Chromium/Edge responsive-layout smoke, 102 screenshots per browser.
Does not certify full matches, official rules or human UX signoff.
"""
import json
import os
import pathlib
import subprocess
import traceback
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
BROWSER=os.getenv('QA_BROWSER','chromium')
SITE=os.getenv('PAGES_URL','https://ibraheemodeh.github.io/fattet-l3bet/')
OUT=ROOT/'qa-evidence'/f'public-desktop-50-{BROWSER}'
CATALOG=json.loads(subprocess.check_output([
 'node','-e','console.log(JSON.stringify(require("./src/catalog.js").map(x=>({id:x.id,name:x.name}))))'
],cwd=str(ROOT),text=True))
SIZES=[('laptop',1366,768),('wide',1920,1080)]

def origin(page):
 page.evaluate("""()=>{document.activeElement?.blur?.();window.scrollTo(0,0);
    document.documentElement.scrollTop=0;document.body.scrollTop=0;}""")
 page.wait_for_timeout(120)

def inspect(page):
 return page.evaluate("""()=>{
   const g=document.documentElement, play=document.querySelector('.play-surface'),
     nav=document.querySelector('.sidebar')?.getBoundingClientRect(),
     title=document.querySelector('.topbar h1')?.getBoundingClientRect(),
     content=document.querySelector('main')?.getBoundingClientRect(),
     toolbox=document.querySelector('.game-toolbar')?.getBoundingClientRect(),
     buttons=[...document.querySelectorAll('.game-toolbar button')].filter(e=>!e.disabled).map(e=>e.getBoundingClientRect());
   const active=JSON.parse(localStorage.getItem('fattet-l3bet-v1')||'null')?.active?.id;
   const intersects=(a,b)=>!!a&&!!b&&Math.max(a.left,b.left)<Math.min(a.right,b.right)&&Math.max(a.top,b.top)<Math.min(a.bottom,b.bottom);
   return {active,screen:innerWidth,scroll:g.scrollWidth,play:!!play&&play.getBoundingClientRect().width>0&&play.getBoundingClientRect().height>0,
     title:!!title&&title.width>0,titleOverlapsNav:intersects(nav,title),
     nav:!!nav&&nav.width>0,content:!!content&&content.width>0,toolbar:!!toolbox&&toolbox.width>0,
     buttons:buttons.length,buttonOutOfWidth:buttons.filter(b=>b.left<-1||b.right>innerWidth+1).length};
 }""")

def main():
 assert len(CATALOG)==50 and len({x['id'] for x in CATALOG})==50
 OUT.mkdir(parents=True,exist_ok=True)
 report={'browser':BROWSER,'url':SITE,'qaCheckoutSha':os.getenv('GITHUB_SHA','LOCAL'),
         'viewports':SIZES,'games':[],'screenshots':[],'issues':[]}
 with sync_playwright() as p:
  browser=(p.chromium.launch(channel='msedge',headless=True)
           if BROWSER=='edge' else p.chromium.launch(headless=True))
  try:
   context=browser.new_context(viewport={'width':1366,'height':768},
                                locale='ar',device_scale_factor=1,reduced_motion='reduce')
   page=context.new_page()
   page.set_default_timeout(15000)
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   try:
    page.goto(SITE,wait_until='domcontentloaded')
    page.locator('[data-page="library"]').first.click()
    for name,w,h in SIZES:
     page.set_viewport_size({'width':w,'height':h})
     origin(page)
     filename=f'00-library-{name}.png'
     page.screenshot(path=str(OUT/filename),full_page=True,animations='disabled')
     report['screenshots'].append(filename)
    for i,g in enumerate(CATALOG,1):
     game=g['id']
     priorErrors=len(errors)
     try:
      page.set_viewport_size({'width':1366,'height':768})
      page.goto(SITE,wait_until='domcontentloaded')
      page.evaluate('localStorage.clear()')
      page.reload(wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="'+game+'"]').first.click()
      page.locator('.play-surface').first.wait_for(state='visible')
      row={'id':game,'name':g['name'],'viewports':[]}
      for name,w,h in SIZES:
       page.set_viewport_size({'width':w,'height':h})
       origin(page)
       st=inspect(page)
       assert st['active']==game,(game,name,'incorrect active game',st)
       assert st['screen']==w and st['scroll']<=w+2,(game,name,'page horizontal overflow',st)
       assert st['play'] and st['title'] and st['toolbar'],(game,name,'incomplete game UI',st)
       assert st['nav'] and not st['titleOverlapsNav'],(game,name,'navigation covers title',st)
       assert st['buttons']>=2 and st['buttonOutOfWidth']==0,(game,name,'toolbar button clipped',st)
       filename=f'{i:02d}-{game}-{name}.png'
       page.screenshot(path=str(OUT/filename),full_page=True,animations='disabled')
       report['screenshots'].append(filename)
       row['viewports'].append({'view':name,'width':w,'height':h,'PASS':True})
      assert not errors[priorErrors:],(game,'browser runtime exception',errors[priorErrors:])
      report['games'].append(row)
      print('DESKTOP VISUAL',i,'/ 50',game,'PASS x2',flush=True)
     except Exception as e:
      report['issues'].append({'game':game,'error':str(e)})
      print('DESKTOP VISUAL FAILURE',game,str(e),flush=True)
      try:page.screenshot(path=str(OUT/f'{i:02d}-{game}-ERROR.png'),full_page=True)
      except Exception: pass
   finally: context.close()
  finally: browser.close()
 (OUT/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 assert len(report['games'])==50 and len(report['screenshots'])==102 and not report['issues'],report['issues']
 print('PASS 50 live public HTML game UIs, 1366x768 + 1920x1080, 102 screenshots, 0 issues, browser',BROWSER)

if __name__=='__main__':main()
