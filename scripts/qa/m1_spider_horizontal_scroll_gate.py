"""M1 Spider scroll discoverability and accessible keyboard navigation on phones."""
import http.server,os,pathlib,socketserver,threading,json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
BROWSER=os.getenv('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'spider-scroll-mobile'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def main():
 assert HTML.is_file(),'Build HTML first'
 OUT.mkdir(parents=True,exist_ok=True)
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 s=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{s.server_address[1]}/{HTML.name}'
 report=[]
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    context=browser.new_context(viewport={'width':320,'height':740},locale='ar',reduced_motion='reduce')
    page=context.new_page()
    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(url,wait_until='domcontentloaded')
    page.locator('[data-page="library"]').first.click()
    page.locator('[data-launch="spider"]').first.click()
    assert page.locator('body').get_attribute('data-active-game')=='spider'
    region=page.locator('.spider-scroll');hint=page.locator('.spider-scroll-hint')
    assert region.count()==1 and region.get_attribute('tabindex')=='0'
    assert region.get_attribute('role')=='region'
    assert page.locator('.spider-columns .sol-pile').count()==10
    for w,h in [(320,740),(390,844),(560,850),(1366,900)]:
     page.set_viewport_size({'width':w,'height':h})
     page.evaluate("window.scrollTo(0,0)")
     info=region.evaluate("""e=>({client:e.clientWidth,scroll:e.scrollWidth,left:e.scrollLeft,
       columns:e.querySelectorAll('.sol-pile').length,
       width:innerWidth,pageWidth:document.documentElement.scrollWidth})""")
     assert info['columns']==10
     assert info['pageWidth']<=w+2,(w,'page overflow, not just intended scroll region',info)
     if w<=650:
      assert hint.is_visible(),(w,'mobile scroll hint missing')
      assert info['scroll']>info['client']+100,(w,'no horizontal scroll available',info)
     else: assert not hint.is_visible(),(w,'desktop hint should be hidden')
     if w in (320,390,1366):
      page.screenshot(path=str(OUT/f'spider-{BROWSER}-{w}.png'),full_page=True,animations='disabled')
     if w==320:
      region.focus()
      start=region.evaluate("e=>e.scrollLeft")
      page.keyboard.press('ArrowRight')
      page.wait_for_timeout(250)
      end=region.evaluate("e=>e.scrollLeft")
      assert end>start+3,(w,'keyboard cannot move ten-column board',start,end)
      region.evaluate("e=>e.scrollLeft=e.scrollWidth")
      end2=region.evaluate("e=>e.scrollLeft")
      assert end2>end+100,(w,'user cannot reach last columns',end,end2)
      last=region.locator('.spider-columns .sol-pile').last
      box=last.bounding_box();area=region.bounding_box()
      assert box and area and box['x']>=area['x']-5 and box['x']+box['width']<=area['x']+area['width']+5,(w,'last column not reachable',box,area)
      page.screenshot(path=str(OUT/f'spider-{BROWSER}-320-last-column.png'),full_page=True,animations='disabled')
     report.append({'width':w,'scrollArea':info['client'],'totalScroll':info['scroll'],'PASS':True})
    assert not errors,errors
    context.close()
   finally:browser.close()
 finally:s.shutdown();s.server_close()
 assert len(report)==4
 print(json.dumps(report,ensure_ascii=False))
 print('PASS 10 Spider columns, mobile scroll hint, keyboard and last-column reachability in',BROWSER)
if __name__=='__main__':main()
