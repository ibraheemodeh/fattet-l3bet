'use strict';
const fs=require('node:fs'),path=require('node:path');
const puppeteer=require('puppeteer-core');
const output='test-output/game01-all-phases';
fs.mkdirSync(output,{recursive:true});
const sizes=[
 {name:'320x740',w:320,h:740},{name:'360x800',w:360,h:800},
 {name:'375x812',w:375,h:812},{name:'390x844',w:390,h:844},
 {name:'430x932',w:430,h:932},{name:'480x900',w:480,h:900},
 {name:'600x1024',w:600,h:1024}
];
const themes=['1','2','3','4'],phases=['bid','trump','play','trick','over'];
const target=process.env.QA_TARGET||'preview/tarneeb-game01-single-screen-20261211.html';
const results=[];
function overlap(a,b){return !a||!b?0:Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));}
(async()=>{
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try{
for(const size of sizes)for(const theme of themes)for(const phase of phases){
 const pg=await browser.newPage(),errors=[];
 pg.on('pageerror',e=>errors.push(String(e.message)));
 await pg.setViewport({width:size.w,height:size.h,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  await pg.goto('http://127.0.0.1:8765/'+target,{waitUntil:'domcontentloaded',timeout:45000});
  await pg.evaluate(({theme,phase})=>{
    createGame('tarneeb',{target:41,randomDealer:false});
    const s=active.state;
    s.scores=[12,7];
    s.lastTrick=Array.from({length:4},(_,p)=>({p,card:s.hands[p][0]}));
    s.lastTrickWinner=2;
    s.turn=0;
    s.bidder=0;s.bid=8;s.trump='H';
    if(phase==='bid'){s.phase='bid';s.bidder=null;s.bid=0;s.trump=null;}
    if(phase==='trump'){s.phase='trump';s.bid=13;s.trump=null;}
    if(phase==='play'){s.phase='play';s.trick=[];}
    if(phase==='trick'){s.phase='play';s.trick=[{p:2,card:s.hands[2][0]},{p:3,card:s.hands[3][0]},{p:1,card:s.hands[1][0]}];}
    if(phase==='over'){s.phase='over';s.scores=[41,35];s.winners=[0,2];s.trick=[];}
    data.profile.roomTheme=Number(theme);
    active.turnClock=null;
    render();
  },{theme,phase});
  await pg.waitForSelector('.owner-game01-seat-score-layout',{timeout:10000});
  const m=await pg.evaluate(()=>{
    const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const one=x=>document.querySelector(x);
    const many=x=>[...document.querySelectorAll(x)];
    const score=rect(one('.owner-game01-seat-score-layout'));
    const last=rect(one('.last-trick-panel'));
    const cards=many('.hand>.playing-card'),hand=one('.hand'),handR=rect(hand);
    const players=[0,1,2,3].map(p=>one('.felt-table>.player-'+p));
    const buttons=many('.tarneeb-bid-options button,.suit-options button').filter(b=>!b.disabled);
    const blocked=buttons.filter(b=>{
      const r=b.getBoundingClientRect(),el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.top<0||r.bottom>innerHeight||!el||!b.contains(el);
    }).map(b=>b.getAttribute('aria-label')||b.textContent?.trim());
    const visibleCards=cards.filter(c=>{const r=c.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;});
    const bidTitle=rect(one('.table-center .center-panel>h2'));
    const topFanCards=many('.felt-table>.player-2 .mobile-opponent-fan--2 .mobile-fan-card').map(rect);
    const trickCards=many('.trick-cards .playing-card');
    const activeCount=cards.filter(x=>!x.disabled).length;
    const menu=one('[data-action="room-themes"]');
    return {
      width:innerWidth,height:innerHeight,docWidth:document.documentElement.scrollWidth,docHeight:document.documentElement.scrollHeight,
      bodyGame:document.body.dataset.activeGame,bodyTheme:document.body.dataset.roomTheme,
      score,last,table:rect(one('.felt-table')),toolbar:rect(one('.game-toolbar')),
      players:players.map(rect),playerNames:players.map(p=>rect(p?.querySelector('.player-details>b'))),
      hand:handR,handWidth:hand?.clientWidth,handScroll:hand?hand.scrollWidth-hand.clientWidth:null,
      handCount:cards.length,visibleCount:visibleCards.length,
      bidTitle,topFanCards,bidOptions:rect(one('.tarneeb-bid-options')),suitOptions:rect(one('.suit-options')),
      buttons:buttons.map(rect),blocked,activeCount,
      center:rect(one('.table-center .center-panel')),
      trickCards:trickCards.map(rect),lastTrickCards:many('.last-trick-panel .playing-card').length,
      sortBtn:rect(one('.hand-sort')),menu:rect(menu),
      result:rect(one('.result-view')), resultText:one('.result-view')?.innerText?.slice(0,60)||'',
      timer:!!one('.approved-turn-arc'),
      cardShape:cards[0]?{style:getComputedStyle(cards[0]).transform,face:cards[0].getAttribute('aria-label')}:null
    };
  });
  const fail=[];
  const expectedTheme=theme;
  if(m.bodyGame!=='tarneeb'||m.bodyTheme!==expectedTheme)fail.push('wrong game/theme');
  if(m.docWidth>size.w+2||m.docHeight>size.h+2)fail.push('document scrolling '+m.docWidth+'x'+m.docHeight);
  if(!m.score||!m.last||m.lastTrickCards!==4)fail.push('score/last-trick missing');
  if(overlap(m.score,m.last)>4)fail.push('score overlaps last trick');
  if(m.handCount!==13||m.visibleCount!==13||m.handScroll>3)fail.push('hand needs scroll or missing cards '+m.handCount+'/'+m.visibleCount+'/'+m.handScroll);
  const mustInside=[['toolbar',m.toolbar],['score',m.score],['last trick',m.last],['table',m.table],['hand',m.hand],...m.players.map((r,i)=>['seat'+i,r]),...m.playerNames.map((r,i)=>['name'+i,r])];
  for(const [name,r]of mustInside)if(!r||r.left<-2||r.right>size.w+2||r.top<-2||r.bottom>size.h+2)fail.push(name+' outside phone');
  if(m.blocked.length)fail.push('blocked controls '+m.blocked.join('/'));
  if(m.bidOptions&&overlap(m.bidOptions,m.hand)>2)fail.push('bid and hand collide');
  if(m.suitOptions&&overlap(m.suitOptions,m.hand)>2)fail.push('trump suits and hand collide');
  if(m.bidTitle&&overlap(m.bidTitle,m.score)>3)fail.push('bid heading obscured by score');
  if(phase==='trick'&&m.trickCards.length!==3)fail.push('in-progress trick cards missing');
  if(phase==='trick'&&m.trickCards.some(c=>overlap(c,m.hand)>2))fail.push('center trick touches hand');
  if(phase==='trump'&&m.buttons.length!==4)fail.push('trump choices not four');
  if(phase==='trump'){
    const area=m.topFanCards.flatMap(f=>m.buttons.map(b=>overlap(f,b))).reduce((a,b)=>Math.max(a,b),0);
    const headingArea=m.topFanCards.map(f=>overlap(f,m.bidTitle)).reduce((a,b)=>Math.max(a,b),0);
    if(area>40||headingArea>30)fail.push('top decorative card fan obstructs trump phase ('+Math.round(area)+' card, '+Math.round(headingArea)+' title)');
    if(size.name==='390x844')console.log('TRUMP_GEOMETRY '+JSON.stringify({theme,topFan:m.topFanCards.slice(0,2),heading:m.bidTitle,suits:m.buttons,overlap:area,titleOverlap:headingArea}));
  }
  if(phase==='bid'&&m.buttons.length!==7)fail.push('bid choices not seven');
  if(!m.menu)fail.push('theme menu missing');
  if(!m.sortBtn||m.sortBtn.width<20||m.sortBtn.height<20||m.sortBtn.left<-1||m.sortBtn.right>size.w+1||m.sortBtn.top<0||m.sortBtn.bottom>size.h+1)fail.push('sort hand control invisible or clipped');
  if(errors.length)fail.push('js errors '+errors.slice(0,2).join(' | '));
  const row={size:size.name,theme,phase,fail,metrics:{score:m.score,last:m.last,center:m.center,table:m.table,hand:m.hand,bid:m.bidOptions,suits:m.suitOptions,trick:m.trickCards,buttons:m.buttons,sort:m.sortBtn,result:m.result,activeCount:m.activeCount}};
  results.push(row);
  if(size.name==='390x844'||(size.name==='320x740'&&['1','3'].includes(theme))){
    await pg.screenshot({path:path.join(output,size.name+'-theme'+theme+'-'+phase+'.png'),animations:'disabled'});
    if(size.name==='390x844'&&['bid','trump','trick','over'].includes(phase)){
      const sample=await pg.screenshot({type:'jpeg',quality:50,fullPage:false});
      console.log('PHONE_CAPTURE_'+theme+'_'+phase+'_START:'+sample.toString('base64')+':PHONE_CAPTURE_END');
    }
  }
  if(size.name==='390x844'&&theme==='3'&&phase==='bid'){
    try{
      const before=await pg.evaluate(()=>({cards:[...document.querySelectorAll('.hand>[data-card]')].map(x=>x.dataset.card).join(','),scores:[...active.state.scores].join(','),hand:data.profile.handOrder}));
      await pg.click('[data-action="sort-hand"]',{timeout:6000});
      const after=await pg.evaluate(()=>({cards:[...document.querySelectorAll('.hand>[data-card]')].map(x=>x.dataset.card).join(','),scores:[...active.state.scores].join(','),hand:data.profile.handOrder}));
      if(before.hand===after.hand||before.scores!==after.scores||before.cards===after.cards)row.fail.push('sort-hand not usable or resets match');
    }catch(e){row.fail.push('sort-hand physical click failed '+String(e).slice(0,140));}
  }
  if(size.name==='390x844'&&theme==='3'&&phase==='play'){
    try{
      const before=await pg.evaluate(()=>({state:[...active.state.scores].join(',')+':'+active.state.phase,hand:active.state.hands[0].map(x=>x.id).join(','),key:active.key}));
      const seen=[];
      for(let i=0;i<4;i++){
        await pg.click('[data-action="room-themes"]',{timeout:6000});
        seen.push(await pg.evaluate(()=>document.body.dataset.roomTheme));
      }
      const after=await pg.evaluate(()=>({state:[...active.state.scores].join(',')+':'+active.state.phase,hand:active.state.hands[0].map(x=>x.id).join(','),key:active.key}));
      if(seen.join(',')!=='4,1,2,3'||JSON.stringify(before)!==JSON.stringify(after))row.fail.push('cycle themes loses match or changes wrong '+seen.join(','));
    }catch(e){row.fail.push('theme switching failed '+String(e).slice(0,140));}
  }
  if(size.name==='390x844'&&theme==='1'){
    if(phase==='trump'){
      try{
        await pg.click('.suit-options button',{timeout:5000});
        const x=await pg.evaluate(()=>({phase:active.state.phase,trump:active.state.trump}));
        if(x.phase!=='play'||!x.trump)row.fail.push('trump selection click failed');
      }catch(e){row.fail.push('trump selection obstructed '+String(e).slice(0,120));}
    }
    if(phase==='play'){
      try{
        const legal=m.activeCount;
        if(legal){
          await pg.click('.hand>.playing-card:not(:disabled)',{timeout:5000});
          const x=await pg.evaluate(()=>({count:active.state.hands[0].length,turn:active.state.turn}));
          if(x.count!==12)row.fail.push('playing a legal card does not update hand');
        }
      }catch(e){row.fail.push('hand click obstructed '+String(e).slice(0,100));}
    }
  }
  if(row.fail.length)console.log('PHASE_FAILURE '+JSON.stringify(row));
 }catch(e){results.push({size:size.name,theme,phase,fail:['fatal '+String(e.stack||e).slice(0,500)]});}
 finally{await pg.close();}
}
fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(results,null,2));
const failures=results.filter(x=>x.fail.length);
console.log('PHASE_QA_SUMMARY '+JSON.stringify({total:results.length,failed:failures.length,failures:failures.map(x=>({size:x.size,theme:x.theme,phase:x.phase,fail:x.fail})).slice(0,140)}));
if(failures.length)process.exitCode=1;
}finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
