'use strict';
// Render actual Game04 suit stacks, actual opponent backs, actual seat count
// and actual public-doubling card functions. Example states are illustrative.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','..');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'src/styles.css'),'utf8');
const C=require(path.join(root,'src/engines/cards.js'));
function bodyOf(from,to){
 const a=app.indexOf(from),b=app.indexOf(to,a+from.length);
 if(a<0||b<a)throw Error('Production renderer not found: '+from);
 return app.slice(a,b);
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=['أنت','عمر','ليان','سامي'],name=p=>names[p];
const shared={C,esc,name};
const drawBoard=vm.runInNewContext(bodyOf('function trixSequenceBoard(s){','\nfunction sequenceBoard(s)')+'\ntrixSequenceBoard;',shared);
const drawCard=vm.runInNewContext(bodyOf('function card(c,opts={})','\nfunction tableHandAttrs(')+'\ncard;',shared);
// This standalone preview evaluates the production functions in an isolated VM.
// Include publicHand because the shared badge calls it after the cross-game UI update.
const drawCount=vm.runInNewContext(bodyOf('function publicHand(s,p){','\nfunction player(s,p)')+'\ntrixSeatHandBadge;',shared);
const drawFans=vm.runInNewContext(bodyOf('function mobileOpponentFans(s){','\nfunction tableCards(s)')+'\nmobileOpponentFans;',shared);
const drawDoubles=vm.runInNewContext(bodyOf('function trixSeatDoubles(s,p){','\nfunction tarneebRoundHud(s)')+'\ntrixSeatDoubles;',{...shared,card:drawCard});
const stages=[
 {title:'بداية تركيب الورق',board:{S:{lo:11,hi:12},H:{lo:10,hi:11},D:{lo:11,hi:11}},counts:[12,12,12,11],phase:'sequence'},
 {title:'ترتيب منتصف اللعب',board:{S:{lo:8,hi:12},H:{lo:9,hi:13},D:{lo:10,hi:11},C:{lo:11,hi:11}},counts:[10,10,10,9],phase:'sequence'},
 {title:'ترتيب شبه مكتمل',board:{S:{lo:5,hi:14},H:{lo:2,hi:12},D:{lo:8,hi:14},C:{lo:7,hi:13}},counts:[5,4,4,4],phase:'sequence'},
 {title:'التدبيل العلني في طلبة كمبلكس',board:{},counts:[10,10,10,10],phase:'play',
  contract:'complex',doubles:{H13:1,S12:2,D12:3}}
];
const styles=[
'html{scroll-behavior:smooth}',
'body[data-page="game"]{margin:0;min-width:0;overflow-x:hidden;background:#142b21;color:#f4e8d2;font-family:Tahoma,"Segoe UI",sans-serif}',
'body[data-page="game"] .visual-gallery{box-sizing:border-box;max-width:1250px;margin:0 auto;padding:38px 18px 48px}',
'body[data-page="game"] .visual-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:42px}',
'body[data-page="game"] .visual-stage{min-width:0;padding:25px 18px 30px;border:1px solid #81755d4b;border-radius:19px;background:#1d3d30}',
'body[data-page="game"] .visual-stage .felt-table.wide-center{position:relative;box-sizing:border-box;width:100%;max-width:550px;min-height:500px;margin:18px auto 20px;border:6px solid #836b49;border-radius:45px;background:radial-gradient(ellipse at center,#26775c,#144834 75%,#0f3428);box-shadow:none!important}',
'body[data-page="game"] .visual-stage .felt-table.wide-center .table-center{inset:45px 15px 35px;display:grid;place-items:center}',
'body[data-page="game"] .visual-stage .trix-sequence-board{max-width:390px}',
'body[data-page="game"] .visual-stage .felt-table>.player>.player-counter{display:none}',
'body[data-page="game"] .demo-trick-cards{display:flex;gap:14px;justify-content:center;align-items:center;flex-wrap:wrap}',
'body[data-page="game"] .demo-trick-cards>.playing-card{width:65px;min-width:65px;height:92px;transform:none!important}',
'body[data-page="game"] .visual-footer{margin:15px auto 0;text-align:center;line-height:1.8;color:#cbd5c9;font-size:12px}',
'body[data-page="game"] .visual-footer a{display:inline-block;margin:12px 5px 4px;padding:12px 17px;background:#e2c58c;color:#183429;border-radius:10px;font-size:14px;font-weight:800;text-decoration:none}',
'@media(min-width:1060px){body[data-page="game"] .visual-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:30px}}',
'@media(max-width:650px){body[data-page="game"] .visual-gallery{padding:25px 7px 30px}body[data-page="game"] .visual-grid{gap:34px}body[data-page="game"] .visual-stage{padding:22px 5px 23px}body[data-page="game"] .visual-stage .felt-table.wide-center{min-height:470px!important;border-width:4px;margin-top:24px;margin-bottom:20px;border-radius:25px}body[data-page="game"] .visual-stage .felt-table.wide-center .table-center{inset:52px 9px 38px}body[data-page="game"] .visual-stage .felt-table>.player-1{right:12px!important}body[data-page="game"] .visual-stage .felt-table>.player-3{left:12px!important}}',
'@media(max-width:360px){body[data-page="game"] .visual-stage .felt-table.wide-center{min-height:460px!important}body[data-page="game"] .visual-stage .felt-table>.player-1{right:14px!important}body[data-page="game"] .visual-stage .felt-table>.player-3{left:14px!important}}'
].join('\n');
const boards=stages.map((v,i)=>{
 const s={kind:'trix',variant:'trix-complex',closedDoubling:true,
  phase:v.phase,contract:v.contract||'sequence',board:v.board,doubles:v.doubles||{},
  hands:v.counts.map(n=>Array.from({length:n},()=>({})))};
 const seats=[0,1,2,3].map(p=>
  '<div class="player player-'+p+'"><span class="avatar">'+names[p].slice(0,1)+'</span>'+
  '<div class="player-details"><b>'+names[p]+'</b></div>'+drawCount(s,p)+
  drawDoubles(s,p)+'</div>').join('');
 let center;
 if(v.phase==='sequence'){
  center=drawBoard(s);
  const played=Object.values(v.board).reduce((n,x)=>n+x.hi-x.lo+1,0);
  if(!center.includes('data-trix-seq-total="'+played+'"'))throw Error('Trix board inconsistent');
 }else{
  center='<div class="demo-trick-cards">'+
  drawCard({id:'S10',s:'S',r:10},{disabled:true})+
  drawCard({id:'D9',s:'D',r:9},{disabled:true})+
  '</div>';
 }
 const html='<section class="visual-stage" aria-label="'+v.title+'" data-stage="'+i+'">'+
  '<div class="mobile-premium-table"><div class="felt-table wide-center">'+
  drawFans(s)+seats+'<div class="table-center">'+center+'</div></div></div></section>';
 if((html.match(/data-trix-hand-count-seat=/g)||[]).length!==4)throw Error('Missing seat counts');
 if((html.match(/data-fan-seat=/g)||[]).length!==3)throw Error('Missing opponent backs');
 if(i===3&&(html.match(/data-doubled-card=/g)||[]).length!==3)throw Error('Missing declared public doubles');
 return html;
}).join('');
const html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+
'<meta name="viewport" content="width=device-width,initial-scale=1">'+
'<title>فتّة لعبت | اللاعبون وأوراقهم وتدبيلهم</title>'+
'<style>'+css+'</style><style>'+styles+'</style></head>'+
'<body data-page="game" data-active-game="trix-complex" data-room-theme="1" data-theme="emerald">'+
'<main class="visual-gallery"><div class="visual-grid">'+boards+'</div>'+
'<div class="visual-footer">هذه حالات توضيحية: تظهر أوراق الخصوم من الخلف وأعدادها فقط. الأوراق المدبّلة تظهر عند صاحبها بعد إعلان التدبيل، وليس خلال إعلانه السري.'+
'<div><a href="trix-seats-doubles-20261206.html?play=trix-complex">العب تركس كمبلكس</a></div></div>'+
'</main></body></html>';
if((html.match(/data-trix-hand-count-seat=/g)||[]).length!==16)throw Error('Four seats at four demo tables required');
if((html.match(/data-doubled-card=/g)||[]).length!==3)throw Error('Only three PUBLIC example double identities required');
if((html.match(/data-trix-seq-suit=/g)||[]).length!==12)throw Error('3 sequence boards, each 4 suits');
const dest=path.join(root,'dist','trix-layout-showcase.html');
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html);
console.log('Four full Trix table stages with visible seat counts, backs, and post-reveal doubled cards; '+Math.round(Buffer.byteLength(html)/1024)+' KiB');
