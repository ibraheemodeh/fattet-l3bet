'use strict';
const fs=require('node:fs'),path=require('node:path');
const puppeteer=require('puppeteer-core');
const out='test-output/game01-mobile';
fs.mkdirSync(out,{recursive:true});
const viewports=[
 {name:'320x740',w:320,h:740},{name:'360x800',w:360,h:800},
 {name:'375x812',w:375,h:812},{name:'390x844',w:390,h:844},{name:'430x932',w:430,h:932},
 {name:'480x900',w:480,h:900},{name:'600x1024',w:600,h:1024}
];
const themes=['1','2','3','4'];
const target=process.env.QA_TARGET||'preview/tarneeb-game01-single-screen-20261211.html';
const overlap=(a,b)=>!a||!b?0:Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
const all=[];
(async()=>{
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try {
for (const vp of viewports)for(const theme of themes){
const pg=await browser.newPage();
const errors=[],warnings=[],missing=[];
pg.on('pageerror',e=>errors.push(String(e.message)));
pg.on('console',e=>{if(e.type()==='error'){const t=e.text();if(t.includes('Failed to load resource'))warnings.push(t.slice(0,160));else errors.push('console:'+t.slice(0,160));}});
pg.on('response',response=>{if(response.status()>=400)missing.push({status:response.status(),url:response.url()});});
await pg.setViewport({width:vp.w,height:vp.h,deviceScaleFactor:1,isMobile:true,hasTouch:true});
try{
await pg.goto('http://127.0.0.1:8765/'+target,{waitUntil:'domcontentloaded',timeout:45000});
await pg.evaluate(({theme})=>{
  // Game state fixture is confined to the browser, never published.
  createGame('tarneeb',{target:41,randomDealer:false});
  const s=active.state;
  s.scores=[12,7];
  s.lastTrick=Array.from({length:4},(_,p)=>({p,card:s.hands[p][0]}));
  s.lastTrickWinner=2;
  s.turn=0;
  active.turnClock=null;
  data.profile.roomTheme=Number(theme);
  render();
  document.body.dataset.roomTheme=theme;
},{theme});
await pg.waitForSelector('.owner-game01-seat-score-layout .owner-game01-winning-target',{timeout:10000});
const measurement=await pg.evaluate(()=>{
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
 const el=s=>document.querySelector(s);
 const players=[0,1,2,3].map(i=>el('.felt-table>.player-'+i));
 const nameEls=players.map(p=>p?.querySelector('.player-details>b')||p?.querySelector('.player-details'));
 const panel=el('.owner-game01-seat-score-layout'),trick=el('.last-trick-panel');
 const scores=[0,1,2,3].map(i=>{
  const node=el('.owner-game01-seat-score[data-seat-score="'+i+'"]');
  return {text:node?.innerText||'',number:Number(node?.querySelector('.owner-game01-seat-total')?.textContent||NaN),name:node?.querySelector('.owner-game01-seat-name')?.textContent||null,rect:rect(node)};
 });
 const cardEls=[...document.querySelectorAll('.last-trick-panel .last-trick-layout-4>.last-trick-play>.playing-card')];
 const bidButtons=[...document.querySelectorAll('.tarneeb-bid-options button')];
 const handCards=[...document.querySelectorAll('.hand>.playing-card')];
 const blockedBidButtons=bidButtons.filter(btn=>{
   const r=btn.getBoundingClientRect();
   if(!r.width||!r.height)return false;
   const centerY=r.y+r.height/2;
   // A button below the current fold is reachable by normal page scrolling;
   // it is not blocked by an overlay.
   if(centerY<0||centerY>=innerHeight)return false;
   const at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return !at||!btn.contains(at);
 }).map(btn=>({text:btn.textContent?.trim(),rect:rect(btn)}));
 const hand=el('.hand');
 let handSweep=null;
 if(hand){
   const original=hand.scrollLeft,max=hand.scrollWidth-hand.clientWidth;
   const sweep=[];
   for(const p of [0, .25, .5, .75, 1, -1, -.75, -.5, -.25]){
     hand.scrollLeft=max*p;
     const hr=hand.getBoundingClientRect();
     sweep.push({p,scrollLeft:hand.scrollLeft,first:rect(handCards[0]),last:rect(handCards.at(-1)),
       visibleCardCount:handCards.filter(c=>{const r=c.getBoundingClientRect();return r.right>hr.left+3&&r.left<hr.right-3}).length});
   }
   hand.scrollLeft=original;
   handSweep={overflowX:getComputedStyle(hand).overflowX,overflowY:getComputedStyle(hand).overflowY,
    width:hand.clientWidth,scrollWidth:hand.scrollWidth,maxScroll:max,start:original,sweep};
 }
 const arc=el('.approved-turn-arc'),target=el('.owner-game01-winning-target');
 const elements=[...document.querySelectorAll('.owner-game01-seat-score, .owner-game01-winning-target')];
 return {
  innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,scrollY:window.scrollY,
  theme:document.body.dataset.roomTheme,
  bodyGame:document.body.dataset.activeGame,
  scoresState:[...active.state.scores],targetState:active.state.target,
  scorePanel:rect(panel),scoreGrid:rect(el('.owner-game01-seat-score-grid')),target:target?.textContent, targetRect:rect(target),
  seatScores:scores,seatLabels:scores.map(z=>z.name),
  trickPanel:rect(trick),trickCards:cardEls.length,
  trickCardRects:cardEls.map(rect),
  playerRects:players.map(rect),nameRects:nameEls.map(rect),
  tableRect:rect(el('.felt-table')),
  bidsRect:rect(el('.tarneeb-bid-options')),bidButtons:bidButtons.map(rect),blockedBidButtons,
  bidHeadingRect:rect(el('.table-center .center-panel>h2')),
  bidEyebrowRect:rect(el('.table-center .center-panel>.eyebrow')),
  centerRect:rect(el('.table-center .center-panel')),
  handRect:rect(el('.hand')),handCards:handCards.map(rect),handSweep,
  handClipped:handCards.filter(card=>{const r=card.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1}).map(c=>{const r=c.getBoundingClientRect();return {left:r.left,right:r.right};}),
  menuRect:rect(el('.game-toolbar')),
  ringExists:!!arc,ringOffset:arc?parseFloat(arc.style.strokeDashoffset):null,
  scoreOverflow:panel?panel.scrollWidth>panel.clientWidth+1:false,
  cardClipped:cardEls.some(x=>x.getBoundingClientRect().width<=0||x.getBoundingClientRect().height<=0),
  hiddenNames:elements.some(e=>e.getBoundingClientRect().width<=0),
  scoreCardColors:panel?getComputedStyle(panel).backgroundImage:null
 };
});
const w=vp.w;
const score=measurement.scorePanel,lt=measurement.trickPanel;
const failures=[];
if(measurement.bodyGame!=='tarneeb')failures.push('not tarneeb');
if(!score||!measurement.scoreGrid)failures.push('no score widget');
if(measurement.target!=='41')failures.push('wrong win target');
if(measurement.seatScores.some(s=>s.number!==([12,7,12,7][Number(s.text.match(/\d+/g)?.at(-1)||0)]))){} // checked explicitly below
if(measurement.seatScores.map(x=>x.number).join(',')!=='12,7,12,7')failures.push('wrong seat scores');
if(measurement.trickCards!==4)failures.push('wrong four actual trick cards');
if(measurement.scrollWidth>measurement.innerWidth+8)failures.push('horizontal doc overflow '+(measurement.scrollWidth-measurement.innerWidth));
if(measurement.scoreOverflow)failures.push('scoreboard internal horizontal overflow');
if(score&&(score.left<-1||score.right>w+1))failures.push('scoreboard outside screen');
if(lt&&(lt.left<-1||lt.right>w+1))failures.push('last trick outside screen');
if(overlap(score,lt)>5)failures.push('score-last trick overlap');
if(overlap(score,measurement.bidsRect)>5)failures.push('score obscures bid options');
if(overlap(measurement.handRect,measurement.bidsRect)>3)failures.push('hand overlaps bid options');
if(measurement.blockedBidButtons?.length)failures.push('bid buttons obstructed from touch: '+measurement.blockedBidButtons.map(x=>x.text).join(','));
if(overlap(measurement.handRect,measurement.nameRects?.[0])>3)failures.push('hand obscures own player name');
if(overlap(measurement.handRect,measurement.playerRects?.[1])>3)failures.push('hand obscures right player seat');
if(overlap(measurement.handRect,measurement.playerRects?.[3])>3)failures.push('hand obscures left player seat');
if(overlap(score,measurement.bidHeadingRect)>5)failures.push('score obscures bid heading');
if(overlap(score,measurement.bidEyebrowRect)>5)failures.push('score obscures bid eyebrow');
if(overlap(score,measurement.nameRects?.[2])>5)failures.push('score obscures top player name');
if(overlap(score,measurement.menuRect)>5)failures.push('score overlaps top toolbar');
if(measurement.scrollHeight>vp.h+2)failures.push('vertical page overflow '+(measurement.scrollHeight-vp.h));
if(measurement.handCards.length!==13)failures.push('not all 13 hand cards rendered: '+measurement.handCards.length);
if(measurement.handClipped.length)failures.push('13-card hand not fully visible without swipe: '+measurement.handClipped.length);
if(measurement.handSweep?.maxScroll>3)failures.push('hand still has horizontal scrolling '+measurement.handSweep.maxScroll);
for(const [name,rect] of [['score',score],['last trick',lt],['hand',measurement.handRect],['table',measurement.tableRect],['toolbar',measurement.menuRect],...measurement.nameRects.map((r,i)=>['seat name '+i,r])]){
 if(rect&&(rect.top<0||rect.bottom>vp.h+1))failures.push(name+' outside one phone screen: '+Math.round(rect.top)+'..'+Math.round(rect.bottom));
}
if(measurement.handClipped?.length&&process.env.ALLOW_OLD_SCROLL_BEHAVIOR==='1'){
 const sweep=measurement.handSweep;
 if(!sweep||!['auto','scroll'].includes(sweep.overflowX)||sweep.maxScroll<20)
  failures.push('hand clipped with no horizontal scrolling');
 else {
  const first=sweep.sweep.some(p=>p.first&&p.first.left>=measurement.handRect.left-5&&p.first.right<=measurement.handRect.right+5);
  const last=sweep.sweep.some(p=>p.last&&p.last.left>=measurement.handRect.left-5&&p.last.right<=measurement.handRect.right+5);
  if(!first||!last)failures.push('hand first or last card cannot be reached by horizontal swipe');
 for(const [name,card] of [['first',sweep.sweep[0].first],['last',sweep.sweep.find(z=>z.p===1)?.last]]){
   if(card&&(card.top<measurement.handRect.top-3||card.bottom>measurement.handRect.bottom+3))
     failures.push(name+' fan card vertically cut at hand edge');
 }
 }
}
if(measurement.cardClipped)failures.push('zero-sized trick card');
if(measurement.hiddenNames)failures.push('hidden scoreboard labels');
if(errors.length)failures.push('js errors '+errors.join(' | '));
const result={viewport:vp.name,theme,failures,score:measurement.scorePanel,trick:measurement.trickPanel,
scoreTrickOverlap:overlap(score,lt),table:measurement.tableRect,seatScores:measurement.seatScores,
targetRect:measurement.targetRect,scoreOverflow:measurement.scoreOverflow,
docOverflow:measurement.scrollWidth-measurement.innerWidth,
ringExists:measurement.ringExists,trickCards:measurement.trickCards,
playerRects:measurement.playerRects,nameRects:measurement.nameRects,
 bids:measurement.bidsRect,bidButtons:measurement.bidButtons,blockedBidButtons:measurement.blockedBidButtons,center:measurement.centerRect,hand:measurement.handRect,
 handClipped:measurement.handClipped, handCards:measurement.handCards,handSweep:measurement.handSweep,
 warnings,missing,errors};
all.push(result);
await pg.screenshot({path:path.join(out,vp.name+'-theme'+theme+'.png'),fullPage:true,animations:'disabled'});
if(vp.name==='390x844'&&(theme==='1'||theme==='3')){
 const before=await pg.$eval('.approved-turn-arc',e=>parseFloat(e.style.strokeDashoffset));
 await new Promise(done=>setTimeout(done,1200));
 const after=await pg.$eval('.approved-turn-arc',e=>parseFloat(e.style.strokeDashoffset));
 result.ringProgress={before,after,progress:after-before};
 if(!(after>before&&after-before<10))
  result.failures.push('30-second clock ring not decreasing visibly from start');
}
if(vp.name==='320x740'&&(theme==='1'||theme==='3')){
 const wanted=theme==='1'?13:8;
 try {
  await pg.click('[data-bid="'+wanted+'"]',{timeout:6000});
  const bidResult=await pg.evaluate(()=>({bid:active.state.bid,phase:active.state.phase,scores:[...active.state.scores]}));
  result.bidClick={wanted,...bidResult};
  if(bidResult.bid!==wanted||bidResult.scores.join(',')!=='12,7')
   result.failures.push('physical click on bid '+wanted+' did not update state without mutating score');
 }catch(e){result.failures.push('physical bid click failed: '+String(e).slice(0,140));}
}
console.log('MOBILE_CASE '+JSON.stringify(result));
if((vp.name==='390x844'&&(theme==='3'||theme==='1'))||(vp.name==='320x740'&&theme==='3')){
 const sample=await pg.screenshot({type:'jpeg',quality:48,fullPage:false});
 console.log('QA_MOBILE_JPEG_'+vp.name.replace('x','_')+'_THEME'+theme+'_START:'+sample.toString('base64')+':QA_MOBILE_JPEG_END');
}
}catch(e){all.push({viewport:vp.name,theme,fatal:String(e.stack||e).slice(0,1500)});console.error('CASE_FATAL '+vp.name+' '+theme+' '+String(e.stack||e));}
finally{await pg.close();}
}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(all,null,2));
const summary={total:all.length,failed:all.filter(x=>x.fatal||x.failures?.length).length,firstFailures:all.filter(x=>x.fatal||x.failures?.length).map(x=>({vp:x.viewport,theme:x.theme,fatal:x.fatal,failures:x.failures})).slice(0,30)};
console.log('MOBILE_QA_SUMMARY '+JSON.stringify(summary));
if(summary.failed)process.exitCode=1;
}finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
