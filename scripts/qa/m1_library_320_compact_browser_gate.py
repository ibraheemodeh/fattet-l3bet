"""Check the Arabic game library in the built offline HTML in Chromium and Edge.
Cover catalog layout, direct navigation, search, filters, favorites and resume.
"""
import http.server
import json
import os
import pathlib
import socketserver
import subprocess
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'library-320-compact'
VIEWPORTS=[(320,740),(360,800),(390,844),(560,844),(768,900),(1024,900),(1366,900)]
CATALOG=json.loads(subprocess.check_output(
 ['node','-e','console.log(JSON.stringify(require("./src/catalog.js")))'],cwd=ROOT,text=True))

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def check_library_actions(page,url):
 page.goto('about:blank')
 page.goto(url+'#library')
 search=page.get_by_role('searchbox',name='البحث عن لعبة')
 grid=page.locator('#library-results')
 clear=page.get_by_role('button',name='مسح البحث')

 def ids():
  return grid.locator('[data-launch]').evaluate_all('(cards)=>cards.map(card=>card.dataset.launch)')

 for query,expected in (
  ('400',['400']),('٤٠٠',['400']),('۴۰۰',['400']),
  ('طرنيب    41',['syrian']),('UNO+',['oono-plus']),
  ('الباصرة',['basra']),('تركس كومبلكس شراكة',['trix-complex-partner'])
 ):
  search.fill(query)
  assert ids()==expected,(query,ids())
  assert page.locator('#library-count').inner_text()=='١ لعبة'
  assert search.evaluate('(input)=>input===document.activeElement')
 search.fill('not-in-catalog')
 assert not ids() and grid.get_by_role('heading',name='ما لقينا لعبة مطابقة').is_visible()
 clear.click()
 assert len(ids())==50 and search.input_value()=='' and not clear.is_visible()

 for category in ('ورق','طاولة','فردي'):
  choice=page.locator(f'[data-filter="{category}"]')
  choice.focus()
  choice.press('Enter')
  assert choice.get_attribute('aria-pressed')=='true'
  assert ids()==[game['id'] for game in CATALOG if game['category']==category]
 page.locator('[data-filter="favorites"]').click()
 assert not ids() and grid.get_by_role('heading',name='المفضّلة فاضية').is_visible()
 grid.get_by_role('button',name='عرض كل الألعاب').click()
 search.fill('400')
 favorite=page.locator('[data-favorite="400"]')
 favorite.click()
 assert favorite.get_attribute('aria-pressed')=='true'
 page.reload()
 page.locator('[data-filter="favorites"]').click()
 assert ids()==['400'] and favorite.get_attribute('aria-pressed')=='true'
 favorite.click()
 assert not ids()
 assert page.locator('[data-filter="favorites"]').evaluate('(button)=>button===document.activeElement')

 grid.get_by_role('button',name='عرض كل الألعاب').click()
 search.fill('٤٠٠')
 game=grid.get_by_role('button',name='العب ٤٠٠')
 game.focus()
 game.press('Enter')
 assert page.locator('body').get_attribute('data-active-game')=='400'
 assert page.evaluate('location.hash')=='#game'
 page.reload(wait_until='domcontentloaded')
 page.locator('body[data-page="game"]').wait_for()
 assert page.locator('body').get_attribute('data-active-game')=='400', 'game route should survive reload'
 page.goto(url+'#library')
 page.locator('body[data-page="library"]').wait_for()
 page.get_by_role('button',name='كمّل ٤٠٠ استئناف').click()
 assert page.locator('body').get_attribute('data-active-game')=='400'

