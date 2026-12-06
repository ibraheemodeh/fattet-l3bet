#!/usr/bin/env python3
"""Syrian 41 offline acceptance; no game server (Chromium and Edge).
Usage: python test/e2e/syrian41_browser_gate.py dist/Fattet-L3bet.html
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

WIDTHS=[320,360,375,390,414,560,650,651,700,768,850,1366,1920]

def instrument(html):
    # Append QA hooks inside the *last app module* rather than assuming render()
    # is the final statement. The app can legitimately add safe deep links or
    # startup steps after render(); those changes must not disable browser QA.
    before,tag,after=html.rpartition('</script>')
    module_marker='<script type="module">'
    start=before.rfind(module_marker)
    if not tag or start<0 or html.count(module_marker)!=1:
        raise AssertionError('Standalone application module not found')
    module=before[start+len(module_marker):]
    if 'function dispatch(' not in module or 'render();' not in module:
        raise AssertionError('Unexpected standalone application module')
    return before+"\nglobalThis.__qa={get active(){return active},dispatch,Individual,clearPending(){clearTimeout(timer)},startGame(id){createGame(id)}};\n"+tag+after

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
    page.locator('[data-launch="syrian"]').first.click()
    return page,errors

def save_ux_snapshot(page,label,width):
    """Collect reviewable real-browser evidence, without changing game rules."""
    folder=Path('artifacts/syrian41')
    folder.mkdir(parents=True,exist_ok=True)
    browser=os.environ.get('QA_BROWSER','chromium')
    destination=folder/f'{browser}-{label}-{width}px.png'
    page.screenshot(path=str(destination),full_page=True)
    assert destination.exists() and destination.stat().st_size>1000, f'Empty screenshot: {destination}'
    return str(destination)


def run_match(page):
    return page.evaluate("""() => {
      let steps=0,rows=[],seen=0,problems=[];
      const first=__qa.active.state;
      if(first.variant!=='syrian'||first.randomDealer!==true)throw Error('Wrong game or dealer setting');
      if(first.turn!==(first.dealer+1)%4)throw Error('Bad opening turn');
      if(first.hands.some(h=>h.length!==13))throw Error('Not 13 cards per player');
      if(new Set(first.hands.flat().map(c=>c.id)).size!==52)throw Error('Card duplication');
      if(!first.hands[first.dealer].some(c=>c.id===first.revealed.id))throw Error('Dealer reveal missing');
      const opposite={S:'C',C:'S',H:'D',D:'H'};
      if(first.trump!==opposite[first.revealed.s])throw Error('Incorrect trump');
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
            const delta=row.bids.map((n,i)=>row.tricks[i]>=n?n:-n);
            if(row.tricks.reduce((a,b)=>a+b,0)!==13)throw Error('Not 13 tricks');
            if(delta.some((x,i)=>x!==row.delta[i]))throw Error('Independent scoring mismatch');
            if(row.bids.reduce((a,b)=>a+b,0)<11)throw Error('Below-minimum round recorded');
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
    for width in WIDTHS:
        page.set_viewport_size({'width':width,'height':max(700,width)})
        d=page.evaluate("""() => {
          const cards=[...document.querySelectorAll('.hand [data-card]')];
          const rs=cards.map(x=>x.getBoundingClientRect());
          const hand=document.querySelector('.hand'),rect=hand.getBoundingClientRect();
          const mobile=innerWidth<=650;
          if(mobile)hand.scrollLeft=0;
          const first=cards[0].getBoundingClientRect();
          const start=first.left>=rect.left-1&&first.right<=rect.right+1;
          if(mobile)hand.scrollLeft=hand.scrollWidth;
          const last=cards.at(-1).getBoundingClientRect();
          const end=last.left>=rect.left-1&&last.right<=rect.right+1;
          if(mobile)hand.scrollLeft=0;
          return {scroll:document.documentElement.scrollWidth,cards:cards.length,
                  seats:document.querySelectorAll('.felt-table .player').length,
                  min:Math.round(Math.min(...rs.map(x=>x.left))),
                  max:Math.round(Math.max(...rs.map(x=>x.right))),
                  mobile,scrollable:hand.scrollWidth>hand.clientWidth+10,
                  minCardWidth:Math.round(Math.min(...rs.map(x=>x.width))),
                  firstVisible:start,lastReachable:end,
                  region:hand.getAttribute('role'),
                  label:hand.getAttribute('aria-label')};
        }""")
        assert d['scroll']<=width and d['cards']==13 and d['seats']==4, f'Viewport {width}: {d}'
        if d['mobile']:
            assert d['scrollable'] and d['region']=='region', f'Syrian hand inaccessible at {width}: {d}'
            assert d['label'] and d['minCardWidth']>=60, f'Unreadable Syrian cards at {width}: {d}'
            assert d['firstVisible'] and d['lastReachable'], f'Cannot reach all cards at {width}: {d}'
        else:
            assert d['min']>=0 and d['max']<=width, f'Clipped desktop cards at {width}: {d}'

def check_mobile_real_card_tap(browser,html):
    """The new iPhone table must still let a human play a real legal card."""
    page,errors=new_page(browser,html,seed=1763)
    page.set_viewport_size({'width':440,'height':956})
    setup=page.evaluate("""() => {
      const E=__qa.Individual,s=__qa.active.state;
      for(let i=0;i<4;i++)__qa.dispatch(()=>E.bid(s,s.turn,3));
      let steps=0;
      while(s.turn!==0&&steps++<6){
        if(s.phase==='play')__qa.dispatch(()=>E.play(s,s.turn,E.legal(s)[0]));
        else if(s.phase==='collect')__qa.dispatch(()=>E.collect(s));
        else throw Error('Unexpected phase before human mobile card tap: '+s.phase);
      }
      __qa.clearPending();
      if(s.turn!==0||s.phase!=='play')throw Error('Did not reach human legal play turn');
      return {cards:s.hands[0].length,phase:s.phase,turn:s.turn,
        legal:E.legal(s),table:!!document.querySelector('.mobile-premium-table')};
    }""")
    assert setup['table'] and setup['cards']>=12 and setup['legal'],f'Cannot play on mobile reference table: {setup}'
    playable=page.locator('.mobile-premium-table~.hand>button[data-card]:not([disabled])')
    assert playable.count()>0, f'All real player cards became disabled on mobile: {setup}'
    actual_id=playable.first.get_attribute('data-card')
    playable.first.scroll_into_view_if_needed()
    playable.first.click(timeout=5000)
    outcome=page.evaluate("""() => {
      __qa.clearPending();
      const s=__qa.active.state;
      return {remaining:s.hands[0].length,
        inTrick:s.trick.some(x=>x.p===0),phase:s.phase,
        handButtons:document.querySelectorAll('.mobile-premium-table~.hand>[data-card]').length};
    }""")
    assert outcome['remaining']==setup['cards']-1 and outcome['inTrick'],f'Actual mobile card tap not registered: {setup} => {outcome} ({actual_id})'
    assert outcome['handButtons']==outcome['remaining'],f'Hand UI did not update after tap: {outcome}'
    assert not errors,errors
    page.close()
    return {'viewport':'440x956','played':actual_id,'startCards':setup['cards'],'remainingCards':outcome['remaining']}

def check_two_room_themes(browser,html):
    """Theme choice remains purely visual at 320..1920; survives reload."""
    page,errors=new_page(browser,html,seed=1781)
    checks=[]
    for width,height in [(320,700),(390,844),(440,956),(768,960),(1024,768),(1366,864),(1920,1080)]:
        page.set_viewport_size({'width':width,'height':height})
        geometry=lambda:page.evaluate("""() => {
          const selectors=['.felt-table','.player-0','.player-1','.player-2',
             '.player-3','.hand','.game-toolbar','.table-center'];
          const boxes=selectors.map(sel=>{
            const el=document.querySelector(sel),r=el?.getBoundingClientRect();
            if(!r)throw Error('Missing theme layout element: '+sel);
            return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10);
          });
          const felt=getComputedStyle(document.querySelector('.felt-table')).backgroundImage;
          const cards=document.querySelectorAll('.hand [data-card]').length;
          return {boxes,felt,cards,scrollWidth:document.documentElement.scrollWidth,
             theme:document.body.dataset.roomTheme,game:document.body.dataset.activeGame};
        }""")
        page.evaluate("__qa.clearPending()")
        before=page.evaluate("JSON.stringify(__qa.active.state)")
        page.locator('[data-action="room-themes"]').click()
        page.locator('button[data-room-theme="1"]').click()
        page.evaluate("__qa.clearPending()")
        classic=geometry()
        if width in (390,1366):save_ux_snapshot(page,'theme1-classic-iron',width)
        page.locator('[data-action="room-themes"]').click()
        page.locator('button[data-room-theme="2"]').click()
        page.evaluate("__qa.clearPending()")
        modern=geometry()
        if width in (390,1366):save_ux_snapshot(page,'theme2-developed-gold',width)
        assert classic['theme']=='1' and modern['theme']=='2',f'Theme toggle not reflected at {width}'
        assert classic['felt']!=modern['felt'],f'Two themes have identical table paint at {width}'
        assert classic['boxes']==modern['boxes'],f'Theme choice shifted seats or hand at {width}: {classic} vs {modern}'
        assert classic['cards']==modern['cards']==13,f'Theme changed real hand at {width}'
        assert classic['scrollWidth']==modern['scrollWidth'],f'Theme changed scroll width at {width}'
        assert page.evaluate("JSON.stringify(__qa.active.state)")==before,f'Theme restarted game at {width}'
        assert page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).profile.roomTheme")=='2',f'Theme not stored at {width}'
        checks.append({'width':width,'theme1And2':'PASS','handCards':13})
    page.set_content(html,wait_until='load')
    assert page.evaluate("document.body.dataset.roomTheme")=='2','Theme 2 lost after reload'
    assert not errors,errors
    page.close()
    return checks

