// Verify an already decrypted, privately staged payload. Never decrypts or restores.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function deny(category){throw Error(category);}
function safeRelative(value){
 if(typeof value!=='string'||!value||value.includes('\\')||value.includes(':')||value.includes('\0')||value.startsWith('/')||value.split('/').some(p=>!p||p==='.'||p==='..'))deny('unsafe-path');
 return value;
}
async function digest(file){
 const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0));
 try{
  const before=fs.fstatSync(fd);if(!before.isFile())deny('non-regular-file');
  const hash=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(null,{fd,autoClose:false}))hash.update(chunk);
  const after=fs.fstatSync(fd);if(before.size!==after.size||before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs)deny('file-changed');
  return {sha256:hash.digest('hex'),bytes:after.size};
 }finally{fs.closeSync(fd);}
}
async function verify(root){
 const base=path.resolve(root);if(fs.lstatSync(base).isSymbolicLink())deny('linked-root');
 const manifestPath=path.join(base,'manifest.json'),stat=fs.lstatSync(manifestPath);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>10*1024*1024)deny('invalid-manifest');
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8').replace(/^\uFEFF/,''));
 if(!Array.isArray(manifest.files)||manifest.files.length>100000)deny('invalid-manifest');
 const expected=new Map(),caseNames=new Set();
 for(const entry of manifest.files){
  const relative=safeRelative(entry.path),folded=relative.toLowerCase();
  if(relative==='manifest.json'||caseNames.has(folded)||!/^[a-f0-9]{64}$/i.test(entry.sha256))deny('invalid-entry');
  caseNames.add(folded);expected.set(relative,entry.sha256.toLowerCase());
 }
 if(!expected.has('realm.dump'))deny('logical-dump-required');
 let count=0,bytes=0,visited=0;
 async function walk(dir,prefix=''){
  if(prefix.split('/').length>64)deny('excessive-depth');
  for(const name of fs.readdirSync(dir)){
   if(++visited>100000)deny('too-many-entries');
   const relative=prefix+name,file=path.join(dir,name),info=fs.lstatSync(file);
   if(info.isSymbolicLink())deny('linked-entry');
   if(info.isDirectory()){await walk(file,relative+'/');continue;}
   if(relative==='manifest.json')continue;
   if(!info.isFile()||info.nlink!==1)deny('non-regular-or-linked-file');
   if(!expected.has(relative))deny('unexpected-entry');
   if(++count>100000)deny('too-many-files');
   const result=await digest(file);if(result.sha256!==expected.get(relative))deny('hash-mismatch');
   bytes+=result.bytes;expected.delete(relative);
  }
 }
 await walk(base);if(expected.size)deny('missing-entry');
 return {passed:true,files:count,bytes,scope:'Payload hashes only; not dump restoration, custody, chain reconciliation or archive authenticity'};
}
module.exports={safeRelative,verify};
if(require.main===module){
 if(process.argv.length!==3){console.error('Usage: node verify-migration.cjs <private-payload-directory>');process.exitCode=1;}
 else verify(process.argv[2]).then(result=>console.log(JSON.stringify(result))).catch(()=>{console.error('Migration payload integrity check failed. No restore or modification performed; inspect privately.');process.exitCode=1;});
}
