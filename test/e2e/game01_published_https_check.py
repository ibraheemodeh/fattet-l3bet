#!/usr/bin/env python3
"""Confirm exact published public GitHub Pages owner preview, no other website."""
from pathlib import Path
from playwright.sync_api import sync_playwright
url="https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Game01-30s-Themes-Seats-Review.html"
folder=Path("artifacts/game01-public-url-verified");folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 for width,height in [(320,700),(390,844),(768,900),(1366,768)]:
  page=browser.new_page(viewport={"width":width,"height":height})
  errors=[]; page.on("pageerror",lambda e:errors.append(str(e)))
  response=page.goto(url,wait_until="domcontentloaded",timeout=45000)
  assert response is not None and response.status==200,f"HTTP {response.status if response else None}"
  page.locator('body[data-active-game="tarneeb"]').wait_for(timeout=14000)
  assert page.locator(".felt-table>.player").count()==4
  assert page.locator(".hand [data-card]").count()==13
  assert page.locator(".approved-turn-arc").count()==1
  assert page.locator(".approved-six-score-panel").count()==1
  ring=page.evaluate("""() => {const a=document.querySelector('.approved-turn-arc').getAnimations()[0];a.pause();let v=[];for(const t of [0,1000,5000,10000,20000,30000]){a.currentTime=Math.min(t,a.effect.getTiming().duration);v.push(parseFloat(getComputedStyle(document.querySelector('.approved-turn-arc')).strokeDashoffset));}return {duration:a.effect.getTiming().duration,samples:v};}""")
  assert 29000<=ring["duration"]<=30000,ring
  assert all(ring["samples"][i]<ring["samples"][i+1] for i in range(5)),ring
  themes=[]
  for theme in ("1","2"):
   page.locator('[data-action="room-themes"]').click()
   page.locator(f'.room-theme-option[data-room-theme="{theme}"]').click()
   page.locator(f'body[data-room-theme="{theme}"]').wait_for()
   bg=page.locator(".felt-table").evaluate("(e)=>getComputedStyle(e).backgroundImage")
   themes.append(bg)
   seats=page.locator(".felt-table>.player").evaluate_all("(nodes)=>nodes.map(n=>n.getBoundingClientRect().toJSON())")
   assert len(seats)==4 and all(seat["left"]>=-1 and seat["right"]<=width+1 for seat in seats),seats
   assert page.locator(".hand [data-card]").count()==13
   page.screenshot(path=str(folder/f"public-game01-{width}-theme{theme}.png"),full_page=True)
  assert themes[0]!=themes[1],f"Both themes same at {width}"
  assert not errors,errors
  print(f"PASS real public HTTP 200 {width}px: ring 30s drains from second one, seats inside screen, both themes visibly different, cards=13")
  page.close()
 browser.close()
