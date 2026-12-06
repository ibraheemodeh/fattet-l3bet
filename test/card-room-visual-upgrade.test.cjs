const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const app=fs.readFileSync('src/app.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
const bundle=fs.readFileSync('scripts/bundle.cjs','utf8');
const srcBegin=app.indexOf('function card(c,opts={})');
const srcEnd=app.indexOf('\nfunction tableHandAttrs(',srcBegin);
assert.ok(srcBegin>0&&srcEnd>srcBegin,'Find actual game card renderer');
const C={
 label:c=>({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r)),
 suitName:{H:'كبة',D:'ديناري',C:'سنك',S:'بستوني',R:'جوكر أحمر',B:'جوكر أسود'},
 symbol:{H:'♥',D:'♦',C:'♣',S:'♠',R:'★',B:'★'}
};
const draw=vm.runInNewContext(app.slice(srcBegin,srcEnd)+'\ncard;',{C});

test('single owner-approved clean card design for all 52 standard cards',()=>{
 const all=[];
 for(const suit of ['S','H','D','C'])for(let rank=2;rank<=14;rank++){
  const html=draw({id:suit+rank,s:suit,r:rank},{attr:'data-card="'+suit+rank+'"'});
  all.push(html);
  assert.match(html,/class="playing-card clean-deck-card /,'one unified card renderer');
  assert.match(html,/class="clean-card-center"/,'one centered suit');
  assert.ok(html.includes('>'+C.symbol[suit]+'</b>'),'correct centerpiece');
  assert.ok(html.includes('data-card="'+suit+rank+'"'),'unchanged gameplay attributes');
  assert.ok(html.includes('aria-label="'+C.label({r:rank})+' '+C.suitName[suit]+'"'),'accessible rank and suit');
  assert.doesNotMatch(html,/royal-portrait|royal-face|royal-art|pip-art|card-pips|card-royal|classic-deck-card|<img\b/,'no obsolete art');
 }
 assert.equal(all.length,52);
});

test('J Q K and Ace use lettering + one large suit, not human portrait art',()=>{
 for(const suit of ['S','H','D','C'])for(const rank of [11,12,13,14]){
  const html=draw({s:suit,r:rank,id:suit+rank});
  assert.match(html,new RegExp('<span class="card-corner">'+C.label({r:rank})+'<i>'));
  assert.equal((html.match(/class="clean-card-center"/g)||[]).length,1);
  assert.equal((html.match(/<svg|<img|<canvas/g)||[]).length,0);
 }
});

test('special jokers share the same layout without a second card skin',()=>{
 for(const suit of ['R','B']){
  const html=draw({s:suit,r:0,id:suit+'J'});
  assert.match(html,/clean-deck-card/);
  assert.match(html,/clean-card-center/);
 }
});

test('only approved card style is permitted and old saved styles migrate',()=>{
 assert.match(app,/cardStyle:'clean'/);
 assert.match(app,/p\.cardStyle='clean'/);
 assert.match(app,/body\.cardStyle='clean'/);
 assert.doesNotMatch(app,/settingSelect\('cardStyle'/);
 assert.doesNotMatch(app,/cardStyle:f\.get\('cardStyle'\)/);
 for(const old of ['royalCardArt','pipCardArt','classicDeckSrc','CLASSIC_CARDS','REFINED_CARDS']){
  assert.doesNotMatch(app,new RegExp(old));
  assert.doesNotMatch(bundle,new RegExp(old));
 }
 assert.doesNotMatch(css,/Authentic English-pattern cards — standard CC0 deck/);
});

test('hand state, hints, dimming, selected cards and publicly revealed doubles survive',()=>{
 const card={s:'H',r:12,id:'H12'};
 const html=draw(card,{selected:true,hint:true,dim:true,doubled:true,disabled:true,
   attr:'data-card="H12" data-trix-doubled-hand="true"'});
 for(const token of ['picked','hinted','dim','trix-card-doubled','disabled','data-trix-doubled-hand','ورقة مدبّلة','trix-double-mark']){
  assert.ok(html.includes(token),'Missing '+token);
 }
 const secret=draw(card,{doubled:false,attr:'data-card="H12"'});
 assert.doesNotMatch(secret,/trix-double-mark|ورقة مدبّلة/);
 assert.match(app,/function trixIsPublicDouble/);
 assert.match(app,/s\.closedDoubling&&s\.phase==='double'/);
 assert.match(css,/\.playing-card\.clean-deck-card\.trix-card-doubled/);
});

test('approved card size remains responsive without modifying table geometry',()=>{
 assert.match(css,/ONE APPROVED DECK — 2026-12-06/);
 assert.match(css,/\.playing-card\.clean-deck-card>b\.clean-card-center/);
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/\.felt-table \.trix-seat-doubles>.*clean-deck-card/);
 assert.match(css,/Fattet L3bet 2026 card-room visual refresh/);
});
