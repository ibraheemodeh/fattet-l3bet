#!/usr/bin/env python3
"""Visual geometry-only regression for owner's last completed trick panel on GAME-01.
Injects a representative four-card fixture; does not change game engine or claim full-game UAT.
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path("artifacts/game01-last-trick-v2");out.mkdir(parents=True,exist_ok=True)
html=Path("dist/Fattet-L3bet.html").read_text(encoding="utf-8")
fixture="""<aside class="last-trick-panel" data-last-trick-panel role="group" aria-label="أوراق آخر لمة">
<div class="last-trick-title"><strong>آخر لمّة</strong><span class="last-trick-winner">أخذها عمر</span></div>
<div class="last-trick-cards last-trick-layout-4" data-last-trick-layout="4">
<div class="last-trick-play last-trick-seat-0" data-last-trick-seat="0"><button class="playing-card" aria-label="7 ديناري">7 ♦</button><small>إبراهيم</small></div>
<div class="last-trick-play last-trick-seat-1 last-trick-winning-seat" data-last-trick-seat="1"><button class="playing-card" aria-label="J ديناري">J ♦</button><small>عمر</small></div>
<div class="last-trick-play last-trick-seat-2" data-last-trick-seat="2"><button class="playing-card" aria-label="6 ديناري">6 ♦</button><small>ليان</small></div>
<div class="last-trick-play last-trick-seat-3" data-last-trick-seat="3"><button class="playing-card" aria-label="10 ديناري">10 ♦</button><small>سامي</small></div>
</div></aside>"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True)
 try:
  for width,height in [(320,720),(390,844),(768,900),(1366,768)]:
   page=browser.new_page(viewport={"width":width,"height":height})
   errors=[]
   page.on("pageerror",lambda err:errors.append(str(err)))
   page.set_content(html,wait_until="load")
   page.locator('[data-launch="tarneeb"]').first.click()
   page.locator('body[data-active-game="tarneeb"]').wait_for()
   page.evaluate("""html=>{const root=document.querySelector('.table-area.mobile-premium-table');
    if(!root)throw Error('table area missing');
    root.classList.add('has-last-trick'); root.insertAdjacentHTML('afterbegin',html); }""",fixture)
   for theme in [1,2]:
    if theme==2:
     page.locator('[data-action="room-themes"]').first.click()
     page.locator('[data-room-theme="2"]').first.click()
     page.locator('body[data-room-theme="2"]').wait_for()
    # Theme selection re-renders the active table; restore the same visual-only fixture.
    if page.locator('.last-trick-panel').count()==0:
     page.evaluate("""html=>{const root=document.querySelector('.table-area.mobile-premium-table');
      root.classList.add('has-last-trick');root.insertAdjacentHTML('afterbegin',html);}""",fixture)
    v=page.evaluate("""() => {
      const q=s=>document.querySelector(s);
      const rec=s=>q(s)?.getBoundingClientRect()?.toJSON();
      const panel=q('.last-trick-panel'), tiles=[0,1,2,3].map(i=>q('.last-trick-seat-'+i));
      return {panel:rec('.last-trick-panel'),score:rec('.approved-six-score-panel'),
        table:rec('.table-area.mobile-premium-table'), positions:tiles.map(t=>t?.getBoundingClientRect().toJSON()),
        cardWidths:tiles.map(t=>t?.querySelector('.playing-card')?.getBoundingClientRect().width),
        winnerBorder:getComputedStyle(q('.last-trick-winning-seat')).borderColor,
        tileBg:getComputedStyle(tiles[0]).backgroundImage,
        panelBg:getComputedStyle(panel).backgroundImage,
        marker:getComputedStyle(q('.last-trick-title strong'),'::after').content
      };
    }""")
    p=v["positions"]
    assert all(p),f"Missing seats at {width}"
    assert p[2]["y"]<p[1]["y"]<p[0]["y"],f"top/right/bottom seat order mismatch: {width}"
    assert p[3]["x"]<p[2]["x"]<p[1]["x"],f"left/top/right mismatch: {width}"
    assert v["panel"]["width"]>125 and v["panel"]["height"]>215,f"Panel too small: {width}: {v['panel']}"
    assert len(set(round(x["x"]) for x in p))==3,f"card seat compass collapsed: {width}"
    assert "٤ ورقات" in v["marker"],f"new layout marker missing: {width}"
    if v["score"]:
     assert v["score"]["right"]<=v["panel"]["left"]+4,f"score panel overlays last trick: {width}"
    page.screenshot(path=str(out/f"game01-last-trick-{width}-theme{theme}.png"),full_page=True)
    print(json.dumps({"width":width,"theme":theme,**v},ensure_ascii=False))
   assert not errors,errors
   page.close()
 finally:
  browser.close()
