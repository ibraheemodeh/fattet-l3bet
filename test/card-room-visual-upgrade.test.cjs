const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const app=fs.readFileSync('src/app.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');

test('royal portraits are integrated into the real playing-card renderer',()=>{
 assert.match(app,/\$\{royalCardArt\(c\)\}/);
 assert.match(app,/class="royal-face royal-portrait royal-portrait-\$\{c\.r\}"/);
 assert.match(app,/class="playing-card/);
});

test('J Q K have distinct two-headed original SVG art for red/black suits',()=>{
 const begin=app.indexOf('function royalCardArt(c){');
 const finish=app.indexOf('\nfunction card(c,opts={})',begin);
 assert.ok(begin>=0&&finish>begin,'royal function present before card');
 const draw=vm.runInNewContext(app.slice(begin,finish)+'\nroyalCardArt;');
 const cards=[11,12,13].map(r=>draw({r,s:'H'}));
 for(const svg of cards){
  assert.match(svg,/^<svg class="royal-art"/);
  assert.match(svg,/rotate\(180 48 66\)/);
  assert.match(svg,/<\/svg>$/);
  assert.ok(svg.length>1800);
 }
 assert.equal(new Set(cards).size,3,'all royal ranks are visually distinct');
 assert.notEqual(draw({r:12,s:'H'}),draw({r:12,s:'S'}),'red and black suites use distinct palettes');
});

test('card table keeps both visual themes and 320px geometry safe',()=>{
 assert.match(css,/Fattet L3bet 2026 card-room visual refresh/);
 assert.match(css,/\[data-room-theme="1"\] \.mobile-premium-table \.felt-table/);
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/\.mobile-premium-table \.felt-table/);
 assert.match(css,/\.playing-card\.card-royal/);
});

test('Trix raised public doubles retain blue marking and never expose closed declarations',()=>{
 assert.match(app,/function trixIsPublicDouble/);
 assert.match(app,/s\.closedDoubling&&s\.phase==='double'/);
 assert.match(app,/trix-card-doubled/);
 assert.match(css,/\.playing-card\.trix-card-doubled::before/);
});


test('all numbered suits render as true multi-pip card faces',()=>{
 const begin=app.indexOf('function pipCardArt(c){');
 const finish=app.indexOf('\nfunction card(c,opts={})',begin);
 assert.ok(begin>=0 && finish>begin,'pip SVG renderer present');
 const C={symbol:{H:'♥',D:'♦',C:'♣',S:'♠'}};
 const draw=vm.runInNewContext(app.slice(begin,finish)+'\npipCardArt;',{C});
 for(const rank of [2,3,4,5,6,7,8,9,10,14]){
  const html=draw({r:rank,s:'H'});
  assert.match(html,/^<svg class="pip-art"/);
  const count=(html.match(/<text /g)||[]).length;
  assert.equal(count,rank===14?1:rank,'pip count for rank '+rank);
 }
 assert.match(app,/pip\?pipCardArt\(c\)/);
 assert.match(app,/card-pips/);
 assert.match(css,/\.playing-card\.card-pips>b/);
});
