#!/usr/bin/env python3
"""Exact preview: each opponent's 13 anonymous card backs must be visible and NEVER under their nameplate."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

html=Path("preview/Tarneeb-Cardbacks-By-Player-20261209.html").read_text(encoding="utf8")
assert '<script src=' not in html and '<link rel="stylesheet"' not in html
out=Path("artifacts/game01-live-backs-by-seat")
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True)
 try:
  for width,height in [(320,700),(390,844),(768,900),(1366,768)]:
   page=browser.new_page(viewport={"width":width,"height":height})
   errors=[]
   page.on("pageerror",lambda e: errors.append(str(e)))
   response=page.goto("https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Cardbacks-By-Player-20261209.html",wait_until="domcontentloaded",timeout=45000)
   assert response is not None and response.status==200, f"Published preview HTTP {response.status if response else None}"
   page.locator('body[data-active-game="tarneeb"]').wait_for(timeout=12000)
   assert page.locator(".felt-table>.player").count()==4
   assert page.locator(".hand [data-card]").count()==13
   assert page.locator(".approved-turn-arc").count()==1
   assert page.locator(".approved-six-score-panel").count()==1
   assert page.locator(".trix-empty-last-trick, .last-trick-panel").count()==1
   for theme in ('1','2'):
    page.locator('[data-action="room-themes"]').click()
    page.locator(f'.room-theme-option[data-room-theme="{theme}"]').click()
    page.locator(f'body[data-room-theme="{theme}"]').wait_for()
    result=page.evaluate("""() => {
      const rect=(e)=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height};};
      const intersection=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
      const fans=[1,2,3].map(p=>{
        const root=document.querySelector('[data-fan-seat="'+p+'"]');
        const name=document.querySelector('.felt-table>.player-'+p);
        const cards=[...root.querySelectorAll('.mobile-fan-card')];
        const fr=rect(root),pr=rect(name);
        const details=cards.map(e=>{const b=rect(e);const cs=getComputedStyle(e);return {x:b.left,y:b.top,width:b.width,height:b.height,overlap:intersection(b,pr),visible:cs.visibility==='visible'&&cs.display!=='none'&&parseFloat(cs.opacity)>0.8}});
        return {seat:p,actualCards:cards.length,publicCount:+root.dataset.fanCount,fr,player:pr,overlaps:details.filter(x=>x.overlap>4),hidden:details.filter(x=>!x.visible),minX:Math.min(...details.map(x=>x.x)),maxRight:Math.max(...details.map(x=>x.x+x.width)),cardExamples:details.slice(0,2)};
      });
      const ring=document.querySelector('.approved-turn-arc'),animation=ring.getAnimations()[0];
      animation.pause();const duration=animation.effect.getTiming().duration,offsets=[];
      for(const t of [0,1000,10000,20000,30000]){animation.currentTime=Math.min(t,duration);offsets.push(parseFloat(getComputedStyle(ring).strokeDashoffset));}
      return {theme:document.body.dataset.roomTheme,fans,duration,offsets,table:rect(document.querySelector('.felt-table'))};
    }""")
    controls=page.evaluate("""() => {
      const rect=e=>e.getBoundingClientRect();
      const area=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
      const cards=[...document.querySelectorAll('[data-fan-seat] .mobile-fan-card')];
      return [...document.querySelectorAll('.center-panel button')].flatMap(b=>{
        const intersections=cards.filter(c=>area(rect(c),rect(b))>4);
        return intersections.length?[{label:b.textContent.trim(),count:intersections.length,bbox:rect(b).toJSON()}]:[];
      });
    }""")
    print(json.dumps({"viewport":width,"theme":theme,"controlOverlaps":controls,**result},ensure_ascii=False))
    assert all(x['actualCards']==13 and x['publicCount']==13 for x in result['fans']),"Opponent backs missing or wrong count"
    assert not any(x['overlaps'] for x in result['fans']),"Some player nameplates cover their cards"
    # Every stack must read as belonging to the adjacent name, not a floating row elsewhere.
    for fan in result['fans']:
      player=fan['player']
      player_middle=(player['left']+player['right'])/2
      backs_middle=(fan['minX']+fan['maxRight'])/2
      offset=abs(player_middle-backs_middle)
      vgap=player['top']-fan['fr']['bottom']
      assert offset<=12,f"Opposing cards do not align with seat {fan['seat']} at {width}px (dx={offset})"
      assert 0<=vgap<=35,f"Card backs do not sit adjacent to seat {fan['seat']} at {width}px (gap={vgap})"
      assert fan['minX']>=-1 and fan['maxRight']<=width+1,f"Cards overflow viewport {width}"

    assert not controls,'Opponent card backs overlap bidding buttons: '+repr(controls)
    assert not any(x['hidden'] for x in result['fans']),"Some card backs invisible"
    assert 29000<=result["duration"]<=30000
    assert all(result["offsets"][i]<result["offsets"][i+1] for i in range(4))
    assert not errors, errors
    page.screenshot(path=str(out/f"game01-backs-{width}-theme{theme}.png"),full_page=True)
    print(f"PASS {width}px, theme {theme}: 3 fans centered over their own seats, no bid/name overlap, ring drains 30s.")
   page.close()
 finally:browser.close()
