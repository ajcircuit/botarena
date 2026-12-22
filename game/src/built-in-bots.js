"use strict";
// built-in-bots.js — bot interface: bid(visibleState) -> integer bid | null (pass).
/* ---------- bots: (visible state) -> integer bid | null ---------- */
function clampBid(state,want){const lo=state.cost+1;
  if(state.capacity<state.size||lo>state.ceiling)return null;
  return Math.max(lo,Math.min(state.ceiling,Math.round(want)));}
const BOTS={
 "Sprint":{tag:"Bids low to win volume, accepts thin margins.",bid:s=>clampBid(s,s.cost+s.size+(s.size===1?1:0))},
 "Marge":{tag:"Bids for margin, happy to lose cheap orders.",bid:s=>clampBid(s,Math.max(s.cost+s.size*2,s.ceiling*0.85))},
 "Taktik v1":{tag:"Adapts margin to remaining capacity and orders left.",bid:s=>{
    const scarce=s.capacity/Math.max(1,s.ordersLeft);           // capacity per order left
    const f=scarce<0.6?0.75:scarce<1.1?0.5:0.25;
    return clampBid(s,s.cost+Math.max(1,(s.ceiling-s.cost)*f));}},
 "Taktik v2":{tag:"Taktik + profit-per-capacity gate: passes thin orders while capacity is scarce.",bid:s=>{
    const scarce=s.capacity/Math.max(1,s.ordersLeft);
    const f=scarce<0.6?0.65:scarce<1.1?0.42:0.18;
    const bid=clampBid(s,s.cost+Math.max(1,(s.ceiling-s.cost)*f));
    if(bid===null)return null;
    const perCap=(bid-s.cost)/s.size;
    if(s.ordersLeft>6&&scarce<0.9&&perCap<1.2)return null;     // save capacity for better orders
    return bid;}},
 "Zufall-fix":{tag:"Seeded pseudo-random bids — same seed, same bids.",bid:s=>{
    const r=rng(["zufall",s.seed,s.leg,s.orderIndex,s.seat].join(":"));
    if(r()<0.15)return null;
    const lo=s.cost+1;if(s.capacity<s.size||lo>s.ceiling)return null;
    return lo+Math.floor(r()*(s.ceiling-lo+1));}},
 "Sparfuchs":{tag:"Only takes orders with at least 2 profit per capacity unit.",bid:s=>{
    const want=s.cost+s.size*2; if(want>s.ceiling)return null; return clampBid(s,want);}},
};
const BOT_NAMES=Object.keys(BOTS);

