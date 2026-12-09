#!/usr/bin/env python3
"""Owner's exact single-file Tarneeb preview: real Chromium across four screen sizes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path("preview/Tarneeb-Game01-30s-Themes-Seats-Review.html").read_text(encoding="utf8")
assert '<script src=' not in html and 'type="module"' not in html
assert '<link rel="stylesheet"' not in html
assert html.count("data:image/webp;base64,")==2
out=Path("artifacts/game01-owner-final-preview");out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    for width,height in [(320,700),(390,844),(768,900),(1366,768)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.set_content(html,wait_until="load")
        page.locator('body[data-active-game="tarneeb"]').wait_for(timeout=12000)
        assert page.locator(".felt-table>.player").count()==4
        assert page.locator(".hand [data-card]").count()==13
        assert page.locator(".approved-six-score-panel").count()==1
        assert page.locator(".approved-turn-arc").count()==1
        assert page.locator(".trix-empty-last-trick, .last-trick-panel").count()==1
        assert page.locator('[data-action="room-themes"]').count()==1
        assert page.locator('.approved-turn-arc').get_attribute('style').find('--tarneeb-ring-ms:')>=0
        result=page.evaluate("""() => {
          const ring=document.querySelector('.approved-turn-arc');
          const a=ring.getAnimations()[0];
          a.pause();
          const positions=[];
          for(const t of [0,1000,5000,10000,20000,30000]){
            a.currentTime=Math.min(t,a.effect.getTiming().duration);
            positions.push(parseFloat(getComputedStyle(ring).strokeDashoffset));
          }
          a.play();
          return {duration:a.effect.getTiming().duration,positions};
        }""")
        assert 29000<=result["duration"]<=30000,result
        assert len(result["positions"])==6
        assert all(result["positions"][i]<result["positions"][i+1] for i in range(5)),result
        themes=[]
        for theme in ["1","2"]:
            page.locator('[data-action="room-themes"]').click()
            page.locator(f'.room-theme-option[data-room-theme="{theme}"]').click()
            page.locator(f'body[data-room-theme="{theme}"]').wait_for(timeout=10000)
            bg=page.locator(".felt-table").evaluate("(el)=>getComputedStyle(el).backgroundImage")
            themes.append(bg)
            seats=page.locator(".felt-table>.player").evaluate_all("(els)=>els.map(e=>e.getBoundingClientRect().toJSON())")
            assert len(seats)==4
            for s in seats:
              assert s["left"]>=-0.5 and s["right"]<=width+0.5,(width,theme,s)
            assert page.locator(".hand [data-card]").count()==13
            page.screenshot(path=str(out/f"game01-{width}-theme{theme}.png"),full_page=True)
        assert themes[0]!=themes[1],f"Theme does not visually switch at {width}"
        assert not errors,errors
        print(f"PASS {width}px: four seats, 13 cards, real 30s ring, both theme skins, no runtime errors")
        page.close()
    browser.close()
