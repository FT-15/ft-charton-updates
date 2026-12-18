import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const base=path.resolve(process.env.FT_CATCH_DIST??'outputs/FT차트온-0.4.13/app/resources/app/dist');
let bundle=fs.readFileSync(base+'/host.mjs','utf8');const cut=bundle.indexOf('process.parentPort?.on("message"');assert(cut>0);bundle=bundle.slice(0,cut);
bundle=bundle.replace(/from '\.\/(ft-[^']+)'/g,(_,f)=>'from '+JSON.stringify(pathToFileURL(base+'/'+f).href));
bundle=bundle.replace("import './independent-network.mjs';",'import '+JSON.stringify(pathToFileURL(base+'/independent-network.mjs').href)+';');
const moduleFile=path.resolve('work/catch24-test-module.mjs');fs.writeFileSync(moduleFile,bundle+'\nexport {WA as UsCatcher};\n');
const {UsCatcher}=await import(pathToFileURL(moduleFile));let now=Date.parse('2026-12-18T01:00:00Z'),calls=0,enabled=true;const events=[];
const source={gainers:async()=>{calls++;return calls%2?[ ]:[{symbol:'NASDAQ:TEST',name:'Synthetic',price:1,changePct:25,volume:1000000,turnover:1000000}];},active:async()=>[],halts:async()=>[],today:async()=>null};
const c=new UsCatcher({source,now:()=>now,enabled:()=>enabled,publish:e=>events.push(e)}),results=[];
async function test(name,fn){await fn();results.push({name,ok:true});console.log('PASS',name);}
await test('24시간 각 시간대에 실제 미국 포착 tick이 순위 소스를 조회',async()=>{for(let h=0;h<24;h++){now=Date.parse('2026-12-18T00:00:00Z')+h*3600000;const before=calls;await c.tick();assert.equal(calls,before+1);}});
await test('주말에도 감시 루프 유지 (시세·거래 재개는 공급자 조건)',async()=>{now=Date.parse('2026-12-19T12:00:00Z');const before=calls;await c.tick();assert.equal(calls,before+1);});
await test('미국 정규장 밖 실제 tick에서 신규 상위 진입 포착 발행',async()=>{calls=0;now=Date.parse('2026-12-20T01:00:00Z');await c.tick();now+=1000;await c.tick();assert(events.some(e=>e.time===now&&e.kind==='top'));});
await test('사용자가 포착을 끄면 24시간 모드에서도 조회 안 함',async()=>{enabled=false;const before=calls;await c.tick();assert.equal(calls,before);});
await test('watching 표시와 기존 10초 주기 일치',async()=>{enabled=true;c.start();assert.equal(c.watching,true);assert.equal(c.o.everyMs,10000);enabled=false;assert.equal(c.watching,false);c.stop();assert.equal(c.watching,false);});
const out=process.env.FT_CATCH_REPORT??'outputs/FT차트온-자동업데이트-0.4.13/US-24h-catch-tests.json';fs.writeFileSync(out,JSON.stringify({version:'0.4.13',scope:'Actual bundled catcher with synthetic data; no broker or credentials; no real orders',results},null,2));

