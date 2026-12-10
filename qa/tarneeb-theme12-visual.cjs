'use strict';
const puppeteer=require('puppeteer-core');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const out='test-output/tarneeb-theme12';
fs.mkdirSync(out,{recursive:true});
const chrome=process.env.CHROME_BIN||'/usr/bin/google-chrome';
const url='http://127.0.0.1:8765/play-tarneeb-trump-symbol-beside-bidder-20261210.html';
const sizes=[{name:'phone320',w:320,h:740},{name:'phone390',w:390,h:844},{name:'tablet768',w:768,h:1024},{name:'pc1366',w:1366,h:768}];
const measurements=[];
const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const vp of sizes)for(const theme of ['1','2']){
  const page=await browser.newPage();
  await page.setViewport({width:vp.w,height:vp.h,deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'networkidle0',timeout:45000});
  await page.evaluate(()=>{
    createGame('tarneeb',{target:41,randomDealer:false});
    const s=active.state;
    s.lastTrick=Array.from({length:4},(_,p)=>({p,card:s.hands[p][0]}));
    s.lastTrickWinner=2;
    s.turn=0;
    active.turnClock=null;
    render();
  });
  await page.evaluate(t=>{document.body.dataset.roomTheme=t;},theme);
  await page.waitForSelector('.last-trick-panel .last-trick-layout-4 .last-trick-play');
  const m=await page.evaluate(()=>{
   const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
   const table=document.querySelector('.table-area.mobile-premium-table>.felt-table');
   const player=table.querySelector('.player-1');
   const name=table.querySelector('.player-1 .player-details>b');
   const grid=document.querySelector('.last-trick-panel .last-trick-cards.last-trick-layout-4');
   const panel=document.querySelector('.last-trick-panel');
   const score=document.querySelector('.approved-six-score-panel');
   const arc=document.querySelector('.approved-turn-arc');
   const fan=table.querySelector('.player-1 .mobile-opponent-fan--1');
   const topSeat=table.querySelector('.player-2');
   const topFan=topSeat?.querySelector('.mobile-opponent-fan--2');
   const topName=topSeat?.querySelector('.player-details>b');
   const bids=document.querySelector('.tarneeb-bid-options');
   const auctionHeading=document.querySelector('.table-center .center-panel>h2');
   const auctionEyebrow=document.querySelector('.table-center .center-panel>.eyebrow');
   return {tableBg:getComputedStyle(table).backgroundImage,playerBg:getComputedStyle(player).backgroundImage,
      currentBorder:getComputedStyle(table.querySelector('.player.current')).borderColor,
      fontSize:parseFloat(getComputedStyle(name).fontSize),cardCount:grid.querySelectorAll('.last-trick-play>.playing-card').length,
      grid:rect(grid),panel:rect(panel),player:rect(player),fan:fan?rect(fan):null,score:score?rect(score):null,topSeat:topSeat?rect(topSeat):null,topFan:topFan?rect(topFan):null,topName:topName?rect(topName):null,bids:bids?rect(bids):null,heading:auctionHeading?rect(auctionHeading):null,eyebrow:auctionEyebrow?rect(auctionEyebrow):null,
      screen:innerWidth,scrollWidth:document.documentElement.scrollWidth,
      arcOffset:arc?parseFloat(arc.style.strokeDashoffset):null,
      stateScores:active.state.scores.slice(),phase:active.state.phase};
  });
  if(theme==='1')assert.match(m.tableBg,/rgb\(40, 105, 80\)/,'Theme 1 green felt');
  if(theme==='2') {
    assert.match(m.tableBg,/rgb\(130, 60, 82\)/,'Theme 2 burgundy felt');
    assert.match(m.playerBg,/rgb\(83, 48, 66\)/,'Theme 2 seat burgundy');
  }
  assert.equal(m.cardCount,4,'must render four real last trick cards');
  if(vp.w<=360)assert.ok(Math.abs(m.grid.height-129)<1.5,'320px last trick grid must be 129px');
  if(vp.w<=360){
    assert.ok(m.topName&&m.topName.height<36,'320px partner name must not wrap vertically');
    assert.ok(m.topFan&&m.bids&&overlap(m.topFan,m.bids)<1,'320px top card backs must not overlap bid buttons');
    assert.ok(m.heading&&m.topFan&&overlap(m.topFan,m.heading)<1,'320px auction heading must not collide with partner card backs');
    assert.ok(m.heading&&m.topSeat&&overlap(m.topSeat,m.heading)<1,'320px auction heading must not collide with partner name');
  }
  if(vp.w<=650)assert.ok(m.fontSize>=9.9,'phone side name should be at least 10px');
  assert.deepEqual(m.stateScores,[0,0],'theme must not change team totals');
  assert.equal(errors.length,0,'No JavaScript page errors');
  await page.screenshot({path:path.join(out,theme+'-'+vp.name+'.png'),fullPage:true});
  if(vp.w<=390){
    const logRect=await page.evaluate(t=>{
      const s=active.state;s.auction=[{p:2,bid:8},{p:1,bid:null}];s.bidder=2;s.bid=8;
      render();document.body.dataset.roomTheme=t;
      const el=document.querySelector('.tarneeb-auction-log');
      if(!el)return null;
      const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
    },theme);
    assert.ok(logRect,'Auction history should appear when bidding is underway');
    assert.ok(overlap(logRect,m.topSeat)<1,'Auction history must not cover partner name');
    assert.ok(overlap(logRect,m.topFan)<1,'Auction history must not cover partner card backs');
    await page.screenshot({path:path.join(out,theme+'-'+vp.name+'-auction-log.png'),fullPage:true});
  }
  const ringBefore=await page.$eval('.approved-turn-arc',e=>parseFloat(e.style.strokeDashoffset));
  await new Promise(resolve=>setTimeout(resolve,1200));
  const ringAfter=await page.$eval('.approved-turn-arc',e=>parseFloat(e.style.strokeDashoffset));
  assert.ok(ringAfter>ringBefore && ringAfter-ringBefore<10,'30s ring must decrease smoothly from full');
  measurements.push({theme,viewport:vp.name,...m,ringBefore,ringAfter,
    overlapLastTrickSide:overlap(m.panel,m.player),
    overlapFanSide:m.fan?overlap(m.fan,m.player):null,
    pageErrors:errors});
  await page.close();
 }
 fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify(measurements,null,2));
 console.log('PASS: '+measurements.length+' responsive snapshots, 4 real trick cards, 30s clock progression, computed theme colors and name readability');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
