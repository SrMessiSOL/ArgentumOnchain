const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {render,specs}=require('./render.cjs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'aochain-units-'));
try{
 render(tmp);
 for(const [name,s] of Object.entries(specs)){
  const text=fs.readFileSync(path.join(tmp,`aochain-${name}.service`),'utf8');
  assert(text.includes('User=aochain-'+name));assert(text.includes('ProtectSystem=strict'));assert(text.includes('NoNewPrivileges=true'));assert(text.includes('UMask=0077'));
  assert(text.includes('ExecStart=/usr/local/bin/node --no-addons '));
  assert(!text.includes('User=root'));assert(!text.includes('MemoryDenyWriteExecute')); // Node V8 requires JIT.
  if(name!=='signer')assert(text.includes('InaccessiblePaths=/var/lib/aochain/signer'));
  for(const writable of s.write)assert(writable.startsWith('/var/lib/aochain/'));
  assert(!text.includes('ReadWritePaths=/opt'));assert(!text.includes('ExecStartPre=')&&!text.includes('migrate'));
 }
 assert(fs.readFileSync(path.join(tmp,'aochain-signer.service'),'utf8').includes('dist/signer/activation.js'));
 console.log('Four restricted units passed generation checks; this does not execute systemd or validate Linux ACLs.');
}finally{for(const file of fs.readdirSync(tmp))fs.unlinkSync(path.join(tmp,file));fs.rmdirSync(tmp);}
