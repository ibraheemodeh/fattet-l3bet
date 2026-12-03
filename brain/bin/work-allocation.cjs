#!/usr/bin/env node
'use strict';
const {readPolicy,validAllocation,summary,suggestedBudget}=require('../core/work-allocation.cjs');
function main(args=process.argv.slice(2)){
 const p=readPolicy();
 const v=validAllocation(p);
 if(!v.ok)throw Error(v.errors.join('\n'));
 const cmd=args[0]||'status';
 if(cmd==='check')return console.log('PASS: 90% games / 10% Brian budget; recorded cycles: '+p.cycles.length);
 if(cmd==='plan')return console.log(JSON.stringify(suggestedBudget(args[1]===undefined?10:Number(args[1])),null,2));
 if(cmd==='status')return console.log(JSON.stringify(summary(p),null,2));
 throw Error('Usage: node brain/bin/work-allocation.cjs [check|status|plan 10]');
}
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={main};
