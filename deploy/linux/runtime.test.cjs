// Offline SDK loading check, with the same native-addon policy as the services.
const assert=require('node:assert/strict'),path=require('node:path'),{createRequire}=require('node:module');
assert(process.execArgv.includes('--no-addons'),'Run node --no-addons deploy/linux/runtime.test.cjs');
assert.throws(()=>process.dlopen({exports:{}},'deliberately-unused.node'),{code:'ERR_DLOPEN_DISABLED'});
const api=createRequire(path.resolve(__dirname,'../../api/package.json'));
api('@solana/web3.js');api('@solana/spl-token');api('@metaplex-foundation/umi-bundle-defaults');
assert(!Object.keys(require.cache).some(file=>/[\\/]stream-json[\\/]/.test(file)),'Investigate a newly loaded legacy streaming parser');
console.log('Native addon loading is disabled; current Solana/Metaplex SDK loading does not load stream-json. This is startup evidence, not full application reachability analysis.');
