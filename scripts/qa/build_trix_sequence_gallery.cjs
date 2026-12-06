'use strict';
// Read production Trix renderer and stylesheet. No parallel/demo card engine.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','..');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'src/styles.css'),'utf8');
const C=require(path.join(root,'src/engines/cards.js'));
const a=app.indexOf('function trixSequenceBoard(s){');
const b=app.indexOf('\nfunction sequenceBoard(s)',a);
if(a<0||b<a)throw Error('Live Trix sequence renderer not found');
const draw=vm.runInNewContext(app.slice(a,b)+'\ntrixSequenceBoard;',{C});
const stages=[
 {title:'1. بداية ترتيب تركس',description:'أربعة أماكن للشب J قبل لعب أي ورقة',board:{}},
 {title:'2. بداية بناء السلاسل',description:'تبدأ الرزم من J، وتظهر Q و10 كأماكن تالية',board:{S:{lo:11,hi:12},H:{lo:10,hi:11},D:{lo:11,hi:11}}},
 {title:'3. وسط اللعب',description:'رزم متفاوتة الطول، مع ورق حقيقي وأماكن تالية منقطة',board:{S:{lo:8,hi:12},H:{lo:9,hi:13},D:{lo:10,hi:11},C:{lo:11,hi:11}}},
 {title:'4. ترتيب شبه مكتمل',description:'اختبار وضوح الأرقام والتداخل عندما تتراكم أوراق كثيرة',board:{S:{lo:5,hi:14},H:{lo:2,hi:12},D:{lo:8,hi:14},C:{lo:7,hi:13}}}
];
const overlay=[
'html{scroll-behavior:smooth}',
'body[data-page="game"]{margin:0;min-width:0;overflow-x:hidden;background:radial-gradient(circle at 40% 0%,#24483a,#091912 85%);color:#f9eed6;font-family:Tahoma,"Segoe UI",sans-serif}',
'body[data-page="game"] .visual-gallery{width:min(100%,1210px);box-sizing:border-box;margin-inline:auto;padding:18px clamp(10px,2vw,30px) 50px}',
'body[data-page="game"] .visual-header{text-align:center;margin:0 auto 24px;max-width:700px}',
'body[data-page="game"] .visual-header small{color:#d8b96a;font:700 12px Tahoma,"Segoe UI",sans-serif}',
'body[data-page="game"] .visual-header h1{font:800 clamp(24px,3vw,35px)/1.4 Tahoma,"Segoe UI",sans-serif;color:#ffdb9a;margin:8px 0 12px}',
'body[data-page="game"] .visual-header p{color:#e3ddca;font-size:13px;line-height:1.9}',
'body[data-page="game"] .visual-header a{display:inline-flex;margin:10px 5px 0;padding:12px 18px;background:#f2cd86;color:#183b30;border-radius:11px;font-weight:700;font-size:14px;text-decoration:none}',
'body[data-page="game"] .visual-header a.secondary{background:#234238;color:#f0ddb9;border:1px solid #dabb7c}',
'body[data-page="game"] .visual-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:22px}',
'body[data-page="game"] .visual-stage{box-sizing:border-box;min-width:0;padding:15px 13px 16px;border-radius:20px;background:#1b352b;border:1px solid #b7a77a61;box-shadow:0 9px 24px #0003}',
'body[data-page="game"] .visual-stage h2{font:700 18px/1.4 Tahoma,"Segoe UI",sans-serif;color:#fff0c8;margin:2px 8px 8px}',
'body[data-page="game"] .visual-stage>p{color:#d2dfd1;font:400 12px/1.8 Tahoma,"Segoe UI",sans-serif;margin:0 8px 10px;min-height:43px}',
'body[data-page="game"] .visual-stage .felt-table.wide-center{position:relative;box-sizing:border-box;margin:0 auto;width:100%;max-width:550px;border-radius:40px;min-height:530px;border:7px solid #856d4c;background:radial-gradient(ellipse at 50% 46%,#26634f,#124334 72%,#0a2d23);box-shadow:inset 0 0 0 3px #d6b77a6a,inset 0 0 50px #07180fa0,0 5px 0 #342b20}',
'body[data-page="game"] .visual-stage .felt-table.wide-center::before{border-radius:32px}',
'body[data-page="game"] .visual-stage .felt-table.wide-center .table-center{inset:35px 8px 36px;display:grid;place-items:center}',
'body[data-page="game"] .visual-stage .trix-sequence-board{max-width:410px}',
'body[data-page="game"] .visual-footnote{margin:24px auto 0;max-width:850px;text-align:center;color:#c0d1c6;font-size:12px;line-height:1.9}',
'@media(min-width:1040px){body[data-page="game"] .visual-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
'@media(max-width:650px){body[data-page="game"] .visual-stage{padding:11px 6px}body[data-page="game"] .visual-stage>p{min-height:0}body[data-page="game"] .visual-stage .felt-table.wide-center{min-height:490px!important;border-radius:26px;border-width:5px}body[data-page="game"] .visual-stage .felt-table.wide-center .table-center{inset:48px 5px 35px}}',
'@media(max-width:360px){body[data-page="game"] .visual-stage .felt-table.wide-center{min-height:472px!important}}'
].join('\n');
const cards=stages.map((v,i)=>{
 const board=draw({kind:'trix',phase:'sequence',board:v.board});
 const total=Object.values(v.board).reduce((n,x)=>n+x.hi-x.lo+1,0);
 if(!board.includes('data-trix-seq-total="'+total+'"'))throw Error('Production renderer mismatch');
 return '<section class="visual-stage" id="stage-'+(i+1)+'"><h2>'+v.title+'</h2><p>'+v.description+'</p>'+
 '<div class="felt-table wide-center"><div class="table-center">'+board+'</div></div></section>';
}).join('');
const html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
'<title>فتّة لعبت | ترتيب أوراق تركس</title><style>'+css+'</style><style>'+overlay+'</style></head>'+
'<body data-page="game" data-room-theme="1" data-theme="emerald" data-active-game="trix-complex">'+
'<main class="visual-gallery"><header class="visual-header"><small>FATTET L3BET · GAME04</small><h1>ترتيب أوراق تركس — الشكل الجديد</h1>'+
'<p>معاينة مباشرة لأربع مراحل من نفس دالة الرسم المستخدمة في اللعبة، بدون الحاجة إلى إنهاء عدة جولات. هذه حالات توضيحية لا تؤثر على نتيجة أي مباراة.</p>'+
'<a href="trix-natural-stacks-20261206.html?play=trix-complex">العب تركس كمبلكس</a>'+
'<a class="secondary" href="#stage-3">شاهد ترتيب منتصف اللعبة</a></header>'+
'<div class="visual-grid">'+cards+'</div>'+
'<p class="visual-footnote">الأوراق البيضاء: ملعب بالفعل · المواضع المنقطة وعلامة +: مكان الورقة التالية · كل نوع يبدأ من J.</p></main></body></html>';
if((html.match(/data-trix-seq-suit="/g)||[]).length!==16)throw Error('Expected 4 suits in each stage');
const out=path.join(root,'dist','trix-layout-showcase.html');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);
console.log('Built real renderer gallery, 4 stages, '+Math.round(Buffer.byteLength(html)/1024)+' KiB');