def check_desktop_layout_preserved(browser,html):
    """Compare exact geometry with and without the new paint-only skin.

    User explicitly approved the prior desktop arrangement. Layout coordinates
    for seats, hand, table, toolbar and main must not change at >=651 CSS px.
    """
    begin=html.find('/* Shared visual materials v1:')
    end=html.find('/* Reference-inspired original mobile card room',begin)
    assert begin>=0 and end>begin,'Missing paint-only CSS skin boundary'
    baseline=html[:begin]+html[end:]
    results=[]
    for width in (651,768,1024,1366,1920):
        height=max(800,round(width*0.63))
        page,errors=new_page(browser,html,seed=1781)
        old,old_errors=new_page(browser,baseline,seed=1781)
        for p in (page,old):
            p.set_viewport_size({'width':width,'height':height})
            p.locator('[data-action="room-themes"]').click()
            p.locator('button[data-room-theme="2"]').click()
            p.evaluate("__qa.clearPending()")
        js="""() => {
          const selectors=['main','.game-toolbar','.table-area','.felt-table',
            '.player-0','.player-1','.player-2','.player-3','.hand','.table-center'];
          const boxes=selectors.map(sel=>{
            const el=document.querySelector(sel),r=el?.getBoundingClientRect();
            if(!r)throw Error('Missing desktop item '+sel);
            return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);
          });
          const title=document.querySelector('.mobile-room-name');
          const backs=[...document.querySelectorAll('.mobile-opponent-fan')];
          return {boxes,
            feltPaint:getComputedStyle(document.querySelector('.felt-table')).backgroundImage,
            mobileTitleHidden:!!title&&getComputedStyle(title).display==='none',
            mobileFansHidden:backs.length===3&&backs.every(f=>getComputedStyle(f).display==='none'),
            sidebarVisible:getComputedStyle(document.querySelector('.sidebar')).display!=='none',
            toolbarVisible:getComputedStyle(document.querySelector('.game-toolbar')).display!=='none',
            handCards:document.querySelectorAll('.hand [data-card]').length,
            totalScrollWidth:document.documentElement.scrollWidth
          };
        }"""
        current=page.evaluate(js)
        previous=old.evaluate(js)
        assert current['boxes']==previous['boxes'],f'Desktop layout geometry shifted at {width}: {current} vs {previous}'
        assert current['feltPaint']!=previous['feltPaint'],f'Desktop felt skin missing at {width}'
        assert 'repeating-linear-gradient' in current['feltPaint'],f'Desktop felt weave missing at {width}'
        assert current['totalScrollWidth']==previous['totalScrollWidth'],f'Desktop overflow changed at {width}'
        assert current['mobileTitleHidden'] and current['mobileFansHidden'],f'Mobile-only ornaments leaked onto desktop at {width}: {current}'
        assert current['sidebarVisible'] and current['toolbarVisible'] and current['handCards']==13,f'Desktop elements lost at {width}: {current}'
        if width in (768,1366):save_ux_snapshot(page,'desktop-original-layout',width)
        # Both skins must preserve all original PC coordinates and scrolling.
        page.locator('[data-action="room-themes"]').click()
        page.locator('button[data-room-theme="1"]').click()
        page.evaluate("__qa.clearPending()")
        classic=page.evaluate(js)
        assert classic['boxes']==current['boxes'],f'Theme 1 moved desktop layout at {width}: {classic} vs {current}'
        assert classic['feltPaint']!=current['feltPaint'],f'Classic iron and modern gold look identical at {width}'
        assert classic['totalScrollWidth']==current['totalScrollWidth'],f'Theme toggle created desktop overflow at {width}'
        if width in (768,1366):save_ux_snapshot(page,'desktop-theme1-classic-iron',width)
        assert not errors and not old_errors,f'Desktop console errors at {width}: {errors} {old_errors}'
        results.append({'width':width,'geometryMatchesPriorLayout':True,'handCards':13})
        page.close()
        old.close()
    return results