def main():
 assert HTML.is_file(),'Build offline HTML with npm run build:web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 OUT.mkdir(parents=True,exist_ok=True)
 report=[]
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
            else pw.chromium.launch(headless=True))
   try:
    for width,height in VIEWPORTS:
     context=browser.new_context(viewport={'width':width,'height':height},locale='ar',reduced_motion='reduce')
     page=context.new_page();errors=[]
     page.set_default_timeout(8000)
     page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      assert page.locator('body').get_attribute('data-page')=='library'
      result=page.evaluate("""()=>{
        const items=[...document.querySelectorAll('.game-grid .game-card')];
        const inside=(r,b)=>r.left>=b.left-.5&&r.right<=b.right+.5
          &&r.top>=b.top-.5&&r.bottom<=b.bottom+.5;
        const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1
          &&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
        const target=e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44
          &&r.left>=-.5&&r.right<=innerWidth+.5};
        return {
          cards:items.map(el=>{
            const r=el.getBoundingClientRect(),h=el.querySelector('h3'),
                  hr=h.getBoundingClientRect(),body=el.querySelector('.game-card-body'),
                  art=el.querySelector('.game-art'),favorite=el.parentElement.querySelector('[data-favorite]'),
                  br=body.getBoundingClientRect(),ar=art.getBoundingClientRect(),fr=favorite.getBoundingClientRect();
            return {id:el.dataset.launch,name:h.innerText,aria:el.getAttribute('aria-label'),
              x:r.x,y:r.y,w:r.width,h:r.height,textWidth:hr.width,
              titleScroll:h.scrollWidth,titleClient:h.clientWidth,
              artworkFits:inside(ar,r)&&!overlap(ar,br)&&ar.width>=75&&ar.height>=75
                &&!art.classList.contains('art-card')&&getComputedStyle(art).overflow==='hidden',
              favoriteFits:inside(fr,ar)&&target(favorite),
              titleFits:inside(hr,br)&&h.scrollWidth<=h.clientWidth+1,
              artX:ar.x,bodyX:br.x,bodyWidth:br.width};
          }),
          overflow:document.documentElement.scrollWidth-innerWidth,
          filtersFit:[...document.querySelectorAll('[data-filter]')].every(target),
          heroEmbedded:getComputedStyle(document.querySelector('.library-intro'))
            .getPropertyValue('--library-banner').includes('data:image/webp;base64,')
        };
      }""")
      cards=result['cards'];assert len(cards)==50,(width,len(cards))
      assert len(set(c['id'] for c in cards))==50,(width,'duplicate game IDs')
      assert all(c['name'].strip() and c['aria'] and c['id'] for c in cards),(
       width,'game names/accessible names missing')
      assert result['overflow']<=2,(width,'page horizontal overflow',result['overflow'])
      assert result['filtersFit'] and result['heroEmbedded'],(width,'filter targets or offline artwork')
      clipped=[c for c in cards if not(c['titleFits'] and c['artworkFits'] and c['favoriteFits'])]
      assert not clipped,(width,'artwork, title or favorite leaks outside its region',clipped[:4])
      if width<=360:
       assert all(c['w']>=width*.78 and c['textWidth']>=width*.4 and c['h']>=88 for c in cards),(
        width,'compact cards or names still too narrow',cards[:4])
       assert all(cards[i]['y']>cards[i-1]['y']+60 for i in range(1,50)),(
        width,'mobile rows still overlap or use two columns')
       assert all(c['titleScroll']<=c['titleClient']+2 for c in cards),(
        width,'Arabic title clipped internally')
       assert all(c['bodyX']+c['bodyWidth']<=c['artX']+2 for c in cards),(
        width,'thumbnail overlaps the Arabic text region',cards[:4])
      else:
       assert abs(cards[0]['y']-cards[1]['y'])<=3 and abs(cards[0]['x']-cards[1]['x'])>25,(
        width,'normal two/multi column layout accidentally changed')
      if width in (320,390,1366):
       page.screenshot(path=str(OUT/(f'library-{BROWSER}-{width}.png')),
                       animations='disabled')
      # Both first and final catalog tiles must launch an actual playable game.
      for card in (cards[0],cards[-1]):
       page.locator('.game-grid [data-launch="'+card['id']+'"]').first.click()
       # Starting a second game while one is saved correctly asks for confirmation.
       # Exercise the confirmation rather than falsely expecting instant replacement.
       confirm=page.locator('[data-new-game="'+card['id']+'"]')
       if confirm.count():
        assert confirm.is_visible(),(width,'new-game confirmation is hidden')
        confirm.click()
       assert page.locator('body').get_attribute('data-active-game')==card['id'],(
        width,'library tile failed to launch',card['id'])
       assert page.locator('.play-surface').count()==1,(
        width,'launched game has no play surface',card['id'])
       page.locator('.game-toolbar > [data-page="home"]').click()
       page.locator('[data-page="library"]').first.click()
      if width in (320,1366):
       page.evaluate('localStorage.clear()')
       page.reload()
       check_library_actions(page,url)
      assert not errors,(width,errors)
      report.append({'width':width,'count':len(cards),
        'firstCardWidth':round(cards[0]['w'],1),'firstTextWidth':round(cards[0]['textWidth'],1),
        'columns':'one-compact' if width<=360 else 'normal','PASS':True})
     finally:context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(report)==len(VIEWPORTS),report
 print(json.dumps(report,ensure_ascii=False))
 print('PASS all 50 games, seven viewports, separate artwork and text, search, filters, favorites and resume on',BROWSER)

if __name__=='__main__':main()
