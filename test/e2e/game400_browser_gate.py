#!/usr/bin/env python3
"""400 offline acceptance; no server.
Usage: python test/e2e/game400_browser_gate.py dist/Fattet-L3bet.html
Install: pip install playwright; python -m playwright install chromium
Optional: CHROMIUM_BIN=/usr/bin/chromium
The app module is instrumented in memory for synchronous test scheduling only.
Game rules and distributed HTML remain unmodified.
"""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

WIDTHS=[320,360,375,376,390,414,440,560,650,651,700,768,850,1366,1920]
EVIDENCE=Path('qa-evidence/game400')
BROWSER=os.environ.get('QA_BROWSER','chromium')

def screenshot(page,name,width,height):
    page.set_viewport_size({'width':width,'height':height})
    page.screenshot(path=str(EVIDENCE / f'{BROWSER}-{name}-{width}.png'),full_page=True)

def instrument(html):
    before,tag,after=html.rpartition('</script>')
    # The accepted all-card preview added an allowlisted deep-link guard;
    # preserve a strict module-end check rather than rejecting that new ending.
    script=before.strip()
    legacy_ending=script.endswith(('render();',"start('400');",'if(approvalGame)start(approvalGame);'))
    guarded_preview=script.endswith('start(approvalGame);') and (
        'const approvalGame=' in script and 'if(approvalGame&&Catalog.some' in script)
    if not tag or not (legacy_ending or guarded_preview):
        raise AssertionError('Standalone app module terminator changed')
    return before+"\nglobalThis.__qa={get active(){return active},dispatch,Individual,clearPending(){clearTimeout(timer)}};\n"+tag+after

def new_page(browser,html,seed=12345):
    page=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.evaluate("""(seed) => {
      const m=new Map();
      Object.defineProperty(window,'localStorage',{configurable:true,value:{
        getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)
      }});
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    }""",seed)
    page.set_content(html,wait_until='load')
    page.locator('[data-page="library"]').first.click()
    page.locator('[data-launch="400"]').first.click()
    return page,errors

def run_match(page):
    return page.evaluate("""() => {
      let steps=0,rows=[],seen=0,problems=[],prior=[0,0,0,0];
      const first=__qa.active.state;
      if(first.variant!=='400'||first.randomDealer!==true)throw Error('Wrong game or dealer setting');
      if(first.turn!==(first.dealer+1)%4)throw Error('Bad opening turn');
      if(first.hands.some(h=>h.length!==13))throw Error('Not 13 cards per player');
      if(new Set(first.hands.flat().map(c=>c.id)).size!==52)throw Error('Card duplication');
      if(first.trump!=='H')throw Error('400 must always use hearts trump');
      while(__qa.active.state.phase!=='over'&&steps++<10000){
        const s=__qa.active.state;
        try {
          if(s.phase==='roundEnd'){
            const button=document.querySelector('[data-action="next-round"]');
            if(!button)throw Error('Missing next-round control');
            button.click();
          }else if(s.phase==='collect')__qa.dispatch(()=>__qa.Individual.collect(s));
          else if(s.turn!==0)__qa.dispatch(()=>__qa.Individual.bot(s));
          else if(s.phase==='bid'){
            const button=document.querySelector('[data-individual-bid="5"]');
            if(!button)throw Error('Missing human bid control');
            button.click();
          }else if(s.phase==='play'){
            const button=document.querySelector('.hand [data-card]:not([disabled])');
            if(!button)throw Error('Missing human legal card');
            button.click();
          }else throw Error('Unrecognized phase '+s.phase);
          if(__qa.active.state.history.length>seen){
            const row=__qa.active.state.history.at(-1);
            seen=__qa.active.state.history.length;
            const points=(n,pre)=>n<=4?n:n<=6?(pre>=30?n:n*2):n<=8?n*2:n===9?27:40;
            const delta=row.bids.map((n,i)=>(row.tricks[i]>=n?1:-1)*points(n,prior[i]));
            const min=prior.map(pre=>pre>=50?5:pre>=40?4:pre>=30?3:2);
            if(row.bids.some((n,i)=>n<min[i]))throw Error('Bid below dynamic minimum');
            if(row.tricks.reduce((a,b)=>a+b,0)!==13)throw Error('Not 13 tricks');
            if(delta.some((x,i)=>x!==row.delta[i]))throw Error('Independent scoring mismatch');
            const threshold=Math.max(...prior)>=50?14:Math.max(...prior)>=40?13:Math.max(...prior)>=30?12:11;
            if(row.bids.reduce((a,b)=>a+b,0)<threshold)throw Error('Below dynamic table minimum');
            prior=[...row.scores];
            rows.push({...row});
          }
        }catch(e){problems.push(e.message);break;}
      }
      const s=__qa.active.state;
      if(problems.length||s.phase!=='over')throw Error('Match incomplete '+JSON.stringify({steps,problems,phase:s.phase}));
      if(rows.length!==s.history.length)throw Error('Missing history rows');
      const qualifying=[0,1].filter(t=>[t,t+2].some(i=>s.scores[i]>=41&&s.scores[(i+2)%4]>0));
      if(qualifying.length===0)throw Error('No qualified team');
      if(qualifying.length===1&&JSON.stringify(s.winners)!==JSON.stringify([qualifying[0],qualifying[0]+2]))throw Error('Wrong winning seats');
      return {steps,rounds:rows.length,scores:s.scores,winners:s.winners,dealer:first.dealer};
    }""")

