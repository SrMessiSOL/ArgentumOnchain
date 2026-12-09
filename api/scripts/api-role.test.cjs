const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{Client}=require('pg');
async function main(){
 const url=new URL(process.env.AOCHAIN_SECURITY_ADMIN_DATABASE_URL||'http://invalid');
 assert(['postgres:','postgresql:'].includes(url.protocol)&&url.hostname==='127.0.0.1'&&url.port==='55439'&&url.username==='aochain_test_admin','Dedicated disposable PostgreSQL fixture required');url.pathname='/postgres';
 const admin=new Client({connectionString:url.toString()}),name='aochain_api_role_test_'+Date.now();let client,runtime,databaseCreated=false,ownerCreated=false;
 await admin.connect();
 try{
  assert.equal((await admin.query("SELECT COUNT(*)::int n FROM pg_roles WHERE rolname IN ('aoweb_owner','aoweb_api')")).rows[0].n,0,'Do not reuse existing roles');
  await admin.query('CREATE ROLE aoweb_owner NOLOGIN');ownerCreated=true;
  await admin.query(`CREATE DATABASE "${name}" OWNER aoweb_owner`);databaseCreated=true;
  const target=new URL(url);target.pathname='/'+name;client=new Client({connectionString:target.toString()});await client.connect();
  await client.query('SET ROLE aoweb_owner');await client.query(fs.readFileSync(path.resolve(__dirname,'../schema.sql'),'utf8'));await client.query('RESET ROLE');
  const policy=fs.readFileSync(path.resolve(__dirname,'../api-role-schema.sql'),'utf8').replaceAll('DATABASE aochain_fresh','DATABASE '+name);
  await client.query(policy);await client.query(policy);
  const role=(await client.query("SELECT rolsuper,rolcreatedb,rolcreaterole,rolreplication,rolbypassrls,rolcanlogin FROM pg_roles WHERE rolname='aoweb_api'")).rows[0];assert(Object.values(role).every(value=>value===false));
  // A real API login is required to test SET ROLE denial: an admin session's
  // initial superuser identity can SET ROLE even after SET ROLE to a lesser role.
  const password=crypto.randomBytes(24).toString('hex');await client.query("ALTER ROLE aoweb_api LOGIN PASSWORD '"+password+"'");
  const runtimeUrl=new URL(target);runtimeUrl.username='aoweb_api';runtimeUrl.password=password;runtime=new Client({connectionString:runtimeUrl.toString()});await runtime.connect();
  assert.equal((await runtime.query('SELECT current_user AS name')).rows[0].name,'aoweb_api');
  const id=crypto.randomUUID();await runtime.query("INSERT INTO accounts(id,name,email) VALUES($1,'fixture','api-role@example.invalid')",[id]);
  await runtime.query("UPDATE accounts SET name='updated fixture' WHERE id=$1",[id]);assert.equal((await runtime.query('SELECT COUNT(*)::int n FROM accounts WHERE id=$1',[id])).rows[0].n,1);
  await runtime.query('DELETE FROM accounts WHERE id=$1',[id]);
  for(const sql of ['CREATE TABLE public.forbidden(id int)','CREATE TEMP TABLE forbidden(id int)','ALTER TABLE accounts ADD COLUMN forbidden int','DROP TABLE accounts CASCADE','TRUNCATE accounts CASCADE','CREATE ROLE forbidden_api_role','SET ROLE aoweb_owner','SELECT * FROM pg_authid','ALTER ROLE aoweb_api SUPERUSER'])await assert.rejects(runtime.query(sql),{code:'42501'});
  await client.query('SET ROLE aoweb_owner');await client.query('CREATE TABLE public.future_fixture(id int)');await client.query('RESET ROLE');
  await runtime.query('INSERT INTO future_fixture VALUES(1)');await runtime.query('DELETE FROM future_fixture');await runtime.end();runtime=null;
  await client.query('ALTER ROLE aoweb_api NOLOGIN');
  await client.query('ALTER ROLE aoweb_api BYPASSRLS');await assert.rejects(client.query(policy));await client.query('ALTER ROLE aoweb_api NOBYPASSRLS');
  console.log('Native API SQL role passed: DML/default grants allowed, schema/role/private-catalog/owner escalation and truncation denied; preparation role remains NOLOGIN. Disposable fixture only.');
 }finally{
  if(runtime)await runtime.end();
  if(client)await client.end();
  if(databaseCreated)await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  if(ownerCreated){await admin.query('DROP ROLE IF EXISTS aoweb_api');await admin.query('DROP ROLE aoweb_owner');}
  await admin.end();
 }
}
main().catch(error=>{console.error('Disposable API role check did not pass; category: '+(error.code||error.name));process.exitCode=1;});
