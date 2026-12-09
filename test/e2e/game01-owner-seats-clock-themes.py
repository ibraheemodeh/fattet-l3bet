#!/usr/bin/env python3
"""Game01 owner UI diagnosis and regression. Does not modify game engine."""
import json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path('artifacts/game01-owner-visual');root.mkdir(parents=True,exist_ok=True)
html=Path('dist/Fattet-L3bet.html').read_text()
strict=os.environ.get('GAME01_STRICT')=='1'
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True)
 try:
  for width,height in [(320,700),(390,844),(768,900),(1366,768)]:
   page=browser.new_page(viewport={'width':width,'height':height})
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.set_content(html,wait_until='load')
   page.locator('[data-launch="tarneeb"]').first.click()
   page.locator('body[data-active-game="tarneeb"]').wait_for()
   assert page.locator('.felt-table>.player').count()==4
   assert page.locator('.hand [data-card]').count()==13
   def snapshot():
    return page.evaluate("""() => {
     const q=s=>document.querySelector(s);
     const style=s=>{const el=q(s);if(!el)return null;const css=getComputedStyle(el);return {background:css.backgroundImage,color:css.backgroundColor,border:css.borderColor,box:css.boxShadow,transform:css.transform,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height};};
     const rect=s=>{const el=q(s);return el?el.getBoundingClientRect().toJSON():null;};
     const arc=q('.approved-turn-arc'),animation=arc?.getAnimations?.()[0];
     const ringSample=[];
     if(animation){animation.pause(); for(const ms of [0,1000,5000,10000,20000,29000,30000]){animation.currentTime=Math.min(ms,animation.effect.getTiming().duration);ringSample.push({ms,offset:parseFloat(getComputedStyle(arc).strokeDashoffset)});} }
     return {theme:document.body.dataset.roomTheme, felt:style('.felt-table'),surface:style('.play-surface'),player:style('.felt-table>.player'),hand:style('.hand'), ring:{animationName:getComputedStyle(arc).animationName,duration:animation?.effect.getTiming().duration,ringSample},geometry:{table:rect('.felt-table'),seats:[0,1,2,3].map(p=>rect('.felt-table>.player-'+p)),hand:rect('.hand'),cards:[...document.querySelectorAll('.hand [data-card]')].map(x=>x.getBoundingClientRect().toJSON()),central:rect('.table-center')}}
    }""")
   first=snapshot()
   page.locator('[data-action="room-themes"]').first.click()
   assert page.locator('.room-theme-option').count()==2
   page.locator('[data-room-theme="2"]').first.click()
   page.locator('body[data-room-theme="2"]').wait_for()
   second=snapshot()
   page.screenshot(path=str(root/f'tarneeb-theme-2-{width}.png'),full_page=True)
   page.locator('[data-action="room-themes"]').first.click()
   page.locator('[data-room-theme="1"]').first.click()
   page.locator('body[data-room-theme="1"]').wait_for()
   third=snapshot()
   page.screenshot(path=str(root/f'tarneeb-theme-1-{width}.png'),full_page=True)
   delta={k:second[k]!=third[k] for k in ['felt','surface','player','hand']}
   ring=first['ring']['ringSample']
   offsets=[x['offset'] for x in ring]
   good=len(offsets)==7 and all(offsets[i+1]>offsets[i]+1 for i in range(len(offsets)-1))
   print(json.dumps({'viewport':width,'theme2VsTheme1':delta,'ringOffsets':ring,'ringDuration':first['ring']['duration'],'monotonicDrain':good,'theme1Geometry':third['geometry'],'runtimeErrors':errors},ensure_ascii=False))
   assert not errors,errors
   if strict:
    assert delta['felt'] or delta['surface'],f'Themes visually identical at {width}'
    assert good,f'30-second animation did not drain from t=0 at {width}: {ring}'
    assert 29500<=first['ring']['duration']<=30000
   page.close()
 finally:browser.close()
