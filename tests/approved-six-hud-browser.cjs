'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const file=path.resolve(__dirname,'../preview/approved-six-seat-results-20261208.html');
const url=process.env.PREVIEW_URL||pathToFileURL(file).href;
const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(fs.existsSync);
assert.ok(chrome,'Chrome not found');
const games=[
{id:'tarneeb',className:'tarneeb',kind:'tarneeb',bid:true,trix:false,timed:false},
{id:'syrian',className:'syrian',kind:'syrian',bid:true,trix:false,timed:false},
{id:'400',className:'400',kind:'400',bid:true,trix:false,timed:false},
{id:'trix-complex',className:'trix-complex',kind:'trix',bid:false,trix:true,timed:false},
{id:'trix-complex-partner',className:'trix-complex-partner',kind:'trix',bid:false,trix:true,timed:true},
{id:'trix-partner',className:'trix-partner',kind:'trix',bid:false,trix:true,timed:false}
];
const screens=[{width:1440,height:900},{width:768,height:1024},{width:390,height:844},{width:320,height:720}];
const shotdir=path.resolve(__dirname,'../test-artifacts');fs.mkdirSync(shotdir,{recursive:true});
function center(a){return {x:a.x+a.width/2,y:a.y+a.height/2}}
/* Score calculation regression: each box belongs to its seat/player, not the
 * local human's score copied across every kingdom as in the discarded prototype. */
