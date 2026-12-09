// Offline preparation checks only: no service startup, real keys, DB or network.
const path=require('node:path'),{spawnSync}=require('node:child_process');
for(const test of ['render.test.cjs','host-policy.test.cjs','verify-migration.test.cjs','runtime.test.cjs']){
 const result=spawnSync(process.execPath,['--no-addons',path.join(__dirname,test)],{stdio:'inherit'});
 if(result.error||result.status!==0){console.error('Offline preparation checks did not pass.');process.exit(1);}
}
console.log('All offline preparation checks passed. Linux execution, source restore and public access remain separate gates.');
