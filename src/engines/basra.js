(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
const value=c=>c.r===14?1:c.r;
const sweep=c=>c.r===11||(c.r===7&&c.s==='D');
function create(opts={}){return deal({kind:'basra',phase:'play',dealer:1,turn:0,round:0,target:opts.target||121,scores:[0,0],history:[],carry:0},opts.rand);}
function deal(s,rand){
 s.stock=C.shuffle(C.deck(),rand);s.hands=[s.stock.splice(0,4),s.stock.splice(0,4)];s.table=[];
 // Pick legal opening cards without a retry loop, even with a deterministic RNG.
 for(let i=0;i<4;i++){const k=s.stock.findIndex(c=>!sweep(c));s.table.push(s.stock.splice(k,1)[0]);}
 s.captured=[[],[]];s.basras=[0,0];s.lastCapture=null;s.lastMove=null;s.phase='play';s.turn=1-s.dealer;s.round++;return s;
}
function capture(table,card){
 if(sweep(card))return table.map(c=>c.id);
 if(card.r===12||card.r===13)return table.filter(c=>c.r===card.r).map(c=>c.id);
 const target=value(card),buckets=Array.from({length:target},(_,i)=>table.filter(c=>value(c)===i+1));
 const patterns=[];
 function build(i,left,a){if(!left){patterns.push([...a,...Array(target-a.length).fill(0)]);return;}if(i>=target)return;for(let n=0;n<=Math.min(buckets[i].length,Math.floor(left/(i+1)));n++)build(i+1,left-n*(i+1),[...a,n]);}
 build(0,target,[]);
 const memo=new Map();
 function solve(counts){const key=counts.join(',');if(memo.has(key))return memo.get(key);let best={n:0,used:Array(target).fill(0)};
  for(const pattern of patterns){if(pattern.some((n,i)=>n>counts[i]))continue;const sub=solve(counts.map((n,i)=>n-pattern[i]));const n=sub.n+pattern.reduce((a,b)=>a+b,0);if(n>best.n)best={n,used:sub.used.map((n,i)=>n+pattern[i])};}
  memo.set(key,best);return best;
 }
 const best=solve(buckets.map(b=>b.length));return buckets.flatMap((b,i)=>b.slice(0,best.used[i]).map(c=>c.id));
}
function legal(s,p=s.turn){return s.phase==='play'&&p===s.turn?s.hands[p].map(c=>c.id):[];}
function scoreRound(s){
 if(s.table.length){s.captured[s.lastCapture??s.dealer].push(...s.table);s.table=[];}
 const delta=s.captured.map((pile,p)=>s.basras[p]*10+pile.reduce((n,c)=>n+(c.r===14||c.r===11?1:c.r===2&&c.s==='C'?2:c.r===10&&c.s==='D'?3:0),0));
 const major=s.captured.findIndex(h=>h.length>=27);
 if(major<0){s.carry+=30;delta.fill(0);}else{delta[major]+=30+s.carry;s.carry=0;}
 s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,delta,cards:s.captured.map(h=>h.length),basras:[...s.basras],carry:s.carry});
 s.phase=Math.max(...s.scores)>=s.target&&s.scores[0]!==s.scores[1]?'over':'roundEnd';if(s.phase==='over')s.winners=[s.scores[0]>s.scores[1]?0:1];return s;
}
function play(s,p,id){
 if(!legal(s,p).includes(id))throw Error('ليست ورقتك أو ليس دورك');
 const card=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0],ids=capture(s.table,card),picked=s.table.filter(c=>ids.includes(c.id));
 let basra=false;
 if(ids.length){basra=ids.length===s.table.length&&card.r!==11&&(!(card.r===7&&card.s==='D')||s.table.every(c=>value(c)<=10)&&s.table.reduce((n,c)=>n+value(c),0)<=10);s.captured[p].push(card,...picked);s.table=s.table.filter(c=>!ids.includes(c.id));s.lastCapture=p;if(basra)s.basras[p]++;}else s.table.push(card);
 s.lastMove={p,card,picked,basra};s.turn=1-p;
 if(s.hands.every(h=>!h.length)){if(s.stock.length)s.hands=[s.stock.splice(0,4),s.stock.splice(0,4)];else return scoreRound(s);}return s;
}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=1-s.dealer;return deal(s,rand);}
function bot(s){if(s.phase!=='play')return s;const p=s.turn;const hand=[...s.hands[p]].sort((a,b)=>capture(s.table,b).length-capture(s.table,a).length||Number(sweep(a))-Number(sweep(b)));return play(s,p,hand[0].id);}
const api={create,deal,capture,legal,play,next,bot,scoreRound};root.Basra=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
