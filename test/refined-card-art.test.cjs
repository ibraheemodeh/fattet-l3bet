const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const app=fs.readFileSync('src/app.js','utf8');
const bundle=fs.readFileSync('scripts/bundle.cjs','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
const {enhance}=require('../scripts/refine-classic-deck.cjs');
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];

test('owner-approved English-pattern deck remains the unmodified default',()=>{
 assert.match(app,/cardStyle:'classic'/);
 assert.match(app,/cardStyle\|\|'classic'/);
 assert.match(app,/\['classic','refined','luxury','minimal'\]/);
 assert.match(app,/كلاسيكية معتمدة \(الافتراضي\)/);
 assert.match(app,/كلاسيكية محسّنة — تجربة/);
 assert.match(app,/data-action="toggle-card-art"/);
 assert.match(app,/case 'toggle-card-art'/);
});

test('52 refined cards preserve approved SVG drawings and improve inks symmetrically',()=>{
 let count=0;
 for(const suit of ['S','H','D','C'])for(const rank of ranks){
  const name=suit+'-'+rank+'.svg';
  const source=fs.readFileSync(path.join('src/assets/cards',name),'utf8');
  const dest=fs.readFileSync(path.join('src/assets/cards-refined',name),'utf8');
  assert.equal(dest,enhance(source,suit+'-'+rank),'deterministic recolor for '+name);
  assert.notEqual(dest,source,'derived art differs from source '+name);
  assert.match(dest,/<\/svg>/);
  assert.match(dest,/#FFF9EF/);
  assert.match(dest,/#C7A24E/);
  assert.match(dest,/pointer-events="none"/);
  assert.doesNotMatch(dest,/<script\b|onload\s*=/i);
  count++;
 }
 assert.equal(count,52);
});

test('all Jack, Queen and King court faces keep detail with new ink tones',()=>{
 for(const suit of ['S','H','D','C'])for(const rank of ['J','Q','K']){
  const svg=fs.readFileSync('src/assets/cards-refined/'+suit+'-'+rank+'.svg','utf8');
  assert.ok(svg.length>28000,'engraved face is not simple placeholder: '+suit+rank);
  assert.match(svg,/#2F537C/);
  assert.match(svg,/#C7A24E/);
 }
});

test('approved and refined asset source selection is read-only of game state',()=>{
 const begin=app.indexOf('function classicDeckSrc(c){');
 const end=app.indexOf('\nfunction card(c,opts={})',begin);
 assert.ok(begin>=0&&end>begin);
 const functionSource=app.slice(begin,end)+'\nclassicDeckSrc;';
 const sample={s:'H',r:12};
 const C={label:c=>({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r))};
 const window={CLASSIC_CARDS:{'H-Q':'approved-svg'},REFINED_CARDS:{'H-Q':'refined-svg'}};
 const original=vm.runInNewContext(functionSource,{C,window,data:{profile:{cardStyle:'classic'}}});
 const enhanced=vm.runInNewContext(functionSource,{C,window,data:{profile:{cardStyle:'refined'}}});
 assert.equal(original(sample),'approved-svg');
 assert.equal(enhanced(sample),'refined-svg');
 const fallback=vm.runInNewContext(functionSource,{C,window:{},data:{profile:{cardStyle:'refined'}}});
 assert.equal(fallback(sample),'assets/cards-refined/H-Q.svg');
});

test('two vector decks are bundled offline and blue glow wins over refined gold',()=>{
 assert.match(bundle,/window\.CLASSIC_CARDS/);
 assert.match(bundle,/window\.REFINED_CARDS/);
 assert.match(bundle,/Object\.keys\(refinedCards\)\.length!==52/);
 assert.match(css,/data-card-style="refined"/);
 assert.match(css,/classic-deck-card\.trix-card-doubled/);
 assert.match(app,/function trixIsPublicDouble/);
 assert.match(app,/s\.closedDoubling&&s\.phase==='double'/);
});
