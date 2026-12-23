'use strict';
const roles=require('./roles.json').roles.map(r=>r.id);
function metrics(rows){
 const seen=new Set(),events=[];
 let tokens=0,duration=0;
 if(!Array.isArray(rows)||!rows.length)throw Error('Empty telemetry');
 for(const row of rows){
  const {role,startMs,endMs,totalTokens}=row;
  if(!roles.includes(role)||seen.has(role)||![startMs,endMs].every(n=>Number.isSafeInteger(n)&&n>=0)||endMs<=startMs)
   throw Error('Invalid role or time interval');
  seen.add(role);
  events.push([startMs,1],[endMs,-1]);
  duration+=endMs-startMs;
  if(totalTokens===null)tokens=null;
  else if(!Number.isSafeInteger(totalTokens)||totalTokens<0)throw Error('Invalid tokens');
  else if(tokens!==null)tokens+=totalTokens;
 }
 events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 let active=0,peak=0;
 for(const [,delta] of events)peak=Math.max(peak,active+=delta);
 return {peak,elapsedMs:events.at(-1)[0]-events[0][0],workerMs:duration,totalTokens:tokens,
  durations:rows.map(r=>({role:r.role,ms:r.endMs-r.startMs}))};
}
module.exports={metrics};