def check_widths(page):
    mobile_bids=[]
    for width in WIDTHS:
        page.set_viewport_size({'width':width,'height':max(700,width)})
        d=page.evaluate("""mobile => {
          const hand=document.querySelector('.hand');
          const cards=[...document.querySelectorAll('.hand [data-card]')];
          const rs=cards.map(x=>x.getBoundingClientRect());
          const seats=[...document.querySelectorAll('.felt-table .player')];
          const counters=[...document.querySelectorAll('.felt-table [data-seat-counter]')];
          const counterRects=counters.map(c=>c.getBoundingClientRect());
          const fits=(r,bounds)=>r.left>=bounds.left-.5&&r.right<=bounds.right+.5;
          const viewport={left:0,right:innerWidth};
          let handVisible=rs.every(r=>fits(r,viewport));
          if(mobile){
            const bounds=hand.getBoundingClientRect();
            hand.scrollLeft=0;
            const first=cards[0].getBoundingClientRect();
            hand.scrollLeft=hand.scrollWidth;
            const last=cards.at(-1).getBoundingClientRect();
            hand.scrollLeft=0;
            handVisible=fits(bounds,viewport)&&fits(first,bounds)&&fits(last,bounds);
          }
          const bids=[...document.querySelectorAll('[data-individual-bid]')].map(b=>b.getBoundingClientRect());
          const obstacles=[...seats,document.querySelector('.felt-table .table-status')];
          const hits=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1
            &&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
          return {scroll:document.documentElement.scrollWidth,cards:cards.length,
                  seats:seats.length,counters:counters.length,
                  counterLabels:counters.every(c=>!!c.getAttribute('aria-label')&&c.querySelector('strong')),
                  counterDetached:counters.every(c=>c.parentElement?.classList.contains('player')&&!c.closest('.player-details')),
                  counterVisible:counterRects.every(r=>fits(r,viewport)),
                  counterClearOfNames:counters.every((c,i)=>!hits(counterRects[i],c.parentElement.getBoundingClientRect())),
                  counterBlocksBid:bids.some(b=>counterRects.some(r=>hits(b,r))),
                  seatVisibility:seats.every(s=>fits(s.getBoundingClientRect(),viewport)),
                  handVisible,bidCount:bids.length,bidsVisible:bids.every(r=>fits(r,viewport)),
                  minBidWidth:Math.min(...bids.map(r=>r.width)),minBidHeight:Math.min(...bids.map(r=>r.height)),
                  blockedBid:bids.some(b=>obstacles.some(o=>hits(b,o.getBoundingClientRect())))};
        }""",width<=650)
        if not (d['scroll']<=width and d['cards']==13 and d['seats']==4 and d['counters']==4 and d['counterLabels'] and d['counterDetached'] and d['counterVisible'] and d['counterClearOfNames'] and not d['counterBlocksBid']):
            screenshot(page,'failed-geometry',width,max(700,width))
            raise AssertionError(f'400 seat chips at {width}: {d}')
        assert d['handVisible'], f'Unreachable cards at {width}: {d}'
        if width<=650:
            assert d['seatVisibility'] and d['bidCount']==12 and d['bidsVisible'] and not d['blockedBid'], f'Obstructed 400 bidding UI at {width}: {d}'
            assert d['minBidWidth']>=44 and d['minBidHeight']>=44, f'400 bidding targets too small at {width}: {d}'
            mobile_bids.append(width)
    return mobile_bids