def check_reference_mobile_room(browser,html):
    """Reference screenshot-sized QA: 440x956 iPhone, plus 320/390 CSS widths."""
    page,errors=new_page(browser,html,seed=1500)
    details=[]
    for width,height in [(320,700),(390,844),(440,956)]:
        page.set_viewport_size({'width':width,'height':height})
        d=page.evaluate("""() => {
          const room=document.querySelector('.mobile-premium-table');
          const table=room?.querySelector('.felt-table');
          const title=document.querySelector('.mobile-room-name');
          const fans=[...document.querySelectorAll('.mobile-opponent-fan')];
          const realHand=document.querySelector('.mobile-premium-table~.hand');
          const hidden=fans.every(x=>x.getAttribute('aria-hidden')==='true'&&getComputedStyle(x).pointerEvents==='none');
          const tr=table?.getBoundingClientRect();
          const hr=realHand?.getBoundingClientRect();
          return {
            title:title?.textContent.trim(),titleVisible:!!title&&getComputedStyle(title).display!=='none',
            titleClipped:!!title&&title.scrollWidth>title.clientWidth+1,
            sidebarHidden:getComputedStyle(document.querySelector('.sidebar')).display==='none',
            fans:fans.length,backs:fans.map(f=>f.querySelectorAll('.mobile-fan-card').length),
            fansNoninteractive:hidden,handCount:realHand?.querySelectorAll('[data-card]').length||0,
            handScroll:!!realHand&&realHand.scrollWidth>realHand.clientWidth,
            tableVisible:!!tr&&tr.width>=210&&tr.height>=300&&tr.left>=-0.5&&tr.right<=innerWidth+0.5,
            handVisible:!!hr&&hr.width>=210&&hr.left>=-0.5&&hr.right<=innerWidth+0.5,
            feltBackground:getComputedStyle(table).backgroundImage,
            horizontalOverflow:document.documentElement.scrollWidth>innerWidth
          };
        }""")
        assert d['title'] and d['titleVisible'], f'Missing premium mobile game title at {width}: {d}'
        assert not d['titleClipped'], f'Mobile room title is truncated at {width}: {d}'
        assert d['sidebarHidden'] and d['fans']==3 and d['fansNoninteractive'],f'Mobile room not ready at {width}: {d}'
        assert d['backs']==[13,13,13] and d['handCount']==13 and d['handScroll'],f'Opponent backs or real cards missing at {width}: {d}'
        assert d['tableVisible'] and d['handVisible'] and not d['horizontalOverflow'],f'Mobile room clipped at {width}: {d}'
        assert 'radial-gradient' in d['feltBackground'],f'Mobile table lost felt texture at {width}: {d}'
        assert 'repeating-linear-gradient' in d['feltBackground'],f'Phone felt weave missing at {width}'
        if width==440:save_ux_snapshot(page,'iphone16-pro-max-room',440)
        details.append({'width':width,'height':height,'handCards':d['handCount'],'opponentFans':d['fans']})
    # User's screenshot explicitly shows Complex Partnership. Capture the
    # actual playable game on the same 440x956 viewport, not a mockup.
    page.evaluate("__qa.startGame('trix-complex-partner')")
    page.set_viewport_size({'width':440,'height':956})
    complex_view=page.evaluate("""() => {
      const title=document.querySelector('.game-toolbar>.mobile-room-name');
      const room=document.querySelector('.mobile-premium-table');
      const playerCards=document.querySelectorAll('.mobile-premium-table~.hand [data-card]');
      const royal=[...playerCards].filter(card=>card.classList.contains('card-royal'));
      const clearRoyal=royal.every(card=>{
        const face=card.querySelector('.royal-face');
        const center=face?.querySelector('strong'),bottom=card.querySelector('.card-corner.bottom');
        const crown=card.querySelector('.royal-crown'),suit=card.querySelector('.royal-suit');
        const box=center?.getBoundingClientRect(),bounds=card.getBoundingClientRect();
        return face&&center&&getComputedStyle(face).backgroundImage==='none'
          &&getComputedStyle(crown).display==='none'&&getComputedStyle(suit).display==='none'
          &&getComputedStyle(bottom).display==='none'&&getComputedStyle(center).fontSize==='22px'
          &&box.left>=bounds.left&&box.right<=bounds.right&&box.top>=bounds.top&&box.bottom<=bounds.bottom;
      });
      return {title:title?.textContent.trim(),fans:room?.querySelectorAll('.mobile-opponent-fan').length,
        cards:playerCards.length,royalCount:royal.length,clearRoyal,
        overflow:document.documentElement.scrollWidth>innerWidth,
        panel:!!document.querySelector('.table-center')};
    }""")
    assert 'كمبلكس' in complex_view['title'] and complex_view['fans']==3 and complex_view['cards']==13, f'Complex Partnership layout missing: {complex_view}'
    assert complex_view['panel'] and not complex_view['overflow'],f'Complex Partnership room clipped on iPhone: {complex_view}'
    assert complex_view['royalCount']>=1 and complex_view['clearRoyal'],f'Phone J/Q/K still show overlapping ornaments: {complex_view}'
    save_ux_snapshot(page,'iphone16-pro-max-complex-partner',440)
    # Show both requested themes in the *same live Complex Partnership match*.
    # Merely rendering two separate CSS mocks would not establish playability.
    original=page.evaluate("JSON.stringify(__qa.active.state)")
    page.locator('[data-action="room-themes"]').click()
    page.locator('button[data-room-theme="2"]').click()
    page.evaluate("__qa.clearPending()")
    developed=page.evaluate("""() => ({
      theme:document.body.dataset.roomTheme,
      cards:document.querySelectorAll('.mobile-premium-table~.hand [data-card]').length,
      fans:document.querySelectorAll('.mobile-opponent-fan').length,
      name:document.querySelector('.mobile-room-name')?.textContent.trim()
    })""")
    assert developed['theme']=='2' and developed['cards']==13 and developed['fans']==3 and 'كمبلكس' in developed['name'], f'Developed Complex Partner theme broke game view: {developed}'
    assert page.evaluate("JSON.stringify(__qa.active.state)")==original, 'Theme switch changed Complex Partner game state'
    save_ux_snapshot(page,'iphone16-pro-max-complex-partner-theme2',440)
    details.append({'width':440,'height':956,'mode':'trix-complex-partner','opponentFans':complex_view['fans'],'handCards':complex_view['cards'],'theme1And2':'PASS'})
    assert not errors,errors
    page.close()
    return details

