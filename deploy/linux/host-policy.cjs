function requirePolicy(ok){if(!ok)throw Error('Private host configuration policy failed');}
function validateCredentials({api,game,signer}){
 const long=(value,size)=>typeof value==='string'&&value.length>=size&&!/REPLACE|example/i.test(value);
 requirePolicy(long(api.TOKEN_AUTH,32)&&long(api.GAME_SERVICE_TOKEN,32)&&api.TOKEN_AUTH!==api.GAME_SERVICE_TOKEN);
 requirePolicy(game.TOKEN_AUTH===api.GAME_SERVICE_TOKEN&&!game.GAME_SERVICE_TOKEN&&!game.DATABASE_URL);
 requirePolicy(long(api.AOWEB_SIGNER_TOKEN,64)&&api.AOWEB_SIGNER_TOKEN===signer.AOWEB_SIGNER_TOKEN);
 requirePolicy(![api.TOKEN_AUTH,api.GAME_SERVICE_TOKEN].includes(api.AOWEB_SIGNER_TOKEN));
 requirePolicy(!signer.TOKEN_AUTH&&!signer.GAME_SERVICE_TOKEN&&!api.AOWEB_GOLD_AUTHORITY_FILE&&!api.AOWEB_DEVNET_ISSUER_FILE);
 requirePolicy(api.AOWEB_SETTLEMENT_PAUSED==='1');
 requirePolicy(api.HOST==='127.0.0.1'&&api.PORT==='3101'&&game.HOST==='127.0.0.1'&&game.PORT==='7766'&&signer.HOST==='127.0.0.1'&&signer.PORT==='3104');
 requirePolicy(api.AOWEB_SIGNER_URL==='http://127.0.0.1:3104'&&game.API_BASE_URL==='http://127.0.0.1:3101');
 const database=(raw,user)=>{const u=new URL(raw);requirePolicy(['postgres:','postgresql:'].includes(u.protocol)&&u.hostname==='127.0.0.1'&&u.port==='55432'&&u.pathname==='/aochain_fresh'&&u.username===user&&!!u.password&&!u.search&&!u.hash);return u;};
 const a=database(api.DATABASE_URL,'aoweb_api'),s=database(signer.DATABASE_URL,'aoweb_signer_reader');
 requirePolicy(a.password!==s.password);
 requirePolicy(signer.AOWEB_GOLD_AUTHORITY_FILE==='/var/lib/aochain/signer/custody/authority.json');
 return true;
}
module.exports={validateCredentials};
