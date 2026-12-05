(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),rank=c=>c.r===14?1:c.r,red=c=>['H','D'].includes(c.s);
function create(o={}){const s={kind:'tonj',phase:'play',turn:0,reserves:[],stocks:[],wastes:[[],[]],houses:[],foundations:Array.from({length:8},()=>[]),exposed:[null,null],moves:0,seen:{},interruptLocked:false,lastInterrupt:null};for(let p=0;p<2;p++){const d=C.shuffle(C.deck().map(c=>({...c,id:p+'-'+c.id})),o.rand);s.reserves.push(d.splice(0,13));for(let i=0;i<4;i++)s.houses.push([d.shift()]);s.stocks.push(d);}s.turn=rank(s.reserves[0].at(-1))>=rank(s.reserves[1].at(-1))?0:1;return s;}
function sources(s,p){return [{type:'reserve',index:p,c:s.reserves[p].at(-1)},{type:'exposed',index:p,c:s.exposed[p]},...s.houses.map((a,i)=>({type:'house',index:i,c:a.at(-1)}))].filter(x=>x.c);}
function pileName(type,i){return type==='foundation'?'الأساس '+(i+1):type==='house'?'البيت '+(i+1):type==='reserve'?'احتياط الخصم':'نار الخصم';}
function raw(s,p){const moves=[];for(const src of sources(s,p)){
 for(let i=0;i<8;i++){const top=s.foundations[i].at(-1);if(!top?rank(src.c)===1:src.c.s===top.s&&rank(src.c)===rank(top)+1)moves.push({src,to:{type:'foundation',index:i}});}
 for(let i=0;i<8;i++){if(src.type==='house'&&src.index===i)continue;const top=s.houses[i].at(-1);if(!top||red(src.c)!==red(top)&&rank(src.c)===rank(top)-1)moves.push({src,to:{type:'house',index:i}});}
 for(const type of ['reserve','waste']){const pile=type==='reserve'?s.reserves[1-p]:s.wastes[1-p],top=pile.at(-1);if(top&&src.c.s===top.s&&Math.abs(rank(src.c)-rank(top))===1)moves.push({src,to:{type,index:1-p}});}
 }return moves;}
function choices(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];let all=raw(s,p);const reserve=all.filter(x=>x.src.type==='reserve'&&x.to.type==='foundation'),foundation=all.filter(x=>x.to.type==='foundation');if(reserve.length)all=reserve;else if(foundation.length)all=foundation;
 const out=all.map(x=>({id:`move:${x.src.type}:${x.src.index}:${x.to.type}:${x.to.index}`,label:C.label(x.src.c)+C.symbol[x.src.c.s]+' → '+pileName(x.to.type,x.to.index),...x}));if(!foundation.length){if(s.exposed[p])out.push({id:'end',label:'ارمِ المكشوفة وأنهِ الدور'});else if(s.reserves[p].length&&s.houses.some(a=>!a.length)){/* Empty houses must be filled from reserve before drawing. */}else out.push({id:'draw',label:'اكشف من كومتك'});}return out;}
function check(s){for(let p=0;p<2;p++)if(!s.reserves[p].length&&!s.stocks[p].length&&!s.wastes[p].length&&!s.exposed[p]){s.phase='over';s.winners=[p];}return s;}
function endTurn(s){s.turn=1-s.turn;s.interruptLocked=false;const key=JSON.stringify([s.turn,...[s.reserves,s.stocks,s.wastes,s.houses,s.foundations].map(a=>a.map(p=>p.map(c=>c.id)))]);s.seen[key]=(s.seen[key]||0)+1;if(s.seen[key]>=3){s.phase='over';s.draw=true;s.winners=[];}return check(s);}
function interrupt(s,p){if(s.phase!=='play'||p===s.turn||![0,1].includes(p)||s.interruptLocked)throw Error('طنج غير متاحة الآن');const opponent=s.turn;s.turn=p;s.interruptLocked=true;s.lastInterrupt={by:p,from:opponent,atMove:s.moves};return s;}
function act(s,p,id,rand){const option=choices(s,p).find(x=>x.id===id);if(!option)throw Error('تونج: أكمل النقل الإلزامي واتبع ترتيب الأوراق');if(id==='draw'){
 if(!s.stocks[p].length){s.stocks[p]=C.shuffle([...s.wastes[p]].reverse(),rand);s.wastes[p]=[];}if(!s.stocks[p].length)return endTurn(s);s.exposed[p]=s.stocks[p].pop();s.moves++;return check(s);
 }if(id==='end'){s.wastes[p].push(s.exposed[p]);s.exposed[p]=null;return endTurn(s);}
 const {src,to}=option;let c;if(src.type==='exposed'){c=s.exposed[p];s.exposed[p]=null;}else c=(src.type==='reserve'?s.reserves[src.index]:s.houses[src.index]).pop();const dest=to.type==='foundation'?s.foundations[to.index]:to.type==='house'?s.houses[to.index]:to.type==='reserve'?s.reserves[to.index]:s.wastes[to.index];dest.push(c);s.moves++;return check(s);
}
function bot(s,rand){const p=s.turn,all=choices(s,p);if(!all.length)return endTurn(s);
 // After extended play, occasionally uncover a buried house card instead of
 // endlessly recycling an exposed card. Never override compulsory A..K builds.
 const pick=rand||Math.random;
 // A late-game bot must sometimes uncover a buried card by pushing
 // a house card to a legal opponent reserve; otherwise the same stock
 // and exposed card can cycle indefinitely with no foundation progress.
 const diversion=all.filter(x=>x.src?.type==='house'&&x.to?.type==='reserve'&&s.houses[x.src.index].length>1);
 if(s.moves>250&&diversion.length&&pick()<0.10)
   return act(s,p,diversion[Math.floor(pick()*diversion.length)].id,rand);
 // Small legal exploration keeps the agent from deterministically repeating
 // the same non-progressing choices. Compulsory foundation moves remain
 // compulsory because choices() filters them before this stage.
 if(s.moves>500&&pick()<0.05)
   return act(s,p,all[Math.floor(pick()*all.length)].id,rand);
 const discover=all.filter(x=>x.src?.type==='house'&&x.to?.type==='house'&&s.houses[x.src.index].length>1);
 if(s.moves>250&&discover.length&&pick()<0.3)
   return act(s,p,discover[Math.floor(pick()*discover.length)].id,rand);
 const options=all.filter(x=>{if(!x.src)return true;if(x.src.type==='house'&&x.to.type==='house'&&s.houses[x.src.index].length===1&&!s.houses[x.to.index].length)return false;return true;});let choice=options.find(x=>x.to?.type==='foundation')||options.find(x=>x.src?.type==='reserve')||options.find(x=>x.src?.type==='exposed')||options.find(x=>x.id==='draw');if(!choice){const candidate=options.find(x=>x.src?.type==='house'&&x.to.type!=='house'&&x.to.type!=='reserve');choice=candidate||options.find(x=>x.id==='end')||options[0]||all[0];}return act(s,p,choice.id,rand);}
const api={create,choices,act,bot,raw,interrupt};root.Tonj=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