def check_syrian_controls(browser,html):
    """Catch touch-target clipping and HUD overflow, not just body scroll."""
    page,errors=new_page(browser,html,seed=1500)
    assert page.evaluate("__qa.active.state.dealer") == 3, 'Seed must give human the first bid'
    assert page.evaluate("__qa.active.state.turn") == 0, 'Human bidding controls must be visible'
    metrics=[]
    for width in sorted([*WIDTHS,361,376,440]):
        page.set_viewport_size({'width':width,'height':max(700,width)})
        d=page.evaluate("""() => {
          const bids=[...document.querySelectorAll('[data-individual-bid]')];
          const bidGrid=document.querySelector('.center-panel .bid-options');
          const bidGridColumns=bidGrid&&getComputedStyle(bidGrid).display==='grid'
            ?getComputedStyle(bidGrid).gridTemplateColumns.trim().split(/\\s+/).filter(Boolean).length:0;
          const hud=[...document.querySelectorAll('.syrian41-round-hud [data-syrian41-hud]')];
          const pills=[...document.querySelectorAll('.felt-table .syrian-seat>.syrian-trick-badge')];
          const b=bids.map(x=>x.getBoundingClientRect());
          const h=hud.map(x=>x.getBoundingClientRect());
          const pr=pills.map(x=>x.getBoundingClientRect());
          const playerNames=[...document.querySelectorAll('.felt-table .syrian-seat>.player')];
          const nr=playerNames.map(x=>x.getBoundingClientRect());
          const separate=pills.every(x=>x.parentElement.classList.contains('syrian-seat')&&!x.closest('.player'));
          const seen=a=>a.every(r=>r.width>0&&r.height>0&&r.left>=-0.5&&r.right<=innerWidth+0.5);
          const clashes=a=>a.some((v,i)=>a.some((w,j)=>j>i&&Math.min(v.right,w.right)-Math.max(v.left,w.left)>1&&Math.min(v.bottom,w.bottom)-Math.max(v.top,w.top)>1));
          const intersects=(x,y)=>Math.min(x.right,y.right)-Math.max(x.left,y.left)>1
            &&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1;
          const hudTouchesCounter=h.some(r=>pr.some(v=>intersects(r,v)));
          const bidTouchesSeat=b.some(r=>[...pr,...nr].some(v=>intersects(r,v)));
          const statusRect=document.querySelector('.table-status')?.getBoundingClientRect();
          const bidTouchesStatus=!!statusRect&&b.some(r=>intersects(r,statusRect));
          const obstructed=[];
          bids.forEach((button,i)=>[...pills,...playerNames].forEach((seat,j)=>{
            if(intersects(b[i],[...pr,...nr][j])){
              const r=b[i],v=[...pr,...nr][j];
              obstructed.push({bid:button.textContent.trim(),seat:seat.className,
                  button:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)],
                  obstacle:[Math.round(v.left),Math.round(v.top),Math.round(v.right),Math.round(v.bottom)]});
            }
          }));
          const scoreboard=document.querySelector('.game-toolbar .individual-scores');
          const seats=[...scoreboard.querySelectorAll(':scope > span')];
          const seatRects=seats.map(x=>x.getBoundingClientRect());
          const labelSizes=seats.map(x=>Number.parseFloat(getComputedStyle(x).fontSize));
          const gridCols=getComputedStyle(scoreboard).gridTemplateColumns.trim().split(/\\s+/).filter(Boolean).length;
          return {
             scoreCount:seats.length,scoreVisible:seen(seatRects),
             scoreOverlap:clashes(seatRects),
             scoreGridColumns:gridCols,scoreMinLabelSize:Math.min(...labelSizes),
             pillCount:pills.length,pillsVisible:seen(pr),pillOverlap:clashes(pr),
             pillDetached:separate,
             pillNameOverlap:pr.some(a=>nr.some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)),
             pillPending:pills.every(x=>x.dataset.met==='false'),
             count:b.length,bidGridColumns,hudCount:h.length,visibleBids:seen(b),visibleHud:seen(h),
             minWidth:Math.round(Math.min(...b.map(r=>r.width))*10)/10,
             minHeight:Math.round(Math.min(...b.map(r=>r.height))*10)/10,
             bidOverlap:clashes(b),hudOverlap:clashes(h),
             hudTouchesCounter,bidTouchesSeat,bidTouchesStatus,obstructed,
             scroll:document.documentElement.scrollWidth
          };
        }""")
        assert d['count']==12 and d['hudCount']==5, f'Syrian game controls missing at {width}: {d}'
        assert d['pillCount']==4 and d['pillsVisible'] and not d['pillOverlap'], f'Four seat trick pills must remain visible without overlap at {width}: {d}'
        assert d['pillPending'], f'Pills must remain neutral before bidding at {width}: {d}'
        assert d['pillDetached'] and not d['pillNameOverlap'], f'Floating trick ornaments must not cover a player name card at {width}: {d}'
        assert d['scoreCount']==4 and d['scoreVisible'] and not d['scoreOverlap'], f'Syrian scorecards clipped or overlapping at {width}: {d}'
        assert d['scoreMinLabelSize']>=12, f'Syrian score labels unreadably small at {width}: {d}'
        if width<=650:
            assert d['scoreGridColumns']==2, f'Syrian phone scoreboard not two columns at {width}: {d}'
            assert not d['bidTouchesStatus'], f'Syrian phone bids obstruct the table status at {width}: {d}'
        if width<=375:
            assert d['bidGridColumns']==3, f'Syrian narrow bidding must use 3 complete columns at {width}: {d}'
        assert d['visibleBids'] and d['visibleHud'], f'Clipped HUD/bid controls at {width}: {d}'
        assert d['minWidth']>=44 and d['minHeight']>=44, f'Tiny Syrian touch target at {width}: {d}'
        assert not d['bidOverlap'] and not d['hudOverlap'], f'Overlapping Syrian controls at {width}: {d}'
        assert not d['hudTouchesCounter'],f'Syrian round summary hidden under detached counter at {width}: {d}'
        assert not d['bidTouchesSeat'],f'Bidding buttons obstructed by table seat ornaments at {width}: {d}'
        assert d['scroll']<=width, f'Syrian document overflowing at {width}: {d}'
        metrics.append({'width':width,'minBidWidth':d['minWidth']})
    page.set_viewport_size({'width':390,'height':780})
    save_ux_snapshot(page,'pending-bid',390)
    page.set_viewport_size({'width':320,'height':700})
    save_ux_snapshot(page,'pending-bid',320)
    page.locator('[data-individual-bid="13"]').click()
    actual=page.evaluate("""() => {
       const s=__qa.active.state;
       return {bid:s.bids[0],sum:s.bids.reduce((a,b)=>a+(b||0),0),
          label:document.querySelector('[data-syrian41-hud="bids"]').textContent};
    }""")
    assert actual['bid']==13 and str(actual['sum'])+' / ١١' in actual['label'], f'HUD failed to update after bid: {actual}'
    assert not errors,errors
    page.close()
    return metrics