def main():
    file=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Fattet-L3bet.html')
    html=instrument(file.read_text(encoding='utf8'))
    EVIDENCE.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        options={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROMIUM_BIN'):
            options['executable_path']=os.environ['CHROMIUM_BIN']
        if os.environ.get('QA_BROWSER')=='edge' and not os.environ.get('CHROMIUM_BIN'):
            options['channel']='msedge'
        browser=p.chromium.launch(**options)
        try:
            page,errors=new_page(browser,html,seed=1500)
            assert page.evaluate('__qa.active.state.turn')==0,'Human must have the opening bid'
            mobile_bids=check_widths(page)
            screenshot(page,'opening-bid',390,844)
            screenshot(page,'opening-bid',1366,900)
            page.evaluate('__qa.clearPending()')
            saved=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active")
            page.set_content(html,wait_until='load')
            assert page.locator('[data-action="resume"]').count()>0,'Missing resume button'
            page.locator('[data-action="resume"]').first.click()
            restored=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active")
            assert saved['state']==restored['state'],'Save/reload changed state'
            page.set_viewport_size({'width':320,'height':700})
            screenshot(page,'restored-opening',320,700)
            page.locator('[data-individual-bid="13"]').click()
            assert page.evaluate('__qa.active.state.bids[0]')==13,'Bid 13 did not register at 320px'
            screenshot(page,'accepted-human-bid',320,700)
            # UI fixtures: first extra hand, second extra hand when still tied, then a confirmed final draw.
            # Real 400 match scoring is separately verified by run_match().
            page.evaluate("""() => {
              const s=__qa.active.state;
              s.scores=[43,42,5,6];s.phase='roundEnd';s.tieBreakAfter=1;
              s.history=[{round:1,bids:[4,4,4,4],tricks:[4,4,3,2],
                          delta:[4,4,-4,-4],scores:[43,42,5,6]}];
              __qa.dispatch(()=>{});
            }""")
            heading=page.locator('.result-panel h2').inner_text()
            assert 'فتّة فاصلة أولى' in heading,heading
            assert 'الفتّة الفاصلة الأولى' in page.locator('.game400-decision-note').inner_text()
            assert page.evaluate('__qa.active.recorded')==False
            screenshot(page,'one-extra-hand-prompt',390,844)
            page.locator('[data-action="next-round"]').click()
            assert page.evaluate('__qa.active.state.phase')=='bid'
            assert page.evaluate('__qa.active.state.tieBreakAfter')==1
            page.evaluate("""() => {
              const s=__qa.active.state;
              // Still equal after the FIRST additional scored hand.
              s.scores=[47,46,1,2];s.phase='roundEnd';
              s.history.push({round:2,bids:[4,4,4,4],tricks:[4,4,3,2],
                              delta:[4,4,-4,-4],scores:[47,46,1,2]});
              __qa.dispatch(()=>{});
            }""")
            heading=page.locator('.result-panel h2').inner_text()
            assert 'فتّة فاصلة ثانية' in heading,heading
            assert 'استمر تعادل' in page.locator('.game400-decision-note').inner_text()
            assert page.evaluate('__qa.active.recorded')==False
            page.locator('[data-action="next-round"]').click()
            assert page.evaluate('__qa.active.state.phase')=='bid'
            page.evaluate("""() => {
              const s=__qa.active.state;
              // Still equal after the SECOND additional scored hand: confirmed draw.
              s.scores=[51,50,-3,-2];s.phase='over';s.draw=true;
              s.winners=[0,1,2,3];s.tieBreakAfter=1;
              s.history.push({round:3,bids:[4,4,4,4],tricks:[4,4,3,2],
                              delta:[4,4,-4,-4],scores:[51,50,-3,-2]});
              __qa.dispatch(()=>{});
            }""")
            heading=page.locator('.result-panel h2').inner_text()
            note=page.locator('.result-panel .game400-decision-note').inner_text()
            assert 'تعادل، انتهت المباراة' in heading,heading
            assert 'انتهت الفتّتان الفاصلتان' in note,note
            screenshot(page,'provisional-dual-qualifier',390,844)
            screenshot(page,'provisional-dual-qualifier',1366,900)
            page.locator('.game-toolbar > [data-page="home"]').click()
            page.locator('.nav-item[data-page="records"]').click()
            assert 'تعادل' in page.locator('.record .result').first.inner_text()
            assert page.locator('.game400-pending-record-note').count()==0
            # The approved final draw must appear in the draw filter, never pending.
            assert int(page.locator('[data-record-summary="pending"] dd').inner_text())==0
            assert int(page.locator('[data-record-summary="draw"] dd').inner_text())==1
            assert int(page.locator('[data-record-summary="win"] dd').inner_text())==0
            assert int(page.locator('[data-record-summary="loss"] dd').inner_text())==0
            page.locator('[data-record-filter="pending"]').click()
            assert page.locator('.records-list .record').count()==0
            page.locator('[data-record-filter="draw"]').click()
            assert page.locator('.records-list .record').count()==1
            page.locator('[data-record-filter="all"]').click()
            for width in (320,390,651,1366):
                page.set_viewport_size({'width':width,'height':844})
                assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth'), (
                    'Record summary/filter horizontal overflow at '+str(width))
            assert not errors,errors
            page.close()
            # Owner-approved 400 low-bid rule: moving dealer +1 must be
            # observable in the real offline HTML, survive a page reload,
            # and preserve the new dealer's thirteen-card hand.
            page,errors=new_page(browser,html,seed=417)
            redeal=page.evaluate("""() => {
              const s=__qa.active.state,former=s.dealer;
              for(let i=0;i<4;i++)__qa.Individual.bid(s,s.turn,2,()=>0.235);
              if(s.dealer!==(former+1)%4)throw Error('400 redeal did not rotate dealer');
              if(s.turn!==(s.dealer+1)%4)throw Error('400 redeal first bid turn is wrong');
              if(s.redeals!==1||s.phase!=='bid')throw Error('400 failed-bid redeal count or phase wrong');
              if(!s.hands[s.dealer].some(card=>card.id===s.revealed.id))throw Error('Dealer does not hold revealed card');
              if(!__qa.Individual.validSaved(s))throw Error('400 rotating-dealer state is not restorable');
              __qa.dispatch(()=>{});
              return {former,dealer:s.dealer,turn:s.turn,redeals:s.redeals,round:s.round};
            }""")
            saved=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state")
            # Navigate to Home before the simulated HTML reload. The app now
            # correctly restores the '#game' route automatically, so the old
            # assumption that a Resume button must be visible after reload
            # was wrong. Staying on #game may also advance a bot during the
            # long image-backed HTML load and falsely change the saved snapshot.
            page.evaluate("location.hash='#home'")
            page.locator('body[data-page="home"]').wait_for(state='visible')
            page.set_content(html,wait_until='load')
            assert page.locator('body').get_attribute('data-page')=='home'
            loaded=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state")
            assert saved==loaded,'Rotating-dealer state changed during HTML reload'
            page.locator('[data-action="resume"]').first.click()
            page.evaluate("__qa.clearPending()")
            restored=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state")
            assert saved==restored,'Rotating-dealer save changed after explicit Home resume'
            assert not errors,('400 redeal browser errors',redeal,errors)
            screenshot(page,'next-dealer-after-low-bids',390,844)
            page.close()
            results=[]
            for seed in [15,30,42]:
                page,errors=new_page(browser,html,seed)
                result=run_match(page)
                if seed==15:
                    screenshot(page,'completed-match',390,844)
                    screenshot(page,'completed-match',1366,900)
                assert not errors,errors
                results.append({'seed':seed,**result})
                page.close()
            # Acceptance-facing 400 totals must stay exact in both room
            # themes, including each seat's score and all detached badges.
            page,errors=new_page(browser,html,seed=4004)
            page.evaluate("""() => {
              __qa.active.state.scores=[43,42,8,-5];
              __qa.active.state.bids=[4,5,6,7];
              __qa.active.state.tricks=[4,3,5,7];
              __qa.dispatch(()=>{});
            }""")
            original=page.evaluate('JSON.stringify(__qa.active.state)')
            for theme in ('1','2'):
                if theme=='2':
                    page.locator('[data-action="room-themes"]').click()
                    page.locator('[data-room-theme="2"]').click()
                assert page.locator('body').get_attribute('data-room-theme')==theme
                assert page.evaluate('JSON.stringify(__qa.active.state)')==original, 'Theme changed game state'
                for width in (320,390,651,1366,1920):
                    page.set_viewport_size({'width':width,'height':max(844,width)})
                    sums=page.locator('[data-approved-six-scoreboard] [data-400-team-total]').all_inner_texts()
                    assert sums==['51','37'], f'400 team totals wrong at {width}, theme {theme}: {sums}'
                    seat_scores=page.locator('[data-approved-six-scoreboard] [data-400-player-score]').all_inner_texts()
                    assert seat_scores==['43','8','42','-5'], f'400 seats wrong at {width}, theme {theme}: {seat_scores}'
                    badges=page.locator('.felt-table > .player > .player-counter')
                    assert badges.count()==4, f'Seat counters missing in theme {theme}'
                    assert [badges.nth(n).get_attribute('data-met') for n in range(4)]==['true','false','false','true']
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (
                        f'400 UAT totals overflow at {width} theme {theme}')
                    assert page.locator('[data-action="room-themes"]').is_visible()
                    if width in (390,1366):
                        screenshot(page,f'uat-theme-{theme}-team-totals',width,900)
            assert not errors,('400 score/themes browser errors',errors)
            page.close()
            # One-click UAT link must launch Game03 without navigating
            # through all 50 games. Use the actual built standalone HTML file.
            direct=browser.new_page(viewport={'width':390,'height':844})
            direct_errors=[]
            direct.on('pageerror',lambda e:direct_errors.append(str(e)))
            direct.goto(file.resolve().as_uri()+'?play=400',wait_until='load')
            assert direct.locator('body').get_attribute('data-active-game')=='400', (
                'Dedicated Game03 review link failed to open 400 directly')
            assert direct.locator('.felt-table > .player').count()==4
            assert direct.locator('[data-approved-six-scoreboard] [data-400-team-total]').count()==2
            screenshot(direct,'direct-approval-link',390,844)
            assert not direct_errors,direct_errors
            direct.close()
        finally:
            browser.close()
    print(json.dumps({'browser':os.environ.get('QA_BROWSER','chromium'),'400 HTML acceptance':'PASS','responsiveWidths':len(WIDTHS),
                      'mobileBidWidths':mobile_bids,'resume':'PASS','games':results},ensure_ascii=False))

if __name__=='__main__':
    main()
