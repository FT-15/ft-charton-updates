module.exports=String.raw`
if(I.broker?.kept){
 const prices=new Map(),originalBook=s.depth.orderBook.bind(s.depth),originalPrice=I.broker.price,originalPlace=I.broker.place.bind(I.broker);let partialQty=null;
 s.depth.orderBook=async symbol=>prices.has(symbol)?{asks:[{price:prices.get(symbol)}],bids:[{price:prices.get(symbol)}],at:e()}:originalBook(symbol);
 I.broker.price=async symbol=>prices.get(symbol)??originalPrice(symbol);
 I.broker.place=async order=>{const result=await originalPlace(order);if(order.side==='buy'&&partialQty!==null){const placed=I.broker.kept.find(o=>o.id===result.id);placed.filledQty=partialQty;placed.status='working';partialQty=null;}return result;};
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