def check_trick_badges_during_real_round(browser,html):
    """A full real-engine round, not synthetic trick totals: pill transitions and layout."""
    page,errors=new_page(browser,html,seed=1603)
    # The reference screenshots exposed unreadable overlapping Q/J/K ornaments.
    # Confirm the Syrian-only CSS is applied to actual hand cards, not just present.
    royals=page.evaluate("""() => {
      const royal=[...document.querySelectorAll('.hand>.playing-card.card-royal')];
      return royal.map(el=>{
        const face=el.querySelector('.royal-face'),center=face?.querySelector('strong');
        const crown=el.querySelector('.royal-crown'),suit=el.querySelector('.royal-suit');
        const f=face?.getBoundingClientRect(),r=center?.getBoundingClientRect();
        return {noPattern:getComputedStyle(face).backgroundImage==='none',
          noCrown:getComputedStyle(crown).display==='none',
          noSuit:getComputedStyle(suit).display==='none',
          readable:center&&getComputedStyle(center).fontSize==='22px',
          centered:r&&f&&r.left>=f.left-1&&r.right<=f.right+1&&r.top>=f.top-1&&r.bottom<=f.bottom+1};
      });
    }""")
    assert royals and all(all(x.values()) for x in royals),f'Unreadable Syrian royal cards: {royals}'
    stats=page.evaluate("""() => {
      const E=__qa.Individual, s=__qa.active.state;
      const metSeats=new Set();
      let checked=0, steps=0;
      function checkBadges(){
        const pills=[...document.querySelectorAll('.felt-table .syrian-seat>.syrian-trick-badge')];
        if(pills.length!==4)throw Error('Missing one of four detached trick counters');
        for(let p=0;p<4;p++){
          const el=document.querySelector('[data-syrian-tricks="'+p+'"]');
          const bid=s.bids[p], taken=s.tricks[p];
          const reached=bid!==null&&taken>=bid;
          const digits=taken+' / '+(bid===null?'—':bid);
          if(el.dataset.met!==String(reached)||el.classList.contains('is-met')!==reached)
            throw Error('Wrong green target state for seat '+p+' at step '+steps);
          if(!el.textContent.includes(digits))throw Error('Wrong trick/bid display for seat '+p+': '+el.textContent);
          if(reached)metSeats.add(p);
        }
        checked++;
      }
      checkBadges();
      for(let i=0;i<4;i++){
        __qa.dispatch(()=>E.bid(s,s.turn,3));
        checkBadges();
      }
      // Stop at the FIRST earned green counter while the live table is still visible.
      // The old QA captured a roundEnd overlay instead of a reviewable game table.
      while((s.phase==='play'||s.phase==='collect')&&++steps<100){
        if(s.phase==='play')__qa.dispatch(()=>E.play(s,s.turn,E.legal(s)[0]));
        else __qa.dispatch(()=>E.collect(s));
        checkBadges();
        if(metSeats.size>0&&s.tricks.reduce((a,b)=>a+b,0)<13)break;
      }
      if(!['play','collect'].includes(s.phase)||metSeats.size===0)
        throw Error('No live-table green contract before the final result dialog');
      if(document.querySelector('.result-panel'))
        throw Error('A result overlay is obscuring the QA screenshot');
      return {checks:checked,steps,phase:s.phase,metSeats:[...metSeats],tricks:[...s.tricks],bids:[...s.bids]};
    }""")
    # Freeze the pending automated bot/collection timeout while taking screenshots;
    # the match remains live and is resumed synchronously by the test below.
    page.evaluate("__qa.clearPending()")
    geometry=[]
    for width in [320,390,650,768,1366]:
        page.set_viewport_size({'width':width,'height':max(700,width)})
        d=page.evaluate("""() => {
          const pills=[...document.querySelectorAll('.felt-table .syrian-seat>.syrian-trick-badge')];
          const names=[...document.querySelectorAll('.felt-table .syrian-seat>.player')];
          const rects=pills.map(x=>x.getBoundingClientRect()),n=names.map(x=>x.getBoundingClientRect());
          const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1
              &&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
          return {count:pills.length,met:pills.filter(x=>x.dataset.met==='true').length,
              offscreen:rects.some(r=>r.width<35||r.height<30||r.left<-.5||r.right>innerWidth+.5),
              touchingNames:rects.some(r=>n.some(v=>overlaps(r,v))),
              clashingPills:rects.some((r,i)=>rects.some((v,j)=>j>i&&overlaps(r,v))),
              overflow:document.documentElement.scrollWidth>innerWidth};
        }""")
        assert d['count']==4 and d['met']>0, f'Missing live-round green badges at {width}: {d}'
        assert not any(d[k] for k in ['offscreen','touchingNames','clashingPills','overflow']),f'Badges overlap or clip after completed game round at {width}: {d}'
        if width in (390,1366):
            assert page.locator('.result-panel').count()==0, 'Result overlay must be absent in green snapshot'
            save_ux_snapshot(page,'met-contract',width)
        geometry.append({'width':width,'met':d['met']})
    # Complete all remaining real tricks after capturing the unobstructed
    # green-state table. Keep the original full-round invariants, rather than
    # weakening the QA when changing screenshot timing.
    finish=page.evaluate("""() => {
      const E=__qa.Individual,s=__qa.active.state;
      let checked=0,steps=0;
      while(['play','collect'].includes(s.phase)&&++steps<100){
        if(s.phase==='play')__qa.dispatch(()=>E.play(s,s.turn,E.legal(s)[0]));
        else __qa.dispatch(()=>E.collect(s));
        for(let p=0;p<4;p++){
          const badge=document.querySelector('[data-syrian-tricks="'+p+'"]');
          const hit=s.bids[p]!==null&&s.tricks[p]>=s.bids[p];
          const shown=s.tricks[p]+' / '+s.bids[p];
          if(!badge||badge.dataset.met!==String(hit)||
             badge.classList.contains('is-met')!==hit||
             !badge.textContent.includes(shown))
            throw Error('Live-round badge changed incorrectly for player '+p);
        }
        checked++;
      }
      if(s.phase!=='roundEnd'||s.tricks.reduce((a,b)=>a+b,0)!==13)
        throw Error('The real badge QA did not complete 13 tricks');
      if(!document.querySelector('.result-panel'))throw Error('Expected end-of-round result');
      return {steps,checked,tricks:[...s.tricks],total:s.tricks.reduce((a,b)=>a+b,0)};
    }""")
    assert finish['total']==13 and finish['checked']>0, f'Live game did not finish: {finish}'
    # A new deal must clear the previous trick counts, bid labels and green state.
    reset=page.evaluate("""() => {
      const E=__qa.Individual,s=__qa.active.state;
      __qa.dispatch(()=>E.next(s,()=>0.5));
      return {phase:s.phase,totals:s.tricks,bids:s.bids,
              badges:[...document.querySelectorAll('[data-syrian-tricks]')].map(x=>({
                  value:x.textContent,met:x.dataset.met,green:x.classList.contains('is-met')
              }))};
    }""")
    assert reset['phase']=='bid' and reset['totals']==[0,0,0,0],f'Round reset wrong: {reset}'
    assert reset['bids']==[None]*4 and len(reset['badges'])==4,f'Bids did not reset: {reset}'
    assert all('0 / —' in x['value'] and x['met']=='false' and not x['green'] for x in reset['badges']),f'Counters not neutral after new deal: {reset}'
    assert not errors,errors
    page.close()
    return {'liveGreenCheckpoint':stats,'fullRoundFinish':finish,'geometry':geometry,'nextRoundReset':'PASS'}

