'use strict';
/* User-facing gameplay click audit: each one of Games 02–50 must expose a
   real legal human move through the DOM (not just JS engine calls).
   Chrome physically clicks the control, tests resulting progress and reload.
   Chess's official clock, tabletop modality and puzzle game actions remain
   respected. This is a first-move probe, NOT full owner acceptance. */
const puppeteer=require('puppeteer-core');
const fs=require('node:fs');
const out='test-output/real-moves49';fs.mkdirSync(out,{recursive:true});
const games=['syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','hand','hand-partner','hand-saudi','hand-saudi-partner','banakil','complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6','baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex','dama','tonj','concan','domino','domino-partner','ronda','saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31','oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
const results=[],failures=[],coverage={};
const buttons=[
 '[data-game-choice]',
 '[data-individual-bid]',
 '[data-contract]',
 '[data-sevens-bid]',
 '[data-trump]',
 '[data-action="double"]',
 '[data-action="old-skip"]',
 '[data-old-draw]',
 '[data-card]',
 '[data-tile]',
 '[data-action="domino-draw"]',
 '[data-action="roll"]',
 '[data-action="spider-draw"]',
 '[data-action="sol-draw"]',
 '[data-mine]',
 '[data-basra-card]',
 '[data-action="pass"]'
];
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const viewport of [{label:'phone',width:390,height:844},{label:'desktop',width:1366,height:768}]){
   for(const id of games){
    const page=await browser.newPage();
    await page.setViewport({width:viewport.width,height:viewport.height,deviceScaleFactor:1});
    page.setDefaultTimeout(12000);
    const errors=[];page.on('pageerror',e=>errors.push(String(e.message||e)));
    const result={id,viewport:viewport.label,phase:null,kind:null,chosen:null,botSetup:0,success:false,problems:[]};
    try{
     await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
     const setup=await page.evaluate((id)=>{
      data.profile.speed=1400;
      createGame(id,{randomDealer:false});
      const s=active.state,E=ENGINES[s.kind];
      let botSetup=0;
      // Bring the next genuine human turn into view by running only legal
      // computer decisions; never fabricate the player's hand or board.
      while(s.kind!=='chess'&&s.kind!=='mines'&&s.kind!=='solitaire'&&s.kind!=='spider'&&s.turn!==0&&s.phase!=='over'&&botSetup<75){
       const prev=JSON.stringify(s);
       if(s.phase==='roundEnd'&&typeof E?.next==='function')E.next(s);
       else if(typeof E?.bot==='function')E.bot(s);
       else break;
       botSetup++;
       if(JSON.stringify(s)===prev)break;
      }
      render();
      return {kind:s.kind,phase:s.phase,turn:s.turn,key:active.key,botSetup,
       score:JSON.stringify(s.scores??null),saved:data.profile.roomTheme};
     },id);
     Object.assign(result,{kind:setup.kind,phase:setup.phase,botSetup:setup.botSetup});
     if(setup.turn!==0&&setup.kind!=='chess'&&setup.kind!=='solitaire'&&setup.kind!=='spider'&&setup.kind!=='mines'){
      result.problems.push({reason:'human-not-reached',setup});continue;
     }
     const before=await page.evaluate(()=>({key:active.key,state:JSON.stringify(active.state),theme:data.profile.roomTheme}));
     if(setup.kind==='chess'){
       const move=await page.evaluate(()=>{const c=getChess(),m=c.moves({verbose:true}).find(x=>!x.promotion);return m?{from:m.from,to:m.to}:null;});
       if(!move)throw Error('no first chess move');
       await page.click('[data-square="'+move.from+'"]');
       await page.click('[data-square="'+move.to+'"]');
       result.chosen='chess:'+move.from+'-'+move.to;
     }else if(setup.kind==='rummy'&&setup.phase==='discardFirst'){
       // Rummy first discard is a two-click flow: select ONE real card,
       // then confirm the discard. Its card is not data-card or game-choice.
       const card=await page.$('[data-more-card]:not([disabled])');
       if(!card)throw Error('No selectable initial discard for rummy');
       await card.click();
       await page.click('[data-more-action="rummy-discard"]:not([disabled])');
       result.chosen='rummy select + confirmed first discard';
     }else if(setup.kind==='penalties'&&setup.phase==='exchange'){
       // Leekha/Bent open with a THREE-card handoff. Never treat a
       // selection click alone as a move.
       const ids=await page.evaluate(()=>active.state.hands[0].slice(0,3).map(c=>c.id));
       if(ids.length!==3)throw Error('Missing 3 exchange cards');
       for(const cid of ids)await page.click('[data-more-card="'+cid+'"]:not([disabled])');
       await page.click('[data-more-action="exchange"]:not([disabled])');
       result.chosen='penalties select three + confirmed exchange';
     }else if(setup.kind==='dama'){
       const move=await page.evaluate(()=>Dama.choices(active.state,0)[0]);
       if(!move)throw Error('No legal dama opening');
       await page.click('[data-dama-square="'+move.from+'"]');
       const finish=move.path.at(-1);
       const matches=await page.evaluate(to=>Dama.choices(active.state,0).filter(m=>m.path.at(-1)===to).length,finish);
       if(matches>1)await page.click('[data-game-choice="'+move.id+'"]');
       else await page.click('[data-dama-square="'+finish+'"]');
       result.chosen='dama '+move.from+' to '+finish;
     }else if(setup.kind==='basra'){
       const sel=await page.$('[data-basra-card]:not([disabled])');
       if(!sel)throw Error('no selectable Basra hand card');
       await sel.click();await page.click('[data-action="basra-play"]');
       result.chosen='basra select+play';
     }else{
       let selector=null;
       const preferred=setup.kind==='mines'?['[data-mine="0"]']:
        setup.kind==='solitaire'?['[data-action="sol-draw"]']:
        setup.kind==='spider'?['[data-action="spider-draw"]']:
        setup.kind==='snakes'?['[data-action="roll"]']:
        setup.kind==='oldmaid'?['[data-action="old-skip"]','[data-old-draw]']:
        setup.kind==='individual'&&setup.phase==='bid'?['[data-individual-bid]']:
        setup.kind==='trix'&&setup.phase==='contract'?['[data-contract]']:
        setup.kind==='trix'&&setup.phase==='double'?['[data-action="double"]']:
        setup.kind==='trix'&&setup.phase==='sequence'?['[data-card]','[data-action="pass"]']:
        setup.kind==='sevens'&&setup.phase==='auction'?['[data-sevens-bid]']:
        setup.kind==='domino'?['[data-tile]','[data-action="domino-draw"]']:
        buttons;
       for(const q of [...preferred,...buttons]){
        if(await page.$(q+':not([disabled])')){selector=q+':not([disabled])';break;}
       }
       if(!selector){
        result.problems.push({reason:'no-actionable-human-control',buttons:await page.evaluate(()=>[...document.querySelectorAll('button[data-card],button[data-game-choice],button[data-tile]')].slice(0,8).map(b=>({data:b.dataset,disabled:b.disabled})))});
        continue;
       }
       await page.click(selector);
       result.chosen=selector;
       if(selector.includes('data-tile')&&await page.$('#dialog[open] [data-tile-side]')){
        await page.click('#dialog[open] [data-tile-side]');
        result.chosen+=' and end choice';
       }
     }
     const after=await page.evaluate(()=>({key:active.key,state:JSON.stringify(active.state),theme:data.profile.roomTheme}));
     if(after.key!==before.key)result.problems.push({reason:'move-reset-match-key'});
     if(after.theme!==before.theme)result.problems.push({reason:'move-changed-global-theme'});
     if(after.state===before.state)result.problems.push({reason:'click-did-not-change-engine-state',chosen:result.chosen});
     if(!result.problems.length){
      await page.reload({waitUntil:'domcontentloaded'});
      const restored=await page.evaluate(()=>{resumeGame();return {key:active?.key,state:JSON.stringify(active?.state),theme:data.profile.roomTheme};});
      // Chess's REAL official clocks advance during navigation/reload.
      // Compare moves, FEN and phase, not exact elapsed clock milliseconds.
      const afterGame=JSON.parse(after.state),restoredGame=JSON.parse(restored.state);
      const sameGame=afterGame.kind==='chess'
       ?afterGame.fen===restoredGame.fen&&
        JSON.stringify(afterGame.moves)===JSON.stringify(restoredGame.moves)&&
        afterGame.phase===restoredGame.phase&&
        restoredGame.clock?.remaining?.every((n,i)=>n>=0&&n<=afterGame.clock.remaining[i])
       :restored.state===after.state;
      if(restored.key!==after.key||!sameGame||restored.theme!==after.theme)
       result.problems.push({reason:'real-move-not-restored',afterPhase:afterGame.phase,restoredPhase:restoredGame.phase});
     }
     result.success=result.problems.length===0;
     if(result.success)coverage[result.kind]=(coverage[result.kind]||0)+1;
    }catch(e){result.problems.push({reason:'exception',error:String(e.stack||e).slice(0,1500)});}
    finally{
     if(errors.length)result.problems.push({reason:'pageerror',errors:errors.slice(0,3)});
     if(result.problems.length){failures.push({...result});try{if(failures.length<=12)await page.screenshot({path:out+'/'+id+'-'+viewport.label+'-FAIL.png',fullPage:false})}catch{}}
     results.push(result);
     console.log('REAL49 '+id+'/'+viewport.label+' '+JSON.stringify({kind:result.kind,phase:result.phase,botSetup:result.botSetup,choice:result.chosen,ok:result.problems.length===0,issues:result.problems.map(p=>p.reason)}));
     await page.close();
    }
   }
  }
 const byReason={};for(const f of failures)for(const p of f.problems)byReason[p.reason]=(byReason[p.reason]||0)+1;
 const summary={games:games.length,viewports:2,attempts:results.length,passed:results.filter(x=>x.success).length,failures:failures.length,byReason,coverage,firstFailures:failures.slice(0,20)};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
 console.log('REAL49_SUMMARY '+JSON.stringify(summary));
 if(failures.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