function checkHistoricalScoreCards(){
 const html=fs.readFileSync(file,'utf8');
 const start=html.indexOf('function trixKingdomResults(s){');
 const end=html.indexOf('function tableCards(s){',start);
 assert.ok(start>0&&end>start,'Trix kingdom result function missing');
 const fn=new Function('Trix','esc','name',html.slice(start,end)+'return trixKingdomResults;')(
  {labels:{complex:'كمبلكس',sequence:'تركس'}},
  v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;'),
  p=>['أنا','عمر','ليان','سامي'][p]
 );
 const game={
  kind:'trix',variant:'trix-complex-partner',complex:true,partner:true,
  kingdom:2,king:1,contract:'complex',phase:'contract',
  scores:[125,150,75,150],
  history:[
   {contract:'complex',delta:[-75,0,-25,100]},
   {contract:'sequence',delta:[200,150,100,50]}
  ]
 };
 const markup=fn(game);
 const cards=[...markup.matchAll(/<li class="kingdom-result-row[^]*?(?=<\/li>)/g)];
 assert.equal(cards.length,4,'four score boxes required');
 const pScores=[125,150,75,150];
 for(const p of [0,1,2,3]){
  const matched=cards.find(m=>m[0].includes('data-kingdom-owner="'+p+'"'));
  assert.ok(matched,'missing owner seat '+p);
  assert.ok(matched[0].includes('data-results-player="'+p+'"'),'missing personal score '+p);
  const expected=(pScores[p]>0?'+':'')+pScores[p];
  assert.ok(matched[0].includes('>'+expected+'</output>'),'wrong owner cumulative score '+p);
 }
 assert.equal((cards[0][0].match(/data-contract-status="done"/g)||[]).length,2,'first kingdom should have two completed contracts');
 assert.equal((cards[1][0].match(/data-contract-status="done"/g)||[]).length,0,'second kingdom should be unplayed');
 console.log('PASS historical-score ownership and contract status');
}
async function run(){
 checkHistoricalScoreCards();
 const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let passed=0,checked=[];
 try {
 for(const vp of screens)for(const g of games) {
  const context=await browser.newContext({viewport:vp,deviceScaleFactor:1});
  const page=await context.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(e.message));
  try{
   await page.goto(url,{waitUntil:'load',timeout:40000});
   await page.locator('[data-page="library"]').first().click();
   await page.locator('[data-launch="'+g.id+'"]').first().click();
   const body=page.locator('body[data-active-game="'+g.id+'"]');
   await body.waitFor({state:'attached'});
   const score=page.locator('.game-toolbar .scoreboard');
   const allSeats=page.locator('.felt-table .player');
   assert.equal(await allSeats.count(),4,g.id+' four player seats');
   const rings=page.locator('[data-game05-turn-ring]');
   if(g.timed){
    await rings.first().waitFor({state:'attached',timeout:6000});
    assert.equal(await rings.count(),1,'Game05 must have exactly one clock');
    const secs=Number(await rings.first().getAttribute('data-turn-seconds'));
    assert.ok(secs>=1&&secs<=20,'Game05 clock must begin within 20 seconds');
   } else {
    assert.equal(await rings.count(),0,g.id+' must not unexpectedly enable Game05 timer');
   }
   if(g.trix){
    assert.equal(await score.count(),0,'Trix must keep kingdom results on table not top toolbar');
    const panel=page.locator('.kingdom-results-panel');
    await panel.first().waitFor({state:'visible',timeout:7000});
    assert.equal(await panel.locator('.kingdom-mini-card').count(),4,'Four kingdom cards');
    assert.equal(await panel.locator('[data-results-player]').count(),4,'Four individual score counters');
    assert.equal(await panel.locator('[data-kingdom-number]').count(),4,'Four kingdom labels');
    const values=await panel.locator('[data-results-player]').evaluateAll(els=>els.map(x=>Number(x.textContent)));
    assert.deepEqual(values,[0,0,0,0],'Initial scores should be zero');
    const pair=page.locator('.trix-summary-pair');
    const last=pair.locator('.last-trick-panel,.trix-empty-last-trick');
    assert.equal(await last.count(),1,'Last Trick companion panel');
    const left=await panel.boundingBox(),right=await last.boundingBox();
    assert.ok(left&&right,'both panels visible');
    assert.ok(left.x+left.width<=right.x+2, 'Results must be physically LEFT of last trick '+vp.width+' '+JSON.stringify({left,right}));
    assert.ok(left.x>=-1 && right.x+right.width<=vp.width+1,'Both boxes must stay in screen '+vp.width+' '+JSON.stringify({left,right}));
    const cardCenters=await panel.locator('[data-kingdom-owner]').evaluateAll(els=>els.map(el=>{
      const rect=el.getBoundingClientRect();return {p:Number(el.dataset.kingdomOwner),x:rect.x+rect.width/2,y:rect.y+rect.height/2,width:rect.width,height:rect.height}
    }));
    const c=Object.fromEntries(cardCenters.map(x=>[x.p,x]));
    assert.ok(c[2].y<c[1].y && c[1].y<c[0].y,'top (2), middle (1/3), bottom (0) seating');
    assert.ok(c[3].x<c[2].x && c[2].x<c[1].x,'left (3), top (2), right (1) seating');
    for(let i=0;i<cardCenters.length;i++)for(let j=i+1;j<cardCenters.length;j++){
      const a=cardCenters[i],b=cardCenters[j],dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
      assert.ok(dx>Math.min(a.width,b.width)*.6||dy>Math.min(a.height,b.height)*.6,'Kingdom card overlap');
    }
    assert.equal(await page.locator('.felt-table .player-counter').count(),4,'Trix signed round counters');
    const allLabels=await page.locator('.felt-table .player-counter').allTextContents();
    assert.ok(allLabels.every(x=>x.includes('نقاط الجولة')),'Trix must not show bid/trick ratios as if Tarneeb');
    const first=await panel.locator('[data-kingdom-owner]').first().evaluate(el=>({contractCount:el.querySelectorAll('.kingdom-contract-mark').length}));
    assert.equal(first.contractCount,g.id==='trix-partner'?5:2,'contract count matches rules');
    if(vp.width===1440||vp.width===390)
      if(g.id==='trix-complex-partner')console.log('SEAT_RESULT_IMAGE_'+vp.width+'='+ (await pair.screenshot({path:path.join(shotdir,g.id+'-'+vp.width+'.png'),animations:'disabled'})).toString('base64')); else if((g.id==='tarneeb'&&vp.width===1440)||(g.id==='400'&&vp.width===390))console.log('NONTRIX_IMAGE_'+g.id+'_'+vp.width+'='+(await pair.screenshot({path:path.join(shotdir,g.id+'-'+vp.width+'.png'),animations:'disabled'})).toString('base64')); else await pair.screenshot({path:path.join(shotdir,g.id+'-'+vp.width+'.png'),animations:'disabled'});
   }else{
    assert.equal(await page.locator('.kingdom-results-panel').count(),0,'Tarneeb/400 must not show kingdoms');
    assert.equal(await score.count(),0,'Scoreboard must move off toolbar to upper-left felt corner');
    const panel=page.locator('[data-approved-score-panel]');
    await panel.waitFor({state:'visible',timeout:8000});
    const pair=page.locator('.trix-summary-pair');
    const last=pair.locator('.last-trick-panel,.trix-empty-last-trick');
    assert.equal(await last.count(),1,'Last Trick must remain opposite upper-left results');
    const left=await panel.boundingBox(),right=await last.boundingBox();
    assert.ok(left&&right&&left.x+left.width<=right.x+2,g.id+' scoreboard left of Last Trick '+vp.width+' '+JSON.stringify({left,right}));
    assert.ok(left.x>=-1&&right.x+right.width<=vp.width+1,g.id+' two result boxes within viewport');
    if(g.id==='tarneeb'){
     assert.equal(await panel.locator('[data-score-team-total]').count(),2,'Tarneeb has two TEAM totals');
     assert.equal(await panel.locator('[data-score-total]').count(),0,'Tarneeb must not invent four individual match totals');
     assert.equal(await page.locator('.player-counter').count(),4,'Tarneeb per-seat eaten tricks');
    }else{
     const cards=panel.locator('[data-score-seat]');
     assert.equal(await cards.count(),4,g.id+' results for four players');
     const positions=await cards.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {p:Number(el.dataset.scoreSeat),x:r.x+r.width/2,y:r.y+r.height/2}}));
     const c=Object.fromEntries(positions.map(x=>[x.p,x]));
     assert.ok(c[2].y<c[1].y&&c[1].y<c[0].y,g.id+' seat order vertical top/right/bottom');
     assert.ok(c[3].x<c[2].x&&c[2].x<c[1].x,g.id+' seat order left/top/right');
     if(g.id==='400'){
      assert.equal(await panel.locator('[data-400-team-total]').count(),2,'400 two team totals');
      assert.equal(await page.locator('.player-counter').count(),4,'400 per-seat bid vs tricks');
      const labels=await page.locator('.player-counter').allTextContents();
      assert.ok(labels.every(x=>x.includes('أكلات / طلب')),'400 only bid/trick counters');
     }else{
      assert.equal(await page.locator('.syrian-trick-badge').count(),4,'Syrian personal tricks / bid');
      const labels=await page.locator('.syrian-trick-badge').allTextContents();
      assert.ok(labels.every(x=>x.includes('أكلات / طلب')),'Syrian counters preserved');
     }
    }
    if(vp.width===1440||vp.width===390){
      const photo=await pair.screenshot({path:path.join(shotdir,g.id+'-'+vp.width+'.png'),animations:'disabled'});
      if((g.id==='tarneeb'&&vp.width===1440)||(g.id==='400'&&vp.width===390))console.log('NONTRIX_IMAGE_'+g.id+'_'+vp.width+'='+photo.toString('base64'));
    }

   }
   assert.deepEqual(errs,[],g.id+' runtime page errors');
   checked.push(g.id+'@'+vp.width);passed++;
  }finally{await context.close()}
 }
 console.log('CHECKED_ALL '+JSON.stringify(checked));
 console.log('PASS_ALL '+passed+' approved-games viewport/table/counter/timer checks');
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exit(1)});
