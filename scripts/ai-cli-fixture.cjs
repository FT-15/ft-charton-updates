// Isolated test double. Never reads a real login or contacts a provider.
const fs=require('node:fs');let input='';process.stdin.on('data',b=>input+=b);process.stdin.on('end',()=>{
 const control=JSON.parse(fs.readFileSync(process.env.FT_AI_FIXTURE_CONTROL,'utf8'));
 const line=input.split('\n').find(l=>l.startsWith('{"asOf":'));if(!line)process.exit(4);const p=JSON.parse(line);
 const args=process.argv.slice(2),claude=args.includes('--mcp-config');
 if(claude){const mcp=JSON.parse(fs.readFileSync(args[args.indexOf('--mcp-config')+1],'utf8'));if(Object.keys(mcp.mcpServers).length||!args.includes('--tools')||args[args.indexOf('--tools')+1]!=='')process.exit(5);}
 else if(!args.includes('mcp_servers={}')||!args.includes('features.shell_tool=false')||!args.includes('read-only'))process.exit(6);
 fs.appendFileSync(process.env.FT_AI_FIXTURE_CONTROL+'.requests',JSON.stringify({provider:claude?'claude':'codex',asOf:p.asOf,candidates:p.candidates.map(c=>c.symbol),toolAccess:false})+'\n');
 const r={version:1,asOf:p.asOf,selected:[],sell:[]};if(control.mode==='buy')r.selected=p.candidates.slice(0,4).map(v=>({symbol:v.symbol,reason:'모의 AI의 가격·거래량 확인'}));if(control.mode==='sell')r.sell=p.held.map(v=>({symbol:v.symbol,reason:'모의 AI 청산 판단'}));if(control.mode==='unknown')r.selected=[{symbol:'NYSE:NOT_SUPPLIED',reason:'invalid'}];if(control.mode==='stale')r.asOf--;
 const text=control.mode==='invalid'?'not JSON':JSON.stringify(r);const out=v=>console.log(JSON.stringify(v));
 setTimeout(()=>{if(claude){out({type:'assistant',message:{content:[{type:'text',text}]}});out({type:'result',result:text,is_error:false,total_cost_usd:0});}
 else{out({type:'item.completed',item:{id:'mock',type:'agent_message',text}});out({type:'turn.completed'});}},control.delayMs??0);
});
