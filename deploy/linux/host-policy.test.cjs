const assert=require('node:assert/strict'),{validateCredentials}=require('./host-policy.cjs');
const fixture=()=>({api:{HOST:'127.0.0.1',PORT:'3101',TOKEN_AUTH:'o'.repeat(64),GAME_SERVICE_TOKEN:'g'.repeat(64),AOWEB_SIGNER_TOKEN:'s'.repeat(64),AOWEB_SETTLEMENT_PAUSED:'1',AOWEB_SIGNER_URL:'http://127.0.0.1:3104',DATABASE_URL:'postgresql://aoweb_api:api-fixture@127.0.0.1:55432/aochain_fresh'},game:{HOST:'127.0.0.1',PORT:'7766',TOKEN_AUTH:'g'.repeat(64),API_BASE_URL:'http://127.0.0.1:3101'},signer:{HOST:'127.0.0.1',PORT:'3104',AOWEB_SIGNER_TOKEN:'s'.repeat(64),DATABASE_URL:'postgresql://aoweb_signer_reader:signer-fixture@127.0.0.1:55432/aochain_fresh',AOWEB_GOLD_AUTHORITY_FILE:'/var/lib/aochain/signer/custody/authority.json'}});
assert.equal(validateCredentials(fixture()),true);
for(const mutate of [
 f=>f.api.TOKEN_AUTH=f.api.GAME_SERVICE_TOKEN,
 f=>f.game.TOKEN_AUTH='wrong',
 f=>f.game.DATABASE_URL=f.api.DATABASE_URL,
 f=>f.signer.TOKEN_AUTH=f.api.TOKEN_AUTH,
 f=>f.api.AOWEB_SIGNER_TOKEN=f.api.TOKEN_AUTH,
 f=>f.api.AOWEB_GOLD_AUTHORITY_FILE='/tmp/key',
 f=>f.signer.AOWEB_GOLD_AUTHORITY_FILE='/tmp/key',
 f=>f.api.AOWEB_SETTLEMENT_PAUSED='0',
 f=>f.api.HOST='0.0.0.0',
 f=>f.api.DATABASE_URL=f.api.DATABASE_URL.replace('aoweb_api','postgres'),
 f=>f.signer.DATABASE_URL=f.signer.DATABASE_URL.replace('signer-fixture','api-fixture'),
 f=>f.signer.DATABASE_URL=f.signer.DATABASE_URL.replace('127.0.0.1','remote.invalid')
]){const f=fixture();mutate(f);assert.throws(()=>validateCredentials(f));}
console.log('Private configuration policy passed: separate credentials/DB roles, restricted custody, paused settlement and loopback. Fixtures only.');
