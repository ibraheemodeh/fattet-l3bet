const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const app=fs.readFileSync('src/app.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');
const bundler=fs.readFileSync('scripts/bundle.cjs','utf8');

test('rejected stylized court illustrations were replaced',()=>{
 assert.doesNotMatch(app,/function royalCardArt\s*\(/);
 assert.doesNotMatch(app,/function pipCardArt\s*\(/);
 assert.match(app,/function classicDeckSrc\(c\)/);
 assert.match(app,/classic-card-art/);
 assert.match(app,/classic-deck-card/);
});
test('all 52 traditional SVG playing cards are bundled for offline games',()=>{
 const suits=['S','H','D','C'];
 const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
 for(const s of suits)for(const rank of ranks){
  const file='src/assets/cards/'+s+'-'+rank+'.svg';
  assert.ok(fs.existsSync(file),file+' exists');
  const svg=fs.readFileSync(file,'utf8');
  assert.match(svg,/<svg[\s>]/);
  assert.match(svg,/<\/svg>/);
  assert.ok(svg.length>650,'SVG is not an empty placeholder');
 }
 assert.equal(suits.length*ranks.length,52);
 assert.match(bundler,/window\.CLASSIC_CARDS/);
 assert.match(bundler,/Object\.keys\(classicCards\)\.length!==52/);
 assert.match(bundler,/Object\.keys\(refinedCards\)\.length!==52/);
});
test('card source resolves by suit and rank and previews use inline assets',()=>{
 const begin=app.indexOf('function classicDeckSrc(c){');
 const end=app.indexOf('\nfunction card(c,opts={})',begin);
 assert.ok(begin>=0&&end>begin);
 const resolver=vm.runInNewContext(app.slice(begin,end)+'\nclassicDeckSrc;',{
  C:{label:c=>({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r))},
  window:{CLASSIC_CARDS:{'H-Q':'data:image/svg+xml;base64,AAA'}}
 });
 assert.equal(resolver({s:'H',r:12}),'data:image/svg+xml;base64,AAA');
 assert.equal(resolver({s:'S',r:13}),'assets/cards/S-K.svg');
});
test('traditional cards retain selected states, public double blue glow, and both room themes',()=>{
 assert.match(app,/trix-card-doubled/);
 assert.match(app,/opts\.hint/);
 assert.match(app,/opts\.dim/);
 assert.match(app,/opts\.selected/);
 assert.match(app,/function trixIsPublicDouble/);
 assert.match(css,/\.playing-card\.classic-deck-card\.trix-card-doubled/);
 assert.match(css,/\.classic-card-art/);
 assert.match(css,/\[data-room-theme="1"\]/);
 assert.match(css,/@media\(max-width:650px\)/);
});