def check_saved_phase_roundtrip(browser,html,phase):
    """Reload mid-auction, mid-play and at collect; no network or arbitrary sleeps."""
    page,errors=new_page(browser,html,seed=1500)
    page.evaluate("""(desired) => {
        const E=__qa.Individual;
        const perform=()=>__qa.dispatch(()=>E.bot(__qa.active.state));
        __qa.dispatch(()=>E.bid(__qa.active.state,0,5));
        if(desired==='bid')return;
        let n=0;
        while(__qa.active.state.phase==='bid'&&n++<5)perform();
        if(__qa.active.state.phase!=='play')throw Error('Auction did not finish');
        if(desired==='play')return;
        n=0;
        while(__qa.active.state.phase==='play'&&n++<5)perform();
        if(__qa.active.state.phase!=='collect')throw Error('Trick did not fill');
    }""",phase)
    snapshot=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state")
    assert snapshot['phase']==phase, f'Wrong synthetic resume phase: expected {phase}, got {snapshot["phase"]}'
    page.set_content(html,wait_until='load')
    resume=page.locator('[data-action="resume"]').first
    resume.wait_for(state='visible',timeout=10000)
    resume.click()
    restored=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state")
    assert restored==snapshot,f'Syrian {phase} save changed after reopening'
    assert not errors,errors
    page.close()
    return phase

