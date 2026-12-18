// Explicit rule presets, not an assertion of expected returns. All timestamps are UTC ms.
export const EASY_DEFAULTS=Object.freeze({budget:10000000,maxSymbol:10000000,dailyLoss:1000000,orderValue:1000000,stopPct:2,targetPct:3,trailPct:1,holdMinutes:20,maxSpreadPct:.5,feeBufferPct:1});
export function marketOf(symbol){return /^(KRX:)?\d{6}$/.test(symbol)?'kr':/^(NASDAQ|NYSE|AMEX):[A-Z0-9.-]+$/i.test(symbol)?'us':null;}
export const dayKR=at=>new Date(at+32400000).toISOString().slice(0,10);
export function validateConfig(p){const c={...EASY_DEFAULTS,...p};for(const k of Object.keys(EASY_DEFAULTS))if(!Number.isFinite(c[k])||c[k]<=0)throw Error(`${k}: 0보다 큰 숫자를 입력하세요.`);if(c.orderValue>c.maxSymbol||c.maxSymbol>c.budget)throw Error('1회 금액 ≤ 종목당 한도 ≤ 전체 예산이어야 합니다.');if(c.stopPct>30||c.targetPct>50||c.trailPct>20||c.holdMinutes>120||c.maxSpreadPct>2||c.feeBufferPct<1)throw Error('손절·익절·보유 시간·호가 범위 설정을 확인하세요.');return c;}
export function session(symbol,now,marketClock){const m=marketOf(symbol);if(!m)return {entry:false,exit:false,flatten:false};const t=marketClock(now,symbol),start=m==='us'?570:540,end=m==='us'?960:930;const weekday=t.weekday>0&&t.weekday<6;return {entry:weekday&&t.minutes>=start+5&&t.minutes<end-20,exit:weekday&&t.minutes>=start&&t.minutes<end,flatten:weekday&&t.minutes>=end-10,date:t.date};}
export function catchEligible(e,now){return !!(e&&marketOf(e.symbol)&&Number.isFinite(e.time)&&now-e.time>=0&&now-e.time<=30000&&e.price>0&&!['halt','vi','limit','theme','gap'].includes(e.kind)&&e.market!=='futures');}
export function closedBars(bars,now){const a=bars.filter(b=>Number.isFinite(b.time)&&b.time+60000<=now&&['open','high','low','close','volume'].every(k=>Number.isFinite(b[k]))&&b.low>0&&b.high>=Math.max(b.open,b.close)&&b.low<=Math.min(b.open,b.close)&&b.volume>=0).sort((a,b)=>a.time-b.time);return a.filter((b,i)=>!i||b.time!==a[i-1].time);}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function detectSignal(mode,bars,event,now){
 const b=closedBars(bars,now);if(b.length<12)return null;const last=b.at(-1),prev=b.at(-2);
 if(b.slice(-12).some((v,i,a)=>i&&v.time-a[i-1].time!==60000))return null;
 if(now-last.time>120000||last.time-prev.time!==60000||last.close<=last.open)return null;
 const base=mean(b.slice(-12,-2).map(v=>v.volume));if(!(base>0))return null;
 if(mode==='catch'){
  if(!event||last.time<event.time||now-event.time>5*60000)return null;
  if(last.close<=prev.high||last.volume<base*1.2||last.close>event.price*1.02||last.close<event.price*.99)return null;
  return {at:last.time,price:last.close,reason:'포착 후 완성된 1분봉의 직전 고가 돌파·거래량 확인'};
 }
 if(mode!=='pullback'||last.time<event.time)return null;
 // Search an impulse 4–9 minutes ago; a 1–3 minute pullback then >=3 tight bars.
 for(let j=b.length-5;j>=Math.max(10,b.length-10);j--){
  const impulse=b[j],prior=b.slice(j-10,j);if(impulse.close/impulse.open<1.015||impulse.volume<mean(prior.map(v=>v.volume))*2)continue;
  const mid=b.slice(j+1,-1);if(mid.some((v,i)=>v.time!==(i?mid[i-1].time:impulse.time)+60000))continue;
  const lo=Math.min(...mid.map(v=>v.low)),hi=Math.max(...mid.map(v=>v.high)),retracement=(impulse.high-lo)/(impulse.high-impulse.open);
  const flat=mid.slice(-3),fhi=Math.max(...flat.map(v=>v.high)),flo=Math.min(...flat.map(v=>v.low));
  if(retracement<.2||retracement>.65||lo<=impulse.open||fhi/flo>1.008||mean(flat.map(v=>v.volume))>=impulse.volume*.75)continue;
  if(last.close<=fhi||last.volume<mean(flat.map(v=>v.volume))*1.3||last.close>hi*1.015||last.close>impulse.high*1.02)continue;
  return {at:last.time,price:last.close,reason:'큰 양봉 후 20–65% 눌림·3분 좁은 횡보·거래량 재상승 돌파'};
 }
 return null;
}
export function quoteCheck(book,now,maxSpreadPct){const ask=book?.asks?.[0]?.price,bid=book?.bids?.[0]?.price;let at=book?.at??book?.time??book?.timestamp;if(typeof at==='string')at=Date.parse(at);if(at<1e12)at*=1000;if(!(ask>=bid&&bid>0&&Number.isFinite(at)&&now-at>=-2000&&now-at<=15000))throw Error('현재 시각의 실시간 호가를 확인하지 못해 신규 주문을 보류합니다.');if((ask/bid-1)*100>maxSpreadPct)throw Error('호가 간격이 넓어 신규 주문을 보류합니다.');return {ask,bid,at};}
export function allocation(c,rows,symbol,ask,fx){if(!(Number.isFinite(fx)&&fx>0)||marketOf(symbol)==='us'&&fx<=100)throw Error('원화 환율을 확인하지 못했습니다.');const used=rows.reduce((s,r)=>s+r.reserved,0),symbolUsed=rows.filter(r=>r.symbol===symbol).reduce((s,r)=>s+r.reserved,0);const money=Math.max(0,Math.min(c.orderValue,c.budget-used,c.maxSymbol-symbolUsed));const qty=Math.floor(money/(ask*fx*(1+c.feeBufferPct/100)));return {qty,reserved:qty*ask*fx*(1+c.feeBufferPct/100),fx};}
export function exitTarget(s,bid,now,flatten,c){const f={...s.ftEasy},held=s.held;let target=f.qty;f.high=Math.max(f.high??0,bid,held.avgPrice);if(held.qty>0){f.entered=true;f.filledAt??=now;const stop=Math.max(held.avgPrice*(1-c.stopPct/100),f.high>=held.avgPrice*(1+c.trailPct/100)?f.high*(1-c.trailPct/100):0);if(bid<=stop||bid>=held.avgPrice*(1+c.targetPct/100)||now-f.filledAt>=c.holdMinutes*60000||flatten){target=0;f.exit=true;f.reason=bid<=stop?'손절·추적 손절':flatten?'장 마감 전 청산':bid>=held.avgPrice*(1+c.targetPct/100)?'익절':'최대 보유 시간 종료';}}
 if(f.exit)target=0;if(!f.entered&&now-f.at>60000){target=0;f.exit=true;f.reason='진입 대기 만료';}return {f,target};}
// An entry circuit breaker must never prevent reducing an existing long position.
export function easySize(s,delta,price,now,fx,marketClock){if(!s.ftEasy)return null;if(!(price>0&&Number.isFinite(price)))return {ok:false,reason:'가격 확인 필요'};if(delta<0){const pending=s.orders.reduce((v,o)=>v+(o.side==='sell'?Math.max(0,o.qty-o.filled):0),0),qty=Math.min(Math.trunc(-delta),Math.max(0,Math.trunc(s.held.qty-pending)));return qty>0?{ok:true,side:'sell',qty}:{ok:false,reason:'매도 가능 수량 없음'};}if(!session(s.symbol,now,marketClock).entry)return {ok:false,reason:'신규 진입 시간 밖'};const pending=s.orders.reduce((v,o)=>v+(o.side==='buy'?Math.max(0,o.qty-o.filled):0),0);const qty=Math.min(Math.trunc(delta),Math.floor(s.limits.maxOrderValue/(price*fx)),Math.floor(s.limits.maxPositionValue/(price*fx))-s.held.qty-pending);return qty>0?{ok:true,side:'buy',qty}:{ok:false,reason:'원화 한도 초과'};}
