"use strict";
// duel-engine.js — deterministic sealed-bid engine: orders, validity, legs, log hash.
function hashStr(s){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);
  h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16).padStart(8,"0")+(h1>>>0).toString(16).padStart(8,"0");}
function rng(seedStr){let a=parseInt(hashStr(seedStr).slice(0,8),16)>>>0;
  return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const ORDERS=30, START_CAP=24, COST_PER=3;
function makeOrders(seed){const r=rng("orders:"+seed),out=[];
  for(let i=0;i<ORDERS;i++)out.push({size:1+Math.floor(r()*5),ceiling:8+Math.floor(r()*21)});
  return out;}


/* ---------- engine ---------- */
function validBid(bid,order,cap){return Number.isInteger(bid)&&bid>order.size*COST_PER
  &&bid<=order.ceiling&&cap>=order.size;}
function runLeg(orders,seed,leg,nameA,nameB){
  // leg 0: A in seat 0 (tie priority). leg 1: seats swapped, B has priority.
  const seatOf={A:leg===0?0:1,B:leg===0?1:0};
  const cap={A:START_CAP,B:START_CAP},score={A:0,B:0},events=[];
  orders.forEach((o,i)=>{
    const st=side=>({seed,leg,orderIndex:i,ordersLeft:ORDERS-i,size:o.size,ceiling:o.ceiling,
      cost:o.size*COST_PER,capacity:cap[side],score:score[side],seat:seatOf[side]});
    const bidA=BOTS[nameA].bid(st("A")),bidB=BOTS[nameB].bid(st("B"));
    const okA=validBid(bidA,o,cap.A),okB=validBid(bidB,o,cap.B);
    let winner=null,why;
    if(okA&&okB){ if(bidA<bidB){winner="A";why="lower valid bid";}
      else if(bidB<bidA){winner="B";why="lower valid bid";}
      else{winner=seatOf.A===0?"A":"B";why="equal bids — fixed seat priority (seat 0)";} }
    else if(okA){winner="A";why=bidB===null?"opponent passed":"opponent bid invalid";}
    else if(okB){winner="B";why=bidA===null?"opponent passed":"opponent bid invalid";}
    else why=(bidA===null&&bidB===null)?"both passed":"no valid bid";
    let profit=0;
    if(winner){const bid=winner==="A"?bidA:bidB;profit=bid-o.size*COST_PER;
      cap[winner]-=o.size;score[winner]+=profit;}
    events.push({leg,order:i+1,size:o.size,ceiling:o.ceiling,cost:o.size*COST_PER,
      bidA,bidB,validA:okA,validB:okB,winner,why,profit,
      capA:cap.A,capB:cap.B,scoreA:score.A,scoreB:score.B});
  });
  return{leg,seatPriority:leg===0?nameA:nameB,events,scoreA:score.A,scoreB:score.B};
}
function runDuel(nameA,nameB,seed){
  const orders=makeOrders(seed);
  const legs=[runLeg(orders,seed,0,nameA,nameB),runLeg(orders,seed,1,nameA,nameB)];
  const totalA=legs[0].scoreA+legs[1].scoreA,totalB=legs[0].scoreB+legs[1].scoreB;
  const log={app:"BotArena",version:1,seed:String(seed),botA:nameA,botB:nameB,orders,legs,
    totalA,totalB,winner:totalA>totalB?nameA:totalB>totalA?nameB:"draw"};
  log.hash=hashStr(JSON.stringify({...log,hash:undefined})).slice(0,12);
  return log;
}
const flat=log=>log.legs.flatMap(l=>l.events);
function explain(log,e){
  const nA=log.botA,nB=log.botB;
  const fmt=(b,ok)=>b===null?"passed":("bid "+b+(ok?"":" (invalid)"));
  let s=`Order ${e.order} (leg ${e.leg+1}): size ${e.size}, ceiling ${e.ceiling}, cost ${e.cost}. `+
        `${nA} ${fmt(e.bidA,e.validA)}, ${nB} ${fmt(e.bidB,e.validB)}. `;
  s+=e.winner?`${e.winner==="A"?nA:nB} wins — ${e.why} — profit ${e.profit}, capacity left ${e.winner==="A"?e.capA:e.capB}.`
             :`Nobody takes it — ${e.why}.`;
  return s;
}

