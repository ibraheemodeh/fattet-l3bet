"""
Screenshot-based public-site QA for ALL 50 games.
Creates 50 desktop + 50 mobile game screenshots and two library screenshots.
Checks real original website DOM, mounted play surface, saved game ID, runtime
errors, and document-level horizontal overflow. This is not human UX signoff.
"""
import json
import os
import pathlib
import subprocess
import traceback
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'qa-evidence' / 'public-visual-50'
SITE = os.environ.get('PAGES_URL', 'https://ibraheemodeh.github.io/fattet-l3bet/')
SOURCE = os.environ.get('GITHUB_SHA', 'LOCAL')
CATALOG = json.loads(subprocess.check_output(
    ['node', '-e',
     'console.log(JSON.stringify(require("./src/catalog.js").map(g=>({id:g.id,name:g.name}))))'],
    cwd=str(ROOT), text=True
))
SIZES = [('desktop', 1366, 900), ('mobile', 390, 844)]


def reset_capture_origin(page):
    """Prevent stale scroll/focus from shifting the sticky sidebar in full-page screenshots."""
    page.evaluate("""()=>{
      document.activeElement?.blur?.();
      window.scrollTo(0, 0);
      document.documentElement.scrollTop=0;
      document.body.scrollTop=0;
    }""")
    page.wait_for_timeout(120)


def inspect(page):
    return page.evaluate("""()=>{
      const all=JSON.parse(localStorage.getItem('fattet-l3bet-v1')||'null');
      const el=document.documentElement;
      const play=document.querySelector('.play-surface');
      const nav=document.querySelector('.sidebar')?.getBoundingClientRect();
      const title=document.querySelector('.topbar h1')?.getBoundingClientRect();
      const overlap=(a,b)=>!!a&&!!b&&Math.min(a.right,b.right)>Math.max(a.left,b.left)
                                   &&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
      return {
        title:document.title,
        activeId:all?.active?.id??null,
        width:window.innerWidth,
        scrollWidth:el.scrollWidth,
        overflow:Math.max(0,el.scrollWidth-window.innerWidth),
        mounted:!!play,
        playVisible:!!play&&!!(play.offsetWidth||play.offsetHeight||play.getClientRects().length),
        bodyHeight:el.scrollHeight,
        scrollY:window.scrollY,
        navTop:nav?.top??null,
        headingOverlapsNav:overlap(nav,title)
      };
    }""")


def main():
    assert len(CATALOG)==50 and len({x['id'] for x in CATALOG})==50
    OUT.mkdir(parents=True, exist_ok=True)
    result={'url': SITE,'sourceSha': SOURCE,'gameCount':len(CATALOG),
            'screenshots':[],'issues':[],'games':[]}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        try:
            ctx=browser.new_context(viewport={'width':1366,'height':900},
                                    device_scale_factor=1,
                                    locale='ar',reduced_motion='reduce')
            page=ctx.new_page()
            page.set_default_timeout(14000)
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            try:
                page.goto(SITE,wait_until='domcontentloaded')
                page.locator('[data-page="library"]').first.click()
                for name,w,h in SIZES:
                    page.set_viewport_size({'width':w,'height':h})
                    reset_capture_origin(page)
                    page.screenshot(path=str(OUT/('00-library-'+name+'.png')),
                                    full_page=True,animations='disabled')
                    result['screenshots'].append('00-library-'+name+'.png')
                for index,game in enumerate(CATALOG,1):
                    gamename=game['id']
                    start_errors=len(errors)
                    try:
                        page.set_viewport_size({'width':1366,'height':900})
                        page.goto(SITE,wait_until='domcontentloaded')
                        page.evaluate('localStorage.clear()')
                        page.reload(wait_until='domcontentloaded')
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="'+gamename+'"]').first.click()
                        page.locator('.play-surface').first.wait_for(state='visible')
                        row={'number':index,'id':gamename,'name':game['name'],
                             'viewports':[],'errors':[]}
                        for name,w,h in SIZES:
                            page.set_viewport_size({'width':w,'height':h})
                            reset_capture_origin(page)
                            st=inspect(page)
                            assert st['activeId']==gamename,(
                                'wrong persisted game',gamename,st['activeId'])
                            assert st['mounted'] and st['playVisible'],(
                                'play surface hidden',gamename,name)
                            assert st['width']==w,('unexpected viewport',gamename,name)
                            assert abs(st['scrollY'])<=1,('capture did not start at page top',gamename,name,st)
                            if name=='mobile':
                                assert st['navTop'] is not None and abs(st['navTop'])<=2,(
                                    'mobile sticky navigation displaced before screenshot',gamename,st)
                                assert not st['headingOverlapsNav'],(
                                    'mobile navigation covers game title',gamename,st)
                            file=f'{index:02d}-{gamename}-{name}.png'
                            page.screenshot(path=str(OUT/file),full_page=True,
                                            animations='disabled')
                            result['screenshots'].append(file)
                            row['viewports'].append({'view':name,'width':w,
                                'height':h,'overflow':st['overflow'],
                                'bodyHeight':st['bodyHeight'],
                                'scrollY':st['scrollY'],
                                'navTop':st['navTop'],
                                'headingOverlapsNav':st['headingOverlapsNav']})
                            if st['overflow']>2:
                                result['issues'].append({'game':gamename,
                                    'viewport':name,'type':'horizontal-overflow',
                                    'pixels':st['overflow']})
                        if errors[start_errors:]:
                            row['errors']=errors[start_errors:]
                            result['issues'].append({'game':gamename,'type':'javascript-error',
                                'details':row['errors']})
                        result['games'].append(row)
                        print('VISUAL',index,'/',50,gamename,
                            [x['overflow'] for x in row['viewports']],flush=True)
                    except Exception as exc:
                        result['issues'].append({'game':gamename,'type':'exception',
                            'details':str(exc)})
                        print('VISUAL ISSUE',index,gamename,str(exc),flush=True)
                        try:
                            page.screenshot(path=str(OUT/f'{index:02d}-{gamename}-ERROR.png'),
                                            full_page=True,animations='disabled')
                        except Exception:
                            pass
                assert len(result['screenshots'])>=2
            finally:
                ctx.close()
        finally:
            browser.close()
    (OUT/'summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),
                                     encoding='utf-8')
    print('Visual audit:',len(result['games']),'mounted games,',
          len(result['screenshots']),'screenshots,',len(result['issues']),'issues')
    if result['issues']:
        print(json.dumps(result['issues'],ensure_ascii=False,indent=2))
        raise AssertionError('Public visual QA found issues; review screenshot artifact')
    assert len(result['games'])==50 and len(result['screenshots'])==102
    print('PASS all 50 public-game screens + catalog on desktop/mobile, zero JS errors/overflow')


if __name__=='__main__':
    main()
