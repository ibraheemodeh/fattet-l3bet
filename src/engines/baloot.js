(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const normal=[7,8,9,11,12,13,10,14],strong=[7,8,12,13,10,14,9,11],sequence=[7,8,9,10,11,12,13,14];
function create(o={}){return deal({kind:'baloot',variant:o.variant||'baloot',partner:true,dealer:3,round:0,scores:[0,0],history:[]},o.rand);}
function deal(s,rand){const d=C.shuffle(C.deck().filter(c=>c.r>=7),rand);s.hands=Array.from({length:4},()=>C.sort(d.splice(0,5)));s.offer=d.shift();s.stock=d;s.round++;s.phase='buy';s.buyRound=1;s.seen=0;s.turn=(s.dealer+1)%4;s.buyer=null;s.mode=null;s.trump=null;s.ashkal=false;s.multiplier=1;s.closed=false;s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;s.taken=[0,0];s.personalTaken=[0,0,0,0];s.raw=[0,0];s.declarations=[[],[],[],[]];s.projects=[0,0];s.baloot=[0,0];s.declared=0;return s;}
function projectOptions(s,p){const h=s.hands[p],out=[];let k=0;
 for(const suit of C.suits)for(let start=0;start<sequence.length;start++)for(let n=3;n<=5&&start+n<=sequence.length;n++){if(n===5&&s.mode!=='hukm')continue;const run=sequence.slice(start,start+n);if(run.every(r=>h.some(c=>c.s===suit&&c.r===r)))out.push({id:'p'+k++,cards:run.map(r=>suit+r),points:(n===3?2:n===4?5:10)*(s.mode==='hukm'?1:2),rank:n===5?100:n===4?50:20,high:run.at(-1),label:(n===3?'سرا':n===4?'خمسين':'مية')+' '+C.symbol[suit]+' '+C.label({r:run[0]})+'–'+C.label({r:run.at(-1)})});}
 // Jawaker: K-Q-J-10 of one suit is also a 100 project, but only in Hukm.
 if(s.mode==='hukm')for(const suit of C.suits){const ranks=[10,11,12,13];if(ranks.every(r=>h.some(c=>c.s===suit&&c.r===r)))out.push({id:'p'+k++,cards:ranks.map(r=>suit+r),points:10,rank:100,high:13,label:'مية '+C.symbol[suit]+' · ١٠ J Q K'});}
 for(const r of [14])if(h.filter(c=>c.r===r).length===4){let points=s.mode!=='hukm'&&r===14?40:s.mode==='hukm'?10:20;out.push({id:'p'+k++,cards:h.filter(c=>c.r===r).map(c=>c.id),points,rank:points*10,high:r,label:points===40?'أربعمية':'مية'});}
 // Jawaker Tito's 500/600 projects belong only to the buying partnership.
 if(s.mode==='tito'&&s.buyer!==null&&p%2===s.buyer%2)for(const r of [9,11])if(h.filter(c=>c.r===r).length===4){const points=r===9?50:60;out.push({id:'p'+k++,cards:h.filter(c=>c.r===r).map(c=>c.id),points,rank:points*10,high:r,label:r===9?'خمسمية':'ستمية'});}return out;
}
function choices(s,p=s.turn){if(p!==s.turn)return [];const out=[];
 if(s.phase==='buy'){
  out.push({id:'pass',label:s.buyRound===1?'بس':'ولا'});
  if(!s.mode||s.mode==='hukm')out.push({id:'buy:sun',label:'صن'});
  if(s.variant==='tito')out.push({id:'buy:tito',label:'تيتو'});
  if(!s.mode){if(s.buyRound===1)out.push({id:'buy:hukm:'+s.offer.s,label:'حكم '+C.symbol[s.offer.s]});else C.suits.filter(su=>su!==s.offer.s).forEach(su=>out.push({id:'buy:hukm:'+su,label:'حكم ثاني '+C.symbol[su]}));}
  if((p===s.dealer||p===(s.dealer+3)%4)&&(!s.mode||s.mode==='hukm')&&(s.variant!=='tito'||s.buyRound===1))out.push({id:'buy:ashkal',label:'أشكال · الورقة لشريكك'});return out;
 }
 if(s.phase==='confirm')return [{id:'confirm:keep',label:'ثبّت الحكم'},{id:'confirm:sun',label:'حوّل إلى صن'},...(s.variant==='tito'?[{id:'confirm:tito',label:'حوّل إلى تيتو'}]:[])];
 if(s.phase==='double'){
  out.push({id:'double:no',label:'بدون تصعيد'});
  const next=s.multiplier+1;
  if(next===2||next===4){out.push({id:'double:open',label:(next===2?'دبل':'فور')+' مفتوح'});if(s.variant!=='tito')out.push({id:'double:closed',label:(next===2?'دبل':'فور')+' مقفّل'});}else out.push({id:'double:open',label:next===3?'ثري':'قهوة · الفائز يحسم المباراة'});return out;
 }
 if(s.phase==='declare'){
  out.push({id:'declare:',label:'بدون مشاريع'});const all=projectOptions(s,p);
  for(let i=0;i<all.length;i++){out.push({id:'declare:'+all[i].id,label:all[i].label+' · '+all[i].points+' نقاط'});for(let j=i+1;j<all.length;j++)if(!all[i].cards.some(id=>all[j].cards.includes(id)))out.push({id:'declare:'+all[i].id+','+all[j].id,label:all[i].label+' + '+all[j].label+' · '+(all[i].points+all[j].points)+' نقاط'});}return out;
 }return [];
}
function bought(s){const receiver=s.ashkal?(s.buyer+2)%4:s.buyer;s.hands[receiver].push(s.offer);for(let p=0;p<4;p++){s.hands[p].push(...s.stock.splice(0,8-s.hands[p].length));C.sort(s.hands[p]);}s.phase='double';s.turn=(s.buyer+1)%4;s.doubleAsked=0;const allow=s.variant==='tito'||s.mode==='hukm'||(s.scores[s.buyer%2]>100&&s.scores[1-s.buyer%2]<100);if(!allow)beginDeclarations(s);return s;}
function beginDeclarations(s){s.phase='declare';s.turn=(s.dealer+1)%4;s.declared=0;if(s.mode==='hukm')for(let p=0;p<4;p++)if([12,13].every(r=>s.hands[p].some(c=>c.s===s.trump&&c.r===r)))s.baloot[p%2]+=2;return s;}
function declarationSeatOrder(s,player){
 if(s.variant==='tito')return (player-s.dealer+4)%4;
 // Seats increase to the right. Count from the first seat on the dealer's left.
 return (s.dealer+3-player)%4;
}
function act(s,p,id){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');const [type,value,suit]=id.split(':');
 if(s.phase==='buy'){
  if(type==='buy'){s.buyer=p;s.mode=value==='ashkal'?'sun':value;s.ashkal=value==='ashkal';s.trump=value==='hukm'?suit:null;if(s.mode==='tito'||s.mode==='sun'&&s.variant!=='tito')return bought(s);}
  s.seen++;s.turn=(p+1)%4;if(s.seen===4){if(s.buyer!==null){if(s.mode==='hukm'){s.phase='confirm';s.turn=s.buyer;return s;}return bought(s);}if(s.buyRound===2){s.dealer=(s.dealer+1)%4;return deal(s);}s.buyRound=2;s.seen=0;}return s;
 }
 if(s.phase==='confirm'){if(value!=='keep'){s.mode=value;s.trump=null;}return bought(s);}
 if(s.phase==='double'){
  if(value==='no'){if(s.multiplier===1&&s.doubleAsked===0){s.doubleAsked++;s.turn=(p+2)%4;return s;}return beginDeclarations(s);}
  s.multiplier++;if(s.multiplier===2||s.multiplier===4)s.closed=value==='closed';if(s.multiplier===5)return beginDeclarations(s);s.turn=s.multiplier%2===0?s.buyer:(s.buyer+1)%4;return s;
 }
 if(s.phase==='declare'){
  const ids=value?value.split(','):[];s.declarations[p]=projectOptions(s,p).filter(x=>ids.includes(x.id));s.declared++;s.turn=(p+1)%4;
  if(s.declared===4){const all=s.declarations.flatMap((a,p)=>a.map(x=>({...x,p}))).sort((a,b)=>b.rank-a.rank||b.high-a.high||declarationSeatOrder(s,a.p)-declarationSeatOrder(s,b.p));if(all.length){const t=all[0].p%2;s.projects[t]=s.declarations.reduce((n,a,p)=>n+(p%2===t?a.reduce((x,v)=>x+v.points,0):0),0);}s.phase='play';s.turn=s.buyer;}return s;
 }return s;
}
function power(s,c){return (s.mode==='tito'||s.mode==='hukm'&&c.s===s.trump?strong:normal).indexOf(c.r);}
function win(s,trick=s.trick){const led=trick[0].card.s;return trick.reduce((best,x)=>{const a=(x.card.s===s.trump?100:x.card.s===led?50:0)+power(s,x.card),b=(best.card.s===s.trump?100:best.card.s===led?50:0)+power(s,best.card);return a>b?x:best;}).p;}
function legal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];let h=s.hands[p],opts=C.legal(h,s.trick);if(!s.trick.length&&s.closed&&s.mode==='hukm'&&h.some(c=>c.s!==s.trump))opts=h.filter(c=>c.s!==s.trump);if(s.trick.length&&win(s)%2!==p%2){if(s.mode==='hukm'&&!h.some(c=>c.s===s.trick[0].card.s)&&h.some(c=>c.s===s.trump))opts=h.filter(c=>c.s===s.trump);if(s.mode==='tito'||s.mode==='hukm'&&opts.some(c=>c.s===s.trump)){const higher=opts.filter(c=>win(s,[...s.trick,{p,card:c}])===p);if(higher.length)opts=higher;}}return opts.map(c=>c.id);}
function value(s,c){return (s.mode==='tito'||s.mode==='hukm'&&c.s===s.trump?{9:14,10:10,11:20,12:3,13:4,14:11}:{10:10,11:2,12:3,13:4,14:11})[c.r]||0;}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('اتبع نوع الورقة وقواعد الحكم');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0];s.trick.push({p,card:c});if(s.trick.length===4){s.turn=win(s);s.taken[s.turn%2]++;if(Array.isArray(s.personalTaken))s.personalTaken[s.turn]++;s.raw[s.turn%2]+=s.trick.reduce((n,x)=>n+value(s,x.card),0);s.phase='collect';}else s.turn=(p+1)%4;return s;}
function rounded(s,n){const r=n%10;if(s.mode==='hukm')return Math.floor(n/10)+(r>5?1:0);const half=s.mode==='tito'?4:5;return Math.floor(n/10)*2+(r===half?1:r>half?2:0);}
function end(s){s.raw[s.turn%2]+=10;const t=s.buyer%2,bonus=s.projects.map((v,i)=>v+s.baloot[i]),strength=s.raw.map((v,i)=>v+bonus[i]*(s.mode==='hukm'?10:5));const won=s.mode==='tito'?strength[t]>=strength[1-t]:strength[t]>strength[1-t],winner=won?t:1-t;const total=s.mode==='hukm'?16:s.mode==='tito'?52:26;let delta=s.raw.map((n,i)=>rounded(s,n)+bonus[i]);
 if(!won||s.multiplier>1){delta=[0,0];delta[winner]=(total+bonus.reduce((a,b)=>a+b,0))*(s.multiplier===5?1:s.multiplier);}
 const sweep=s.taken.findIndex(n=>n===8);if(sweep>=0){delta=[0,0];delta[sweep]=((s.mode==='tito'?88:s.mode==='hukm'?25:44)+bonus[sweep])*(s.multiplier===5?1:s.multiplier);}
 s.scores=s.scores.map((v,i)=>v+delta[i]);s.history.push({round:s.round,delta,mode:s.mode,raw:[...s.raw],projects:[...s.projects],multiplier:s.multiplier});s.phase=s.multiplier===5||Math.max(...s.scores)>=(s.variant==='tito'?252:152)?'over':'roundEnd';if(s.phase==='over'){const w=s.multiplier===5?(sweep>=0?sweep:winner):s.scores[0]===s.scores[1]?null:s.scores[0]>s.scores[1]?0:1;s.winners=w===null?[0,1,2,3]:[w,w+2];s.draw=w===null;}return s;}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.lastTrickWinner=s.turn;s.trick=[];if(!s.hands.some(h=>h.length))return end(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return deal(s,rand);}
