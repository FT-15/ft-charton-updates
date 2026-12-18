module.exports=String.raw`
if(I.broker?.kept){

 const easy=I.ftEasyTest;
 I.fxOf=async symbol=>symbol.includes(':')?1400:1;

 l.register({type:'test.ai_batch',description:'Isolated multiple AI catches fixture',internal:true,readOnly:true,schema:{type:'object',properties:{},additionalProperties:false},async execute(){
  const now=e()+120000,original=s.series.bind(s),symbols=['005380','068270','000270','035720','051910','006400'];const bars=Array.from({length:14},(_,i)=>({time:now-(14-i)*60000,open:10000,high:10020,low:9980,close:10000,volume:100}));bars[13].volume=300;bars[13].close=10010;
  s.series=async(symbol,res)=>symbols.includes(symbol)?{count:bars.length,noMoreData:true,ensureCount:async()=>{},onBar:()=>()=>{},columns:(from,to)=>Object.fromEntries(['time','open','high','low','close','volume'].map(k=>[k,bars.slice(from,to).map(b=>b[k])]))}:original(symbol,res);
  for(const symbol of symbols){prices.set(symbol,10000);await I.ftEasyTest.candidate({symbol,name:symbol,time:e(),price:10000,kind:'surge'});}ftFixtureNow=now;await I.ftEasyTest.tick();await I.ftEasyTest.idle();await I.poll();s.series=original;return {ok:true};
 }});
 l.register({type:'test.easy_tick',description:'Isolated easy trading fixture only',readOnly:true,internal:true,schema:{type:'object',properties:{symbol:{type:'string'},price:{type:'number'},at:{type:'string'},enter:{type:'boolean'},loss:{type:'number'},signal:{type:'boolean'},stale:{type:'boolean'},mode:{type:'string'}},additionalProperties:false},async execute(ctx,p){
  if(p.at)ftFixtureNow=Date.parse(p.at);if(p.symbol&&p.price)prices.set(p.symbol,p.price);
  if(p.loss!==undefined){const st=Object.values(n.state.autotrade.strategies).find(st=>st.ftEasy);await I.record({id:st.id,set:{ftEasy:{...st.ftEasy,pnlDay:new Date(e()+32400000).toISOString().slice(0,10),realizedKrw:-p.loss}}});}
  if(p.signal){const originalSeries=s.series.bind(s),now=e();const bars=Array.from({length:14},(_,i)=>({time:now-(14-i)*60000,open:p.price,high:p.price*1.002,low:p.price*.998,close:p.price,volume:100}));Object.assign(bars[13],{close:p.price*1.005,high:p.price*1.006,volume:300});s.series=async(symbol,res)=>symbol===p.symbol?{count:bars.length,noMoreData:true,ensureCount:async()=>{},onBar:()=>()=>{},columns:(from,to)=>Object.fromEntries(['time','open','high','low','close','volume'].map(k=>[k,bars.slice(from,to).map(b=>b[k])]))}:originalSeries(symbol,res);ftFixtureNow=now-120000;await I.ftEasyTest.candidate({symbol:p.symbol,name:p.symbol,time:now-(p.stale?400000:120000),price:p.price,kind:'surge'});ftFixtureNow=now;await I.ftEasyTest.tick();s.series=originalSeries;}
  if(p.enter)await I.ftEasyTest.enter('catch',{symbol:p.symbol,name:p.symbol,time:e(),price:p.price},{price:p.price,at:e(),reason:'isolated mock signal'});
  await I.poll();await I.ftEasyTest.tick();await I.ftEasyTest.idle();await I.poll();return {ok:true};
 }});
 const prices=new Map(),originalBook=s.depth.orderBook.bind(s.depth),originalPrice=I.broker.price,originalPlace=I.broker.place.bind(I.broker);let partialQty=null;
 s.depth.orderBook=async symbol=>prices.has(symbol)?{asks:[{price:prices.get(symbol)}],bids:[{price:prices.get(symbol)}],at:e()}:originalBook(symbol);
 I.broker.price=async symbol=>prices.get(symbol)??originalPrice(symbol);
 I.broker.place=async order=>{let result;try{result=await originalPlace(order);}finally{for(const o of I.broker.kept)if(o.symbol===order.symbol)o.time=e();}if(order.side==='buy'&&partialQty!==null){const placed=I.broker.kept.find(o=>o.id===result.id);placed.filledQty=partialQty;placed.status='working';partialQty=null;}return result;};
 l.register({type:'test.scan_tick',description:'Isolated mock gateway control',readOnly:true,internal:true,schema:{type:'object',properties:{symbol:{type:'string'},price:{type:'number'},partial:{type:'number'},nextPartial:{type:'number'},complete:{type:'boolean'},at:{type:'string'}},additionalProperties:false},async execute(ctx,p){
  if(p.at)ftFixtureNow=Date.parse(p.at);
  if(p.symbol&&p.price)prices.set(p.symbol,p.price);
  if(p.partial!==undefined){for(const order of I.broker.kept.filter(o=>o.side==='buy'&&o.symbol===p.symbol)){order.filledQty=p.partial;order.status='working';}}
  if(p.nextPartial!==undefined)partialQty=p.nextPartial;
  if(p.complete)for(const order of I.broker.kept.filter(o=>o.side==='buy'&&o.symbol===p.symbol)){order.filledQty=order.qty;order.status='filled';}
  await I.poll();for(const st of Object.values(n.state.autotrade?.strategies??{}))if(st.ftScan)await I.evaluate(st.id);await I.poll();return {ok:true};
 }});
}
`;
