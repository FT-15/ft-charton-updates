const fs=require('fs'),path=require('path'),{spawn,spawnSync}=require('child_process');
const base=fs.mkdtempSync(path.resolve('work/ui-layout-')),out=path.resolve(process.env.FT_UI_OUTPUT||'outputs/FT차트온-자동업데이트-0.4.16'),mac=process.platform==='darwin',target=base+(mac?'/FT차트온.app':'/app');fs.mkdirSync(out,{recursive:true});
fs.cpSync(process.env.FT_UI_APP||'outputs/FT차트온-0.4.16/app',target,{recursive:true,verbatimSymlinks:true});const resources=target+(mac?'/Contents/Resources':'/resources'),executable=target+(mac?'/Contents/MacOS/FTChartOn':'/FTChartOn.exe');
const check=async function(win,out){
 const fs=await import('node:fs/promises'),wait=ms=>new Promise(r=>setTimeout(r,ms)),results=[];
 const js=fn=>win.webContents.executeJavaScript('('+fn.toString()+')()');
 const until=async fn=>{for(let i=0;i<150;i++){if(await js(fn))return true;await wait(40);}return false;};
 const test=async(name,fn)=>{const ok=await fn();results.push({name,ok});if(!ok)throw Error(name);};
 win.show();win.setMinimumSize(0,0);win.setContentSize(1280,800);await wait(3500);
 await js(()=>{[...document.querySelectorAll('button')].find(b=>b.textContent==='나중에 설정')?.click();document.getElementById('ft-first-run')?.close();[...document.querySelectorAll('button')].find(b=>b.textContent==='기본값으로 시작')?.click();});
 await js(()=>{
  const baseFetch=window.fetch.bind(window),baseTimeout=window.setTimeout.bind(window);
  window.setTimeout=(fn,ms,...args)=>baseTimeout(fn,ms===15000?800:ms,...args);
  const f=window.__feedback={mode:'normal',calls:[],failStatus:false,state:{config:{budget:50000,maxSymbol:10000,dailyLoss:100000,orderValue:10000,stopPct:2,targetPct:3,trailPct:1,holdMinutes:20,maxSpreadPct:.5,feeBufferPct:1},modes:['ai'],aiProvider:'chatgpt',account:'paper',armed:null,entries:false,managing:false,halted:false,risk:{used:0,pnl:0},catchSettings:{on:true,us:true},ai:{busy:false,history:[],waitReason:'새 포착 후보 대기'},positions:[],candidates:[],notes:[]}};
  window.fetch=async(url,init)=>{
   let q;try{q=JSON.parse(init?.body);}catch{}if(url!=='/execute'||!q)return baseFetch(url,init);
   if(q.type==='autotrade.easy_status'){if(f.failStatus)return Response.json({ok:false,error:{message:'검증용 상태 조회 실패'}});return Response.json({ok:true,value:structuredClone(f.state)});}
   if(!['autotrade.easy_start','autotrade.easy_stop_entries','autotrade.pause','autotrade.bot_release','autotrade.easy_configure','autotrade.easy_account','settings.set_catches'].includes(q.type))return baseFetch(url,init);
   f.calls.push(q.type);f.params=q.params;const apply=()=>{const s=f.state;if(q.type==='autotrade.easy_start'){s.entries=true;s.managing=true;}if(q.type==='autotrade.easy_stop_entries')s.entries=false;if(q.type==='autotrade.pause'){s.entries=false;s.managing=false;s.halted=true;}if(q.type==='autotrade.bot_release')s.halted=false;if(q.type==='autotrade.easy_configure'){const{modes,aiProvider,...config}=q.params;s.config=config;s.modes=modes;s.aiProvider=aiProvider;}if(q.type==='settings.set_catches')s.catchSettings={on:true,us:true};if(q.type==='autotrade.easy_account'){s.account=q.params.account;s.armed=s.account==='broker'?{env:'real',kind:'fixture'}:null;}return Response.json({ok:true,value:{started:q.type==='autotrade.easy_start'}});};
   if(f.mode==='reject')return Response.json({ok:false,error:{message:'검증용: 증권사 연결을 확인하세요.'}});
   if(f.mode==='hold')return new Promise(resolve=>{f.release=()=>resolve(apply());});
   if(f.mode==='hang')return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new DOMException('fixture timeout','AbortError')),{once:true}));
   if(f.mode==='ackStopped')return Response.json({ok:true,value:{started:true}});
   if(f.mode==='statusAfterAck'){const response=apply();f.failStatus=true;return response;}
   return apply();
  };
  document.getElementById('ft-easy-open').click();
 });
 await test('Initial UI shows confirmed stopped state and no buy claim',()=>until(()=>document.querySelector('#ft-easy [data-action=start]')&&document.querySelector('#ft-easy .ft-live-line').textContent.includes('신규 매수 중지')));
 await test('Account and release controls contain no keyword inputs',()=>js(()=>!document.querySelector('#ft-easy input[type=text],#ft-easy input:not([type])')));
 await js(()=>{document.querySelector('#ft-easy .ft-easy-actions>details').open=true;document.querySelector('#ft-easy [data-action=real]').click();});
 await test('Broker account switches with a button and no phrase; remains stopped',()=>until(()=>{const f=window.__feedback;return f.state.account==='broker'&&!f.state.entries&&!('words' in f.params)&&document.querySelector('#ft-easy .ft-feedback').dataset.tone==='success';}));
 await js(()=>document.querySelector('#ft-easy [data-action=paper]').click());await until(()=>window.__feedback.state.account==='paper'&&!document.getElementById('ft-easy').hasAttribute('aria-busy'));
 await js(()=>{window.__feedback.mode='hold';const n=document.querySelector('#ft-easy [data-action=start]');window.__feedback.startNode=n;n.click();n.click();});
 await test('Click immediately shows request progress and prevents duplicate start',()=>until(()=>{const d=document.getElementById('ft-easy'),f=window.__feedback;return d.getAttribute('aria-busy')==='true'&&d.querySelector('.ft-feedback').textContent.includes('요청 중')&&f.calls.filter(x=>x==='autotrade.easy_start').length===1&&d.querySelector('[data-action=start]').disabled&&[...d.querySelectorAll('input,select')].every(n=>n.disabled);}));
 await js(()=>{window.__feedback.mode='normal';window.__feedback.release();});
 await test('Start success appears only after status confirms monitoring; no fill claim',()=>until(()=>{const d=document.getElementById('ft-easy');return d.querySelector('.ft-feedback').dataset.tone==='success'&&d.querySelector('.ft-live-line').textContent.includes('신규 매수 감시 중')&&d.querySelector('.ft-feedback').textContent.includes('아래에서 확인');}));
 await test('Command status updates do not replace the pressed button',()=>js(()=>window.__feedback.startNode===document.querySelector('#ft-easy [data-action=start]')));
 await js(()=>{document.querySelector('#ft-easy [data-action=stopEntries]').click();});await until(()=>!document.getElementById('ft-easy').hasAttribute('aria-busy'));
 await js(()=>{window.__feedback.mode='reject';document.querySelector('#ft-easy [data-action=start]').click();});
 await test('Server rejection is visible in fixed header with actionable reason',()=>until(()=>{const r=document.querySelector('#ft-easy .ft-feedback'),b=r.getBoundingClientRect();return r.dataset.tone==='error'&&r.textContent.includes('증권사 연결')&&b.top>=0&&b.bottom<=innerHeight;}));
 await js(()=>{window.__feedback.mode='normal';const n=document.querySelector('#ft-easy input[aria-label="전체 공유 예산 (원)"]');n.value='60000';n.dispatchEvent(new Event('input',{bubbles:true}));window.__feedback.before=window.__feedback.calls.filter(x=>x==='autotrade.easy_start').length;document.querySelector('#ft-easy [data-action=start]').click();});
 await test('Unsaved edits clearly block start without silently submitting',()=>until(()=>document.querySelector('#ft-easy .ft-feedback').textContent.includes('아직 저장되지')&&window.__feedback.calls.filter(x=>x==='autotrade.easy_start').length===window.__feedback.before));
 await js(()=>document.querySelector('#ft-easy [data-action=save]').click());
 await test('Saving confirms exact applied budget and leaves monitoring stopped',()=>until(()=>document.querySelector('#ft-easy .ft-feedback').textContent.includes('60,000원')&&document.querySelector('#ft-easy .ft-feedback').dataset.tone==='success'&&!window.__feedback.state.entries));
 await js(()=>{window.__feedback.mode='ackStopped';document.querySelector('#ft-easy [data-action=start]').click();});
 await test('Acknowledged request without running state is not shown as successful start',()=>until(()=>document.querySelector('#ft-easy .ft-feedback').dataset.tone==='unknown'&&document.querySelector('#ft-easy .ft-live-line').textContent.includes('신규 매수 중지')));
 await js(()=>{window.__feedback.mode='hang';window.__feedback.before=window.__feedback.calls.filter(x=>x==='autotrade.easy_start').length;document.querySelector('#ft-easy [data-action=start]').click();});
 await test('Timeout reports unconfirmed outcome, never retries and locks duplicate start',()=>until(()=>{const d=document.getElementById('ft-easy'),f=window.__feedback;return !d.hasAttribute('aria-busy')&&d.querySelector('.ft-feedback').dataset.tone==='unknown'&&d.querySelector('.ft-feedback').textContent.includes('다시 보내지')&&d.querySelector('[data-action=start]').disabled&&f.calls.filter(x=>x==='autotrade.easy_start').length===f.before+1;}));
 await js(()=>{window.__feedback.mode='normal';document.querySelector('#ft-easy [data-action=stop]').click();});
 await test('Explicit full stop remains available after an unconfirmed request',()=>until(()=>window.__feedback.state.halted&&document.querySelector('#ft-easy .ft-feedback').dataset.tone==='success'));
 await js(()=>{document.querySelector('#ft-easy [data-action=unlock]').click();});await until(()=>!document.getElementById('ft-easy').hasAttribute('aria-busy'));
 await test('Full stop unlock uses no phrase and never restarts monitoring',()=>js(()=>!window.__feedback.state.halted&&!window.__feedback.state.entries&&!('words' in window.__feedback.params)));
 await js(()=>{window.__feedback.mode='statusAfterAck';document.querySelector('#ft-easy [data-action=start]').click();});
 await test('Accepted command with failed status query shows uncertainty, not green running',()=>until(()=>{const d=document.getElementById('ft-easy');return !d.hasAttribute('aria-busy')&&d.querySelector('.ft-feedback').dataset.tone==='unknown'&&d.querySelector('.ft-live-line').dataset.state==='unknown';}));
 await js(()=>{window.__feedback.mode='normal';window.__feedback.failStatus=false;document.querySelector('#ft-easy [data-action=check]').click();});
 await test('Read-only recheck resolves actual state without another start command',()=>until(()=>document.querySelector('#ft-easy .ft-live-line').dataset.state==='running'&&document.querySelector('#ft-easy .ft-feedback').dataset.tone==='success'));
 await js(()=>{const d=document.getElementById('ft-easy'),a=d.querySelector('.ft-easy-actions>details');a.open=true;const n=d.querySelector('input[aria-label="실제 1회 진입 금액 (원)"]');n.value='9000';n.focus();window.__feedback.state.notes.push({at:Date.now(),text:'검증용 새 상태 도착'});});await wait(6100);
 await test('Polling continues while input is focused and preserves typed text',()=>js(()=>{const d=document.getElementById('ft-easy'),a=d.querySelector('.ft-easy-actions>details');return a.open&&d.querySelector('input[aria-label="실제 1회 진입 금액 (원)"]').value==='9000'&&d.textContent.includes('검증용 새 상태 도착');}));
 await js(()=>{const s=window.__feedback.state;s.ai.busy=true;s.candidates=[{symbol:'NASDAQ:TEST'}];document.querySelector('#ft-easy [data-action=check]').click();});await until(()=>!document.getElementById('ft-easy').hasAttribute('aria-busy'));
 await test('AI reviewing and candidate counts are distinct from held positions',()=>js(()=>{const text=document.querySelector('#ft-easy .ft-easy-info').textContent;return text.includes('AI가 포착 후보 검토 중')&&text.includes('현재 후보 1개')&&text.includes('보유 0종목');}));
 await js(()=>{const s=window.__feedback.state;s.ai.busy=false;s.ai.history=[{at:Date.now(),model:'chatgpt',selected:[{symbol:'NASDAQ:TEST',reason:'검증용 선정 이유'}],sell:[]}];s.positions=[{symbol:'NASDAQ:TEST',qty:1,orders:0,status:'running',reason:'검증용 모의 보유'}];document.querySelector('#ft-easy [data-action=check]').click();});await until(()=>!document.getElementById('ft-easy').hasAttribute('aria-busy'));
 await test('Selection reason and broker-reported holding status are separately visible',()=>js(()=>{const text=document.getElementById('ft-easy').textContent;return text.includes('검증용 선정 이유')&&text.includes('보유 1종목')&&text.includes('NASDAQ:TEST · 1주');}));
 await fs.writeFile(out+'/Feedback-desktop.png',(await win.webContents.capturePage()).toPNG());
 win.setContentSize(390,844);await wait(300);await js(()=>document.getElementById('ft-easy').scrollTop=100000);
 await test('Feedback and close button remain visible on narrow screen at bottom of form',()=>js(()=>{const d=document.getElementById('ft-easy'),a=d.querySelector('.ft-feedback').getBoundingClientRect(),b=d.querySelector('.ft-dialog-head button').getBoundingClientRect();return a.top>=0&&a.bottom<=innerHeight&&b.top>=0&&b.bottom<=innerHeight&&d.scrollWidth<=d.clientWidth+1;}));
 await fs.writeFile(out+'/Feedback-compact.png',(await win.webContents.capturePage()).toPNG());
 return results;
};
let source=fs.readFileSync(resources+'/app/src/main.mjs','utf8').replace("process.env.KR_CHART_DESKTOP_FEED ?? 'auto'","'fake'");
// Only the isolated smoke-test copy receives read-only GUI checks; no trading controls are submitted.
const inject=`const ftLayoutResults=await (${check.toString()})(win,${JSON.stringify(out)});await (await import('node:fs/promises')).writeFile(${JSON.stringify(out+'/Feedback-tests.json')},JSON.stringify({version:'0.4.16',results:ftLayoutResults,realOrdersSent:0},null,2));ok=ok&&ftLayoutResults.every(r=>r.ok);\n`;
source=source.replace('process.stdout.write(`${ok ?',inject+'process.stdout.write(`${ok ?');source=source.replace('fsResult=results;','');fs.writeFileSync(resources+'/app/src/main.mjs',source);
if(mac){const p=spawnSync('/usr/bin/codesign',['--force','--sign','-','--options','runtime','--entitlements',process.env.FT_UI_ENT,target],{encoding:'utf8'});if(p.status!==0)throw Error(p.stderr);}
const profile=base+'/profile',env={SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:process.env.TEMP,USERPROFILE:profile,HOME:profile,APPDATA:profile,LOCALAPPDATA:profile,KR_CHART_NO_GPU:'1'};
const proc=spawn(executable,['--smoke','--enable-logging=stderr'],{env,cwd:target,windowsHide:true,stdio:['ignore','pipe','pipe']});let log='';proc.stdout.on('data',b=>log+=b);proc.stderr.on('data',b=>log+=b);const timeout=setTimeout(()=>proc.kill(),60000);proc.on('exit',code=>{clearTimeout(timeout);fs.writeFileSync(out+'/Feedback-console.txt',log);console.log(log);if(code!==0)process.exitCode=1;});