function bot(s){const p=s.turn;if(s.phase==='collect')return collect(s);if(s.phase==='play'){const options=s.hands[p].filter(c=>legal(s,p).includes(c.id)).sort((a,b)=>power(s,a)-power(s,b));const winning=options.filter(c=>s.trick.length&&win(s,[...s.trick,{p,card:c}])===p);return play(s,p,(s.trick.length&&win(s)%2===p%2?options[0]:winning[0]||options[0]).id);}const options=choices(s,p);if(s.phase==='double')return act(s,p,'double:no');if(s.phase==='confirm')return act(s,p,'confirm:keep');if(s.phase==='declare'){const rated=options.map(x=>({x,score:x.id.split(':')[1].split(',').reduce((n,id)=>n+(projectOptions(s,p).find(v=>v.id===id)?.points||0),0)})).sort((a,b)=>b.score-a.score);return act(s,p,rated[0].x.id);}if(s.phase==='buy'){const h=s.hands[p],pick=options.find(x=>x.id==='buy:tito'&&h.filter(c=>c.r===11||c.r===9).length>=2)||options.find(x=>x.id==='buy:sun'&&h.filter(c=>c.r>=13||c.r===10).length>=3)||options.find(x=>x.id.startsWith('buy:hukm:')&&h.filter(c=>c.s===x.id.split(':')[2]).length>=2);return act(s,p,pick?.id||options[0].id);}return s;}
const api={create,choices,act,legal,play,collect,next,bot,projectOptions,rounded,end,win,value};root.Baloot=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
