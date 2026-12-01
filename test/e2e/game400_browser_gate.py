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

WIDTHS=[320,360,375,390,414,560,650,651,700,768,850,1366,1920]

def instrument(html):
    before,tag,after=html.rpartition('</script>')
    if not tag or not before.strip().endswith('render();'):
        raise AssertionError('Standalone app module terminator changed')
    return before+"\nglobalThis.__qa={get active(){return active},dispatch,Individual};\n"+tag+after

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
    for width in WIDTHS:
        page.set_viewport_size({'width':width,'height':max(700,width)})
        d=page.evaluate("""() => {
          const cards=[...document.querySelectorAll('.hand [data-card]')];
          const rs=cards.map(x=>x.getBoundingClientRect());
          return {scroll:document.documentElement.scrollWidth,cards:cards.length,
                  seats:document.querySelectorAll('.felt-table .player').length,
                  min:Math.round(Math.min(...rs.map(x=>x.left))),
                  max:Math.round(Math.max(...rs.map(x=>x.right)))};
        }""")
        assert d['scroll']<=width and d['cards']==13 and d['seats']==4, f'Viewport {width}: {d}'
        assert d['min']>=0 and d['max']<=width, f'Clipped cards at {width}: {d}'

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
            check_widths(page)
            saved=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active")
            page.set_content(html,wait_until='load')
            assert page.locator('[data-action="resume"]').count()>0,'Missing resume button'
            page.locator('[data-action="resume"]').first.click()
            restored=page.evaluate("JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active")
            assert saved['state']==restored['state'],'Save/reload changed state'
            assert not errors,errors
            page.close()
            results=[]
            for seed in [15,30,42]:
                page,errors=new_page(browser,html,seed)
                result=run_match(page)
                assert not errors,errors
                results.append({'seed':seed,**result})
                page.close()
        finally:
            browser.close()
    print(json.dumps({'browser':os.environ.get('QA_BROWSER','chromium'),'400 HTML acceptance':'PASS','responsiveWidths':len(WIDTHS),
                      'resume':'PASS','games':results},ensure_ascii=False))

if __name__=='__main__':
    main()
