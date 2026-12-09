const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {verify,safeRelative}=require('./verify-migration.cjs');
const base=fs.mkdtempSync(path.join(os.tmpdir(),'aochain-migration-test-'));
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const writeManifest=files=>fs.writeFileSync(path.join(base,'manifest.json'),'\uFEFF'+JSON.stringify({files}));
(async()=>{
 const dump=path.join(base,'realm.dump');fs.writeFileSync(dump,'disposable fixture, not a database');
 const valid={path:'realm.dump',sha256:hash(fs.readFileSync(dump))};writeManifest([valid]);
 assert.equal((await verify(base)).passed,true);
 fs.writeFileSync(dump,'changed');await assert.rejects(verify(base),/hash-mismatch/);fs.writeFileSync(dump,'disposable fixture, not a database');
 writeManifest([valid,{...valid,path:'REALM.DUMP'}]);await assert.rejects(verify(base),/invalid-entry/);
 writeManifest([{path:'../outside',sha256:valid.sha256}]);await assert.rejects(verify(base),/unsafe-path/);
 writeManifest([]);await assert.rejects(verify(base),/logical-dump-required/);
 writeManifest([valid,{path:'missing',sha256:valid.sha256}]);await assert.rejects(verify(base),/missing-entry/);
 writeManifest([valid]);fs.writeFileSync(path.join(base,'unlisted'),'fixture');await assert.rejects(verify(base),/unexpected-entry/);fs.unlinkSync(path.join(base,'unlisted'));
 const linked=path.join(base,'linked');fs.linkSync(dump,linked);await assert.rejects(verify(base),/non-regular-or-linked-file/);fs.unlinkSync(linked);
 for(const value of ['/absolute','C:/secret','a\\b','a/../b','./a','a//b'])assert.throws(()=>safeRelative(value),/unsafe-path/);
 // Files are preserved on failed verification.
 assert.equal(fs.readFileSync(dump,'utf8'),'disposable fixture, not a database');
 console.log('Payload verification passed: BOM manifests, valid hashes, corruption, traversal, duplicate case names, missing/unlisted files and logical dump requirement. No real realm used.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{for(const name of fs.readdirSync(base))fs.unlinkSync(path.join(base,name));fs.rmdirSync(base);});
