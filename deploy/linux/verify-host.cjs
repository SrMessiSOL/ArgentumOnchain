// Read-only post-install check. Run as root after private restore, before admission.
const fs=require('node:fs'),{spawnSync}=require('node:child_process');
const {parseEnv}=require('node:util');
const {validateCredentials}=require('./host-policy.cjs');
function check(ok,message){if(!ok)throw Error(message);}
async function main(){
 check(process.platform==='linux'&&process.getuid()===0,'Run read-only verifier as root on Linux');
 for(const name of ['api','game','signer','gateway']){
  const unit=spawnSync('systemctl',['show',`aochain-${name}.service`,'--property=ExecStart','--value'],{encoding:'utf8'});
  check(unit.status===0&&unit.stdout.includes('--no-addons'),`${name}: native addon loading is not disabled`);
 }
 const environments={};
 for(const name of ['api','game','signer']){
  const file=`/etc/aochain/${name}.env`,st=fs.lstatSync(file);
  check(st.isFile()&&!st.isSymbolicLink()&&st.uid===0&&(st.mode&0o777)===0o600,`${name}: environment must be a root-owned regular 0600 file`);
  environments[name]=parseEnv(fs.readFileSync(file,'utf8'));
 }
 validateCredentials(environments);
 const cfg=JSON.parse(fs.readFileSync('/etc/aochain/gateway.json','utf8'));
 check(cfg.enabled===false,'Keep admission closed during private restore verification');
 check(cfg.rankedBridgeEnabled!==true,'Ranked bridge requires separate review');
 check(new URL(cfg.backendOrigin).protocol==='https:'&&!cfg.backendOrigin.includes('.invalid'),'Configure real HTTPS backend origin');
 check(/^[a-f0-9]{64}$/i.test(cfg.proxyHmacKey),'Configure separate proxy credential');
 const custody='/var/lib/aochain/signer/custody';
 for(const role of ['api','game','gateway']){
  const result=spawnSync('runuser',['-u',`aochain-${role}`,'--','test','-r',custody]);
  check(result.status===1,`${role}: custody denial was not established`);
 }
 const ss=spawnSync('ss',['-H','-lnt'],{encoding:'utf8'});check(ss.status===0,'Cannot inspect TCP listeners');
 const found=new Set();
 for(const line of ss.stdout.split('\n')){
  const address=line.trim().split(/\s+/)[3]||'';
  const match=address.match(/:(3101|3103|3104|7766|55432)$/);
  if(match){check(/^127\.0\.0\.1:/.test(address),'Internal listener is not IPv4 loopback');found.add(Number(match[1]));}
 }
 check([3101,3103,3104,7766,55432].every(port=>found.has(port)),'Expected private listeners are missing');
 for(const port of [3101,7766]){
  const r=await fetch(`http://127.0.0.1:${port}/health`,{signal:AbortSignal.timeout(5000)});
  check(r.ok,'Local service health unavailable');const data=await r.json();check(port===3101?data.ok===true:data.ready===true,'Service not ready');
 }
 console.log('Private Linux permissions/listeners/API/game checks passed. Not a migration, backup, wallet or public-release approval.');
}
main().catch(()=>{console.error('Linux private verification failed; inspect locally. No credentials were printed or configuration changed.');process.exitCode=1;});
