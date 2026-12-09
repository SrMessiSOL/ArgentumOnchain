// Generates reviewable Linux host configuration; never installs or starts services.
const fs=require('node:fs'),path=require('node:path');
const specs={
 api:{root:'api',entry:'scripts/start-hosted.cjs',write:['/var/lib/aochain/api'],deny:['/var/lib/aochain/signer','/etc/aochain/signer.env']},
 game:{root:'server',entry:'scripts/start-hosted.cjs',write:['/var/lib/aochain/game'],deny:['/var/lib/aochain/signer','/etc/aochain/api.env','/etc/aochain/signer.env']},
 signer:{root:'api',entry:'dist/signer/activation.js',write:['/var/lib/aochain/signer/journal','/var/lib/aochain/signer/budget'],deny:['/etc/aochain/api.env','/etc/aochain/game.env']},
 gateway:{root:'scripts',entry:'backend-gateway.cjs /etc/aochain/gateway.json',write:[],deny:['/var/lib/aochain/signer','/etc/aochain/api.env','/etc/aochain/game.env','/etc/aochain/signer.env']}
};
function unit(name,s){return `[Unit]
Description=AOCHAIN ${name} (devnet)
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=120
StartLimitBurst=5

[Service]
Type=simple
User=aochain-${name}
Group=aochain-${name}
WorkingDirectory=/opt/aochain/current/${s.root}
${name==='gateway'?'':`EnvironmentFile=/etc/aochain/${name}.env\n`}ExecStart=/usr/local/bin/node --no-addons ${s.entry}
Restart=on-failure
RestartSec=5
TimeoutStopSec=90
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
PrivateDevices=true
ProtectSystem=strict
ProtectHome=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
CapabilityBoundingSet=
${s.write.length?'ReadWritePaths='+s.write.join(' ')+'\n':''}InaccessiblePaths=${s.deny.join(' ')}
${name==='signer'?'ReadOnlyPaths=/var/lib/aochain/signer/custody\n':''}StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
`;}
function render(directory){fs.mkdirSync(directory,{recursive:true});for(const [name,s] of Object.entries(specs))fs.writeFileSync(path.join(directory,`aochain-${name}.service`),unit(name,s));}
if(require.main===module){if(!process.argv[2])throw Error('Specify an output directory');render(path.resolve(process.argv[2]));console.log('Units generated; no service installed or started.');}
module.exports={specs,unit,render};
