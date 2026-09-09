(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null),rank=c=>c.r===14?1:c.r;
function create(opts={}){
 const suits=[1,2,4].includes(opts.suits)?opts.suits:1;
 const deck=C.shuffle(Array.from({length:8},(_,set)=>Array.from({length:13},(_,i)=>({id:`sp-${set}-${i}`,s:C.suits[set%suits],r:i===0?14:i+1,up:false}))).flat(),opts.rand);
 const tableau=Array.from({length:10},(_,i)=>deck.splice(0,i<4?6:5));tableau.forEach(p=>p.at(-1).up=true);
 return {kind:'spider',phase:'play',turn:0,suits,stock:deck,tableau,completed:[],moves:0,undos:[]};
}
function movable(p,i){return Number.isInteger(i)&&i>=0&&i<p.length&&p.slice(i).every((c,j,a)=>c.up&&(!j||(c.s===a[j-1].s&&rank(a[j-1])===rank(c)+1)));}
function canMove(s,from,index,to){if(s.phase!=='play'||from===to||!s.tableau[from]||!s.tableau[to]||!movable(s.tableau[from],index))return false;const top=s.tableau[to].at(-1);return !top||rank(top)===rank(s.tableau[from][index])+1;}
function snapshot(s){const {undos,...rest}=s;s.undos.push(JSON.stringify(rest));if(s.undos.length>100)s.undos.shift();}
function finish(s){
 let changed;do{changed=false;for(const p of s.tableau){if(p.length)p.at(-1).up=true;const i=p.length-13;if(i>=0&&rank(p[i])===13&&movable(p,i)){s.completed.push(p.splice(i));changed=true;if(p.length)p.at(-1).up=true;}}}while(changed);
 if(s.completed.length===8){s.phase='over';s.winners=[0];}return s;
}
function move(s,from,index,to){if(!canMove(s,from,index,to))throw Error('انقل تسلسلًا مكشوفًا إلى رتبة أعلى بواحد أو عمود فارغ');snapshot(s);s.tableau[to].push(...s.tableau[from].splice(index));s.moves++;return finish(s);}
function draw(s){if(s.phase!=='play'||s.stock.length<10)throw Error('لا يوجد توزيع إضافي');if(s.tableau.some(p=>!p.length))throw Error('املأ الأعمدة الفارغة قبل التوزيع');snapshot(s);s.tableau.forEach(p=>p.push({...s.stock.pop(),up:true}));s.moves++;return finish(s);}
function undo(s){if(!s.undos.length)throw Error('لا توجد حركة للتراجع');const prev=JSON.parse(s.undos.pop()),undos=s.undos;for(const key of Object.keys(s))delete s[key];Object.assign(s,prev,{undos});return s;}
function legal(s){const out=[];for(let f=0;f<10;f++)for(let i=0;i<s.tableau[f].length;i++)for(let t=0;t<10;t++)if(canMove(s,f,i,t))out.push({from:f,index:i,to:t});return out;}
const api={create,movable,canMove,move,draw,undo,finish,legal};root.Spider=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
