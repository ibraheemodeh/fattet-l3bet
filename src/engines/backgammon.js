(function(root){'use strict';
// Each point is a bottom-to-top stack. Mixed stacks preserve pinned men.
const clone=s=>({...s,points:s.points.map(a=>a.slice()),bar:[...s.bar],off:[...s.off],released:[...s.released]});
// Every roll must be an integer 1..6. Validate all injected/random values
// before changing match state, including the initial starter draw.
function die(rand){if(typeof rand!=='function')throw Error('مولد النرد غير صالح');const value=rand();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return 1+Math.floor(value*6);}
function index(s,p,progress){return s.variant==='tawla31'?(progress+p*12)%24:p===0?progress:23-progress;}
function progress(s,p,i){return s.variant==='tawla31'?(i-p*12+24)%24:p===0?i:23-i;}
function create(o={}){const s={kind:'backgammon',variant:o.variant||'shesh',phase:'roll',turn:0,points:Array.from({length:24},()=>[]),bar:[0,0],off:[0,0],released:[false,false],dice:[],remaining:[],moves:0,last:null,stalled:0};for(let p=0;p<2;p++)for(const [r,n] of s.variant==='shesh'?[[0,2],[11,5],[16,3],[18,5]]:[[0,15]])s.points[index(s,p,r)].push(...Array(n).fill(p));if(['shesh','mahbooseh','tawla31'].includes(s.variant)){
 const rng=o.rand||Math.random;
 s.openingRolls=[];
 let chosen=false;
 for(let attempt=0;attempt<128;attempt++){
  const pair=[die(rng),die(rng)];
  s.openingRolls.push(pair);
  if(pair[0]!==pair[1]){s.turn=pair[0]>pair[1]?0:1;chosen=true;break;}
 }
 if(!chosen)throw Error('تعذر تحديد البادئ: النرد متعادل باستمرار');
 s.startTurn=s.turn;
}return s;}
// Published Jawaker rule names a rare six-first-points closure. This pure
// board predicate proves ONLY occupancy; opponent-arrival history and final
// scoring are not specified by the published article. Do NOT auto-win here.
function firstSixOccupied(s,p){
 if(s?.variant!=='tawla31'||(p!==0&&p!==1)||
    !Array.isArray(s.points)||s.points.length!==24)return false;
 for(let step=0;step<6;step++){
  const pile=s.points[index(s,p,step)];
  if(!Array.isArray(pile)||!pile.length||pile.some(checker=>checker!==p))return false;
 }
 return true;
}
function pinnedHome(s,p){
 return s.variant==='mahbooseh'&&s.points.some((a,i)=>progress(s,p,i)>=18&&a.includes(p)&&a.at(-1)!==p);
}
function allHome(s,p){return !s.bar[p]&&s.points.every((a,i)=>!a.includes(p)||progress(s,p,i)>=18);}
function raw(s,p,d){let out=[];const sources=s.bar[p]?[-1]:s.points.flatMap((a,i)=>a.at(-1)===p?[i]:[]);for(const from of sources){const r=from===-1?-1:progress(s,p,from);if(s.variant==='tawla31'&&!s.released[p]&&r===0&&s.points.some((a,i)=>a.includes(p)&&progress(s,p,i)>0))continue;const nr=r+d;if(nr>=24){if(allHome(s,p)&&!pinnedHome(s,p)&&(nr===24||!s.points.some((a,i)=>a.includes(p)&&progress(s,p,i)<r)))out.push({from,to:24,die:d});continue;}const to=index(s,p,nr),a=s.points[to],other=a.filter(x=>x!==p).length;if(s.variant==='tawla31'?other>0:other>=2||a.length>1&&a.at(-1)!==p)continue;out.push({from,to,die:d});}return out;}
function apply(s,p,m){if(m.from===-1)s.bar[p]--;else s.points[m.from].pop();if(m.to===24)s.off[p]++;else{const a=s.points[m.to];if(s.variant==='shesh'&&a.length===1&&a[0]!==p){s.bar[1-p]++;a.pop();}a.push(p);if(s.variant==='tawla31'&&progress(s,p,m.to)>=12)s.released[p]=true;}return s;}
function sequences(s,p,dice){if(!dice.length)return [[]];let out=[];for(const d of new Set(dice)){const rest=[...dice];rest.splice(rest.indexOf(d),1);for(const m of raw(s,p,d)){const next=apply(clone(s),p,m);out.push(...sequences(next,p,rest).map(t=>[m,...t]));}}return out.length?out:[[]];}
function legal(s,p=s.turn){if(p!==s.turn||s.phase!=='move')return [];let seq=sequences(s,p,s.remaining),n=Math.max(...seq.map(a=>a.length));seq=seq.filter(a=>a.length===n);if(n===1&&new Set(s.remaining).size>1){const high=Math.max(...seq.map(a=>a[0].die));seq=seq.filter(a=>a[0].die===high);}const seen=new Set();return seq.filter(a=>a.length).map(a=>a[0]).filter(m=>{const k=JSON.stringify(m);if(seen.has(k))return false;seen.add(k);return true;});}
function finishTurn(s){s.turn=1-s.turn;s.phase='roll';s.remaining=[];return s;}
function check(s,p){if(s.off[p]===15){s.phase='over';s.winners=[p];s.pointsWon=s.off[1-p]?1:2;return true;}if(s.variant==='mahbooseh'){const q=1-p,a=s.points[index(s,q,0)];if(a.length>=2&&a[0]===q&&a.filter(x=>x===q).length===1&&a.at(-1)===p){s.phase='over';s.winners=[p];s.pointsWon=2;s.heldStart=q;return true;}}return false;}
function roll(s,p,rand=Math.random){if(s.turn!==p||s.phase!=='roll')throw Error('ليس وقت رمي النرد');const pair=[die(rand),die(rand)];s.dice=pair;s.remaining=s.dice[0]===s.dice[1]?Array(4).fill(s.dice[0]):s.dice.slice();s.phase='move';s.last=null;if(!legal(s).length){s.stalled++;finishTurn(s);if(s.stalled>=200){s.phase='over';s.draw=true;s.winners=[];}}else s.stalled=0;return s;}
function choices(s,p=s.turn){if(p!==s.turn)return [];if(s.phase==='roll')return [{id:'roll',label:'ارمِ النرد'}];return legal(s,p).map(m=>({...m,id:[m.from,m.to,m.die].join(':'),label:(m.from===-1?'أدخل من البار':'نقطة '+(m.from+1))+' ← '+(m.to===24?'إخراج':'نقطة '+(m.to+1))+' · نرد '+m.die}));}
function act(s,p,id){if(id==='roll')return roll(s,p);const m=choices(s,p).find(x=>x.id===id);if(!m)throw Error('استخدم أكبر عدد ممكن من النرد');apply(s,p,m);s.remaining.splice(s.remaining.indexOf(m.die),1);s.moves++;s.last=m;if(!check(s,p)&&(!s.remaining.length||!legal(s).length))finishTurn(s);return s;}
function bot(s){if(s.phase==='roll')return roll(s,s.turn);const p=s.turn,opts=choices(s),score=m=>{const a=m.to===24?[]:s.points[m.to];return (m.to===24?35:0)+(a.length===1&&a[0]!==p?25:0)+(a.at(-1)===p?4:0)+(m.from===-1?40:0)+(m.from>=0&&s.points[m.from].length===2?-3:0)+Math.random()*3;};return act(s,p,opts.sort((a,b)=>score(b)-score(a))[0].id);}
// Save/resume safety for the 31-point variant only. This checks observable
// physical/game invariants; it does NOT adjudicate the unpublished six-point
// home-closure win. Other backgammon variants retain their previous policy.
function validSaved(s){
 try{
  const integer=n=>Number.isSafeInteger(n),seat=n=>n===0||n===1;
  const dieOK=n=>integer(n)&&n>=1&&n<=6;
  if(!s||s.kind!=='backgammon'||s.variant!=='tawla31'||
    !['roll','move','over'].includes(s.phase)||!seat(s.turn)||
    !integer(s.moves)||s.moves<0||!integer(s.stalled)||s.stalled<0||s.stalled>200)return false;
  if(!Array.isArray(s.points)||s.points.length!==24||
    !Array.isArray(s.bar)||s.bar.length!==2||s.bar[0]!==0||s.bar[1]!==0||
    !Array.isArray(s.off)||s.off.length!==2||s.off.some(n=>!integer(n)||n<0||n>15)||
    !Array.isArray(s.released)||s.released.length!==2||s.released.some(v=>typeof v!=='boolean'))return false;
  const counts=[...s.off];
  for(const pile of s.points){
   if(!Array.isArray(pile)||pile.length>15||
     pile.some(x=>!seat(x))||(pile.includes(0)&&pile.includes(1)))return false;
   for(const p of pile)counts[p]++;
  }
  if(counts[0]!==15||counts[1]!==15)return false;
  for(const p of [0,1])if(!s.released[p]&&
   (s.off[p]>0||s.points.some((pile,i)=>pile.includes(p)&&progress(s,p,i)>=12)))return false;
  if(!Array.isArray(s.openingRolls)||s.openingRolls.length<1||s.openingRolls.length>128||
    !s.openingRolls.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(dieOK))||
    !s.openingRolls.slice(0,-1).every(pair=>pair[0]===pair[1]))return false;
  const opening=s.openingRolls.at(-1);
  if(opening[0]===opening[1]||!seat(s.startTurn)||
    s.startTurn!==(opening[0]>opening[1]?0:1))return false;
  if(!Array.isArray(s.dice)||![0,2].includes(s.dice.length)||!s.dice.every(dieOK)||
    !Array.isArray(s.remaining)||s.remaining.length>4||
    !s.remaining.every(dieOK))return false;
  if(s.phase==='move'&&(!s.remaining.length||s.dice.length!==2))return false;
  // A real turn with zero playable moves immediately advances to 'roll' in
  // roll()/act(). Reject corrupt saved 'move' states that strand the bot/UI.
  if(s.phase==='move'&&!s.remaining.some(d=>raw(s,s.turn,d).length>0))return false;
  if(s.phase==='roll'&&s.remaining.length!==0)return false;
  const [a,b]=s.dice;
  if(s.dice.length===0&&s.remaining.length>0)return false;
  if(s.dice.length===2&&
   (a===b?s.remaining.some(d=>d!==a):
    s.remaining.some(d=>d!==a&&d!==b)||
    s.remaining.filter(d=>d===a).length>1||
    s.remaining.filter(d=>d===b).length>1))return false;
  if(s.last!==null){
   if(!s.last||typeof s.last!=='object'||!integer(s.last.from)||s.last.from<0||s.last.from>=24||
     !integer(s.last.to)||s.last.to<0||s.last.to>24||
     !dieOK(s.last.die)||!s.dice.includes(s.last.die)||s.moves<1)return false;
  }
  if(s.phase==='over'){
   if(!Array.isArray(s.winners))return false;
   if(s.draw===true){
    if(s.winners.length!==0||s.stalled!==200||s.pointsWon!==undefined)return false;
   }else{
    if(s.draw!==undefined||s.winners.length!==1||!seat(s.winners[0])||
      s.off[s.winners[0]]!==15||
      s.pointsWon!==(s.off[1-s.winners[0]]>0?1:2))return false;
   }
  }else{
   if(s.winners!==undefined||s.draw!==undefined||s.pointsWon!==undefined||
     s.stalled>=200)return false;
  }
  return true;
 }catch{return false;}
}
const api={create,index,progress,raw,legal,choices,act,bot,roll,allHome,sequences,apply,pinnedHome,firstSixOccupied,validSaved};root.Backgammon=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
