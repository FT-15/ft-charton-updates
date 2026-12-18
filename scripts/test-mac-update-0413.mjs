import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {userInfo} from 'node:os';import {spawn,spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
assert.equal(process.platform,'darwin');
const home=userInfo().homedir,base=path.resolve('build/native-update-test'),profile=path.join(home,'Library/Application Support/FlowerTiger/FTChartOn'),install=path.join(home,'Applications/FT차트온.app'),archive=path.resolve(process.env.FT_UPDATE_ZIP),manifest=JSON.parse(fs.readFileSync(archive.replace(/\.zip$/,'.json'))),version='0.4.13',results=[];
assert(archive.startsWith(path.resolve('dist')+path.sep));assert.equal(manifest.version,version);assert(!fs.existsSync(install),'CI fixture app must not already exist');fs.mkdirSync(base,{recursive:true});fs.mkdirSync(path.dirname(install),{recursive:true});
const fixtures={'.kr-chart/toss.json':'{"clientId":"fixture-only","clientSecret":"fixture-only"}','.kr-chart/broker.json':'{"domestic":"toss"}','.kr-chart/ft-trading.json':'{"enabled":false}','.kr-chart/fixture-settings.json':'{"fixture":"preserve scanner and chart settings"}','.codex/auth.json':'{"fixture":"not an actual credential"}','.claude/fixture.json':'{"fixture":"preserve AI config"}'};
for(const [p,data]of Object.entries(fixtures)){const file=path.join(profile,p);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data,{mode:0o600});}
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),tracked=Object.keys(fixtures).map(p=>path.join(profile,p)),before=tracked.map(sha),bytes=fs.readFileSync(archive);assert.equal(sha(archive),manifest.sha256);
const run=async(cmd,args)=>{const p=spawnSync(cmd,args,{encoding:'utf8',timeout:120000});assert.equal(p.status,0,`${cmd}: ${p.stderr?.slice(-2000)}`);};
await run('/usr/bin/ditto',[path.resolve('build/unpacked/FT차트온.app'),install]);
const releaseUrl='https://api.github.com/repos/FT-15/ft-charton-updates/releases/latest',jsonUrl=manifest.url.replace(/\.zip$/,'.json');
const fetch=async url=>url===releaseUrl?Response.json({tag_name:'v'+version,draft:false,prerelease:false,assets:[{name:path.basename(archive),size:bytes.length,browser_download_url:manifest.url},{name:path.basename(jsonUrl),size:400,browser_download_url:jsonUrl}]}):url===jsonUrl?Response.json(manifest):url===manifest.url?new Response(bytes,{headers:{'content-length':String(bytes.length)}}):new Response('',{status:404});
for(const [label,helper,exe]of [['legacy-046',path.resolve('build/unpacked/FT차트온.app/Contents/Resources/app/src/ft-mac-updater.mjs'),'Electron'],['current',path.resolve('stage/FT차트온.app/Contents/Resources/app/src/ft-mac-updater.mjs'),'FTChartOn']]){
 const {createMacUpdater}=await import(pathToFileURL(helper));let launched;const dir=path.join(profile,'userData/updates');fs.mkdirSync(dir,{recursive:true});
 const launch=(command,args,options)=>{
  const script=fs.readFileSync(args[0],'utf8');assert(script.includes('codesign --verify --deep --strict'));assert(script.includes('previous app restored'));
  // Exercise actual native replacement/selftest. Suppress only the final GUI reopen in this unattended CI fixture.
  fs.writeFileSync(args[0],script.replaceAll('/usr/bin/open "$install"','say "CI: final GUI reopen suppressed"'));
  const child=spawn(command,args,{...options,detached:false,stdio:'ignore'});launched=new Promise(resolve=>child.once('exit',resolve));child.unref=()=>{};return child;
 };
 const updater=createMacUpdater({platform:'darwin',arch:process.arch,current:label==='current'?'0.4.9':'0.4.6',packaged:true,execPath:path.join(install,'Contents/MacOS',exe),dir,home,pid:99999999,fetch,run,launch,server:async()=>releaseUrl,prefs:async()=>({check:true})});
 await updater.check();assert.equal(updater.status().state,'available');assert.deepEqual(tracked.map(sha),before);results.push({name:label+': update available, credentials unchanged',ok:true});
 assert(await updater.download(),JSON.stringify(updater.status()));assert.equal(updater.status().state,'ready');assert.deepEqual(tracked.map(sha),before);results.push({name:label+': verified ZIP extracted and native codesign passed',ok:true});
 assert.equal(await updater.apply('quit'),false);assert(await updater.apply('restart'));const code=await launched;assert.equal(code,0,fs.readFileSync(path.join(dir,'update-mac.log'),'utf8'));assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'started.json'))).version,version);assert.equal(JSON.parse(fs.readFileSync(path.join(install,'Contents/Resources/app/package.json'))).version,version);assert.deepEqual(tracked.map(sha),before);
 await run('/usr/bin/codesign',['--verify','--deep','--strict',install]);assert(!fs.existsSync(path.join(dir,'failed.json')));results.push({name:label+': actual app replacement, native executable selftest, settings and broker/AI fixtures preserved',ok:true});
 updater.stop();
}
const report={platform:process.platform,arch:process.arch,version,passed:results.length,results,liveCredentialsUsed:false,liveOrdersSent:0,scope:'Native macOS: real ditto, codesign, app swap and packaged executable selftest; mock release transport of exact ZIP bytes; final GUI reopen suppressed. Initial downloaded-app Gatekeeper approval and notarization are not tested.'};
fs.writeFileSync(`dist/FTChartOn-${process.env.FT_UPDATE_FLAVOR}-native-update-tests.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));

