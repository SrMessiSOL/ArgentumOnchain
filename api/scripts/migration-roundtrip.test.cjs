// Linux CI only. Synthetic data in newly-created databases; no realm connection.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {Client}=require('pg');
let stage='preflight';
async function main(){
 const base=new URL(process.env.AOCHAIN_SECURITY_ADMIN_DATABASE_URL||'http://invalid');
 const container=process.env.AOCHAIN_TEST_POSTGRES_CONTAINER||'';
 assert(['postgres:','postgresql:'].includes(base.protocol)&&base.hostname==='127.0.0.1'&&base.port==='55439'&&base.username==='aochain_test_admin'&&/^[a-f0-9]{12,64}$/.test(container),'Dedicated disposable Docker fixture required');
 base.pathname='/postgres';
 const admin=new Client({connectionString:base.toString()}),created=[],clients=[];
 const suffix=Date.now()+'_'+crypto.randomBytes(4).toString('hex');
 const source='aochain_migration_source_'+suffix,target='aochain_migration_target_'+suffix;
 const database=async name=>{assert(/^aochain_migration_(source|target)_\d+_[a-f0-9]+$/.test(name));await admin.query(`CREATE DATABASE "${name}"`);created.push(name);const u=new URL(base);u.pathname='/'+name;const c=new Client({connectionString:u.toString()});await c.connect();clients.push(c);return c;};
 const state=async c=>{
  const result={};for(const table of ['accounts','characters','game_assets','game_asset_operations','economy_intents','character_items'])result[table]=(await c.query(`SELECT to_jsonb(t) AS row FROM ${table} t ORDER BY to_jsonb(t)::text`)).rows.map(r=>r.row);
  return result;
 };
 await admin.connect();
 try{
  const a=await database(source);
  stage='load schema';
  for(const schema of ['schema.sql','wallet-schema.sql','economy-schema.sql','game-assets-schema.sql'])await a.query(fs.readFileSync(path.resolve(__dirname,'..',schema),'utf8'));
  await a.query("SELECT set_config('aoweb.economy_writer','yes',false)");
  const account=crypto.randomUUID(),wallet='offline-wallet-not-an-address',ids=[];
  stage='seed synthetic pending operations';
  await a.query('INSERT INTO accounts(id,name,email) VALUES($1,$2,$3)',[account,'Migration fixture','migration@example.invalid']);
  for(const kind of ['mint','stake','withdraw']){
   const character=crypto.randomUUID(),asset=crypto.randomUUID(),operation=crypto.randomUUID();ids.push({character,asset,operation,kind});
   const address='offline-asset-'+asset;
   await a.query('INSERT INTO characters(id,account_id,name,chain_state,chain_required,asset_address,economy_lock,gold) VALUES($1,$2,$3,$4,TRUE,$5,$6,100)',[character,account,kind+' fixture',kind==='mint'?'offchain':kind==='stake'?'unstaked':'staked',kind==='mint'?null:address,operation]);
   if(kind==='withdraw')await a.query("INSERT INTO economy_intents(id,account_id,character_id,kind,amount,wallet,state,transaction_bytes,message_bytes,signature,last_valid_height) VALUES($1,$2,$3,'withdraw',17,$4,'signed',$5,$6,$7,999999)",[operation,account,character,wallet,'synthetic-gold-bytes','synthetic-gold-message','synthetic-gold-signature']);
   else{
    await a.query("INSERT INTO game_assets(id,kind,character_id,asset_address,issuer_address,metadata_uri,state) VALUES($1,'character',$2,$3,$4,$5,$6)",[asset,character,address,'offline-issuer','https://fixture.invalid/metadata',kind==='mint'?'reserved':'active']);
    await a.query("INSERT INTO game_asset_operations(id,account_id,character_id,asset_id,kind,wallet,state,transaction_bytes,message_bytes,signature,last_valid_height) VALUES($1,$2,$3,$4,$5,$6,'signed',$7,$8,$9,999999)",[operation,account,character,asset,kind,wallet,'synthetic-'+kind+'-bytes','synthetic-'+kind+'-message','synthetic-'+kind+'-signature']);
   }
  }
  const before=await state(a);
  stage='logical dump';
  const dump=execFileSync('docker',['exec',container,'pg_dump','-U','aochain_test_admin','--format=custom','--no-owner','--no-privileges',source],{maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']});
  // Exercise authenticated encryption in memory; these keys are disposable fixtures.
  const key=crypto.randomBytes(32),nonce=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,nonce);
  const encrypted=Buffer.concat([cipher.update(dump),cipher.final()]),tag=cipher.getAuthTag();
  const decrypt=bytes=>{const d=crypto.createDecipheriv('aes-256-gcm',key,nonce);d.setAuthTag(tag);return Buffer.concat([d.update(bytes),d.final()]);};
  const changed=Buffer.from(encrypted);changed[changed.length-1]^=1;assert.throws(()=>decrypt(changed));const restored=decrypt(encrypted);assert(dump.equals(restored));key.fill(0);
  const b=await database(target);
  stage='restore and compare';
  execFileSync('docker',['exec','-i',container,'pg_restore','-U','aochain_test_admin','--exit-on-error','--no-owner','--no-privileges','--dbname='+target],{input:restored,maxBuffer:64*1024*1024,stdio:['pipe','pipe','pipe']});
  assert.deepEqual(await state(b),before,'Logical restore changed synthetic state');
  assert.equal((await b.query('SELECT COUNT(*)::int n FROM characters WHERE economy_lock IS NOT NULL')).rows[0].n,3);
  await assert.rejects(b.query('UPDATE characters SET economy_lock=NULL WHERE id=$1',[ids[0].character]),{code:'P0001'});
  const mint=ids[0];await assert.rejects(b.query("INSERT INTO game_asset_operations(id,account_id,character_id,asset_id,kind,wallet,transaction_bytes,message_bytes,last_valid_height) VALUES($1,$2,$3,$4,'mint',$5,'fixture','fixture',1)",[crypto.randomUUID(),account,mint.character,mint.asset,wallet]),{code:'23505'});
  assert.deepEqual(await state(b),before,'Rejected writes altered restored fixture state');
  stage='passed';
  console.log('Native PostgreSQL logical dump/encrypted roundtrip/restore passed: synthetic pending mint, stake and SPL bytes/signatures/locks preserved; tampering, duplicate mint and unguarded unlock rejected. Not a real-realm or chain test.');
 }finally{
  for(const c of clients)await c.end();
  for(const name of created.reverse())await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  await admin.end();
 }
}
main().catch(error=>{console.error('Disposable migration roundtrip did not pass; stage: '+stage+'; category: '+(error.code||error.name)+'. No live realm was used.');process.exitCode=1;});
