// Offline SDK loading check, with the same native-addon policy as the services.
const assert=require('node:assert/strict'),path=require('node:path'),{createRequire}=require('node:module');
assert(process.execArgv.includes('--no-addons'),'Run node --no-addons deploy/linux/runtime.test.cjs');
assert.throws(()=>process.dlopen({exports:{}},'deliberately-unused.node'),{code:'ERR_DLOPEN_DISABLED'});
const api=createRequire(path.resolve(__dirname,'../../api/package.json'));
const {Connection,PublicKey}=api('@solana/web3.js');api('@solana/spl-token');api('@metaplex-foundation/umi-bundle-defaults');
assert(!Object.keys(require.cache).some(file=>/[\\/]stream-json[\\/]/.test(file)),'Investigate a newly loaded legacy streaming parser');
(async()=>{
 let calls=0;
 const connection=new Connection('https://offline-fixture.invalid',{
  fetch:async(_url,options)=>{
   const request=JSON.parse(options.body);calls++;
   const result=request.method==='getBlockHeight'?123:request.method==='getBalance'?{context:{slot:1},value:7}:null;
   assert.notEqual(result,null,'Only expected fixture requests');
   return new Response(JSON.stringify({jsonrpc:'2.0',id:request.id,result}),{status:200,headers:{'Content-Type':'application/json'}});
  }
 });
 assert.equal(await connection.getBlockHeight('finalized'),123);
 assert.equal(await connection.getBalance(new PublicKey('11111111111111111111111111111111'),'finalized'),7);
 assert.equal(calls,2);
 assert(!Object.keys(require.cache).some(file=>/[\\/]stream-json[\\/]/.test(file)),'Legacy streaming parser loaded during JSON RPC');
 console.log('Native addons disabled; SDK loading and two mocked HTTP JSON-RPC reads do not load stream-json. No network calls; not full application reachability analysis.');
})().catch(error=>{console.error(error);process.exitCode=1;});
