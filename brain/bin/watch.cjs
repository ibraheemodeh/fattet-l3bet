#!/usr/bin/env node
'use strict';
const {createMonitor}=require('../core/monitor-loop.cjs');
function main(argv=process.argv.slice(2),env=process.env){
 if(argv.length>1||(argv.length===1&&!['--once','--hourly'].includes(argv[0])))
  throw Error('Usage: node brain/bin/watch.cjs [--once|--hourly]');
 const monitor=createMonitor({intervalMs:3600000,token:env.GITHUB_TOKEN||'',
  onUpdate:r=>process.stdout.write(JSON.stringify(r,null,2)+'\n')});
 if(!argv.includes('--hourly')){
  return monitor.check().then(result=>{if(result.status==='MONITOR_ERROR')process.exitCode=1;return result;});
 }
 monitor.start();
 process.stdout.write('Brian read-only monitor running hourly on this computer; Ctrl+C stops it.\n');
 return monitor;
}
if(require.main===module){
 try{const result=main();if(result&&typeof result.catch==='function')
  result.catch(()=>{console.error('GitHub monitoring failed');process.exitCode=1;});
 }catch(e){console.error('Brian watcher rejected: '+e.message);process.exitCode=1;}
}
module.exports={main};
