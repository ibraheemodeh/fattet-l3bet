'use strict';
// Browser QA driver for ONE naturally shuffled Spider deal, NOT an official
// Jawaker AI/solver or a statement that other deals are always solvable.
// Read legal face-up moves only. Never inspect hidden card IDs, suits or ranks
// when choosing a move. This seeded deal was DISCOVERED, not constructed.
const Spider=require('../../src/engines/spider.js');
const START=1_000_000;
function seeded(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
const rank=c=>c.r===14?1:c.r;
const publicSignature=s=>s.stock.length+':'+s.completed.length+':'+s.tableau
 .map(p=>p.map(c=>c.up?rank(c):'_').join('.')).join('|');
const prospectiveSignature=(s,m)=>s.stock.length+':'+s.completed.length+':'+s.tableau
 .map((pile,i)=>{
  const shown=i===m.from?pile.slice(0,m.index)
   :i===m.to?[...pile,...s.tableau[m.from].slice(m.index)]:pile;
  return shown.map(c=>c.up?rank(c):'_').join('.');
 }).join('|');
function propose(s,seen,random){
 const ranked=[];
 for(const m of Spider.legal(s)){
  const from=s.tableau[m.from],to=s.tableau[m.to],part=from.slice(m.index);
  const uncover=m.index>0&&!from[m.index-1].up;
  const emptiesSource=m.index===0,emptyTarget=to.length===0;
  let score=(uncover?180:0)+(emptiesSource?15:0)
   +(emptyTarget?-9:17)+(emptyTarget?0:part.length*2);
  if(part.length===13&&rank(part[0])===13&&rank(part.at(-1))===1)score+=600;
  if(seen.has(prospectiveSignature(s,m)))score-=120;
  score+=random()*10;
  ranked.push({m,score});
 }
 ranked.sort((a,b)=>b.score-a.score);
 const first=ranked[0];
 if(!first||first.score<-10)return null;
 if(s.stock.length>0&&s.tableau.every(p=>p.length)&&first.score<5)return null;
 return first.m;
}
// A policy only gets masked hidden cards. If two identical RNG streams decide
// the same moves from full state and masked state at EVERY step, no concealed
// card data was needed to decide the path.
// Expose only what a player can see: face-up ranks/suits and pile sizes.
// Stock faces, physical card IDs, and serialized undo snapshots are private.
function maskedView(s){
 const exposed=c=>({up:true,r:c.r,s:c.s});
 return {...s,stock:s.stock.map(()=>({up:false})),
  tableau:s.tableau.map(p=>p.map(c=>c.up?exposed(c):{up:false})),
  completed:s.completed.map(p=>p.map(exposed)),undos:[]};
}
function trace(seed=111){
 let s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(seed)});
 const initial=s.stock.concat(...s.tableau).map(c=>c.id).join('|');
 const random=seeded(seed*154+37), maskedRandom=seeded(seed*154+37);
 let seen=new Set(),draws=0,moves=0,checked=0;
 const actions=[];
 for(let step=0;step<550&&s.phase==='play';step++){
  // Select the move from the PUBLIC state. Compare against the unrestricted
  // state only as a regression oracle; never use it to drive player actions.
  const m=propose(maskedView(s),seen,random),fromFull=propose(s,seen,maskedRandom);
  if(JSON.stringify(m)!==JSON.stringify(fromFull))throw Error('hidden-card information leak at step '+step);
  checked++;
  const now=START+step*1000;
  if(!m){
   if(s.stock.length>=10&&s.tableau.every(p=>p.length)){
    Spider.draw(s,now);actions.push({type:'draw'});draws++;seen.clear();
   }else break;
  }else{
   if(!Spider.canMove(s,m.from,m.index,m.to))throw Error('illegal suggested action');
   Spider.move(s,m.from,m.index,m.to,now);actions.push({type:'move',...m});moves++;
   seen.add(publicSignature(s));
  }
 }
 return {seed,initial,actions,moves,draws,checked,
  completed:s.completed.length,phase:s.phase,winners:s.winners||[],
  remaining:s.timeRemaining,stock:s.stock.length,
  unique:new Set([...s.stock,...s.tableau.flat(),...s.completed.flat()].map(c=>c.id)).size};
}
if(require.main===module){
 const report=trace(Number(process.argv[2]||111));
 process.stdout.write(JSON.stringify(report)+'\n');
}else module.exports={trace,propose,maskedView};