def main():
    file=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Fattet-L3bet.html')
    html=instrument(file.read_text(encoding='utf8'))
    with sync_playwright() as p:
        options={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROMIUM_BIN'):
            options['executable_path']=os.environ['CHROMIUM_BIN']
        if os.environ.get('QA_BROWSER')=='edge' and not os.environ.get('CHROMIUM_BIN'):
            options['channel']='msedge'
        browser=p.chromium.launch(**options)
        try:
            page,errors=new_page(browser,html,seed=817)
            # A pending bot callback would rerender the page during the reload below.
            page.evaluate('__qa.clearPending()')
            check_widths(page)
            saved=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active")
            page.set_content(html,wait_until='load')
            try:
                page.locator('[data-action="resume"]').first.wait_for(state='visible',timeout=8000)
                resume_count=1
            except Exception:
                resume_count=0
            if not resume_count:
                saved_valid=page.evaluate("""() => {
                    const raw=JSON.parse(localStorage.getItem('fattet-l3bet-v1'));
                    return {valid:Individual.validSaved(raw.active?.state),
                        storedPhase:raw.active?.state?.phase,
                        storedTurn:raw.active?.state?.turn,
                        activePhase:globalThis.__qa?.active?.state?.phase,
                        appText:document.querySelector('#app')?.textContent?.slice(0,170)};
                }""")
                raise AssertionError('Missing resume button: '+json.dumps({'before':saved['state']['phase'],'debug':saved_valid,'pageErrors':errors},ensure_ascii=False))

            page.locator('[data-action="resume"]').first.click()
            restored=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active")
            assert saved['state']==restored['state'],'Save/reload changed state'
            assert not errors,errors
            page.close()
            desktop_layout=check_desktop_layout_preserved(browser,html)
            bids=check_syrian_controls(browser,html)
            mobile_room=check_reference_mobile_room(browser,html)
            room_themes=check_two_room_themes(browser,html)
            mobile_tap=check_mobile_real_card_tap(browser,html)
            trick_badges=check_trick_badges_during_real_round(browser,html)
            save_phases=[check_saved_phase_roundtrip(browser,html,phase) for phase in ['bid','play','collect']]
            results=[]
            for seed in [15,30,42]:
                page,errors=new_page(browser,html,seed)
                result=run_match(page)
                assert not errors,errors
                results.append({'seed':seed,**result})
                page.close()
        finally:
            browser.close()
    print(json.dumps({'browser':os.environ.get('QA_BROWSER','chromium'),'Syrian41 HTML acceptance':'PASS','responsiveWidths':len(WIDTHS),
                      'resume':'PASS','savePhases':save_phases,'touchBidWidths':bids,'desktopLayout':desktop_layout,'mobileReference':mobile_room,'roomThemes':room_themes,'mobileTap':mobile_tap,'trickBadges':trick_badges,'games':results},ensure_ascii=False))

if __name__=='__main__':
    main()
