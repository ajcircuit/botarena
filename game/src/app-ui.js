"use strict";
// app-ui.js — Arena, Replay, Leaderboard, Version comparison, Developer screens.
/* ---------- UI ---------- */
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
function fillSel(id,val){const el=$(id);el.innerHTML=BOT_NAMES.map(n=>`<option>${n}</option>`).join("");
  if(val&&BOT_NAMES.includes(val))el.value=val;}
fillSel("aSel",q.get("a")||"Marge");fillSel("bSel",q.get("b")||"Taktik v2");
fillSel("raSel",q.get("a")||"Marge");fillSel("rbSel",q.get("b")||"Taktik v2");
fillSel("xSel","Taktik v1");fillSel("ySel","Taktik v2");
if(q.get("seed")){$("seedIn").value=q.get("seed");$("rSeedIn").value=q.get("seed");}

let duel=null,step=0,timer=null;
function botCard(el,name,tag,bid,cap,score,isWin,side){
  el.className="bot"+(side==="B"?" b":"")+(isWin?" win":"");
  el.innerHTML=`<div class="avatar">${name.slice(0,1)}</div><h2>${name}${isWin?'<span class="winbadge">WON ORDER</span>':""}</h2><div class="tag">${tag}</div>
    <div class="lbl">Bid</div><div class="big">${bid===null||bid===undefined?"pass":bid}</div>
    <div class="lbl">Capacity left ${cap} / ${START_CAP}</div>
    <div class="bar"><i style="width:${cap/START_CAP*100}%"></i></div>
    <div class="lbl">Score</div><div class="score">${score}</div>`;
}
function tableHTML(log,upto,curIdx){
  let h=`<tr><th>Leg·#</th><th>Size</th><th>Ceiling</th><th>${log.botA} bid</th><th>${log.botB} bid</th>
         <th>Winner</th><th>Profit</th><th>Cap A/B</th><th>Score A/B</th></tr>`;
  flat(log).slice(0,upto).forEach((e,i)=>{
    h+=`<tr class="${i===curIdx?"cur":""}"><td>${e.leg+1}·${e.order}</td><td>${e.size}</td><td>${e.ceiling}</td>
      <td>${e.bidA??"pass"}${e.validA?"":" ✗"}</td><td>${e.bidB??"pass"}${e.validB?"":" ✗"}</td>
      <td>${e.winner?(e.winner==="A"?log.botA:log.botB):"—"}</td><td>${e.profit||""}</td>
      <td>${e.capA}/${e.capB}</td><td>${e.scoreA}/${e.scoreB}</td></tr>`;});
  return h;
}
function whyFormula(log,e){
  const w=e.winner==="A"?log.botA:e.winner==="B"?log.botB:null;
  const wb=e.winner==="A"?e.bidA:e.bidB, lb=e.winner==="A"?e.bidB:e.bidA;
  if(!w)return `Lot ${e.order}: nobody takes it — ${e.why}. <span class="f">ceiling ${e.ceiling} · cost ${e.cost}</span>`;
  return `${w} takes lot ${e.order} — ${e.why}: <span class="f">bid ${wb}${lb!==null&&lb!==undefined?" vs "+lb:""} · profit ${wb} − cost ${e.cost} = +${e.profit} · capacity −${e.size}</span>`;
}
function renderArena(){
  const ev=flat(duel),e=step>0?ev[step-1]:null;
  $("headSeed").textContent=duel.seed;$("headHash").textContent=duel.hash;
  $("legPill").textContent=step===0?"Ready":(e.leg===0?"Leg 1 — seats as drawn":"Leg 2 — seats swapped");
  $("stepPill").textContent=`Order ${step} / 60`;
  $("ruleLine").textContent="Lowest valid bid wins · bid > cost (3/unit) · ties to seat 0 · profit = bid − cost";
  $("stepRange").value=step;
  botCard($("botA"),duel.botA,BOTS[duel.botA].tag,e?e.bidA:undefined,e?e.capA:START_CAP,
          e?e.scoreA+ (e.leg===1?duel.legs[0].scoreA:0):0,!!e&&e.winner==="A","A");
  botCard($("botB"),duel.botB,BOTS[duel.botB].tag,e?e.bidB:undefined,e?e.capB:START_CAP,
          e?e.scoreB+(e.leg===1?duel.legs[0].scoreB:0):0,!!e&&e.winner==="B","B");
  $("curOrder").textContent=e?`size ${e.size} · ceiling ${e.ceiling}`:"Press play";
  $("curWhy").textContent=e?explain(duel,e):
    `${duel.botA} vs ${duel.botB}, seed ${duel.seed}. Final: ${duel.totalA}–${duel.totalB} (${duel.winner}).`;
  $("whyStrip").innerHTML=e?whyFormula(duel,e):
    `Final ticket: <span class="f">${duel.totalA} – ${duel.totalB}</span> · winner ${duel.winner} · seed ${duel.seed} replays it exactly.`;
  const legIdx=e?e.leg:0, legEv=duel.legs[legIdx].events;
  $("heat").innerHTML=legEv.map((x,i)=>{
    const played=step>legIdx*30+i, cur=step===legIdx*30+i+1;
    const cls=!played?"todo":x.winner==="A"?"a":x.winner==="B"?"b":"none";
    const heat=Math.round((x.ceiling-8)/20*38);
    return `<i class="${cls}${cur?" cur":""}" style="box-shadow:inset 0 -${heat}px 0 rgba(180,83,9,.20)" title="Lot ${x.order}: size ${x.size}, ceiling ${x.ceiling}${played?", "+(x.winner?(x.winner==="A"?duel.botA:duel.botB)+" +"+x.profit:"nobody"):""}">${x.ceiling}</i>`;}).join("");
  $("arenaTable").innerHTML=tableHTML(duel,step,step-1);
  const pts=ev.slice(0,step).map((x,i)=>`${(i/Math.max(1,step-1)*560).toFixed(1)},${(45-Math.max(-40,Math.min(40,(x.scoreA+(x.leg===1?duel.legs[0].scoreA:0))-(x.scoreB+(x.leg===1?duel.legs[0].scoreB:0))))).toFixed(1)}`).join(" ");
  $("momentum").innerHTML=step>1?`<svg viewBox="0 0 560 90" style="width:100%;height:90px;background:#fffdf6;border:1.5px dashed var(--line);border-radius:12px"><line x1="0" y1="45" x2="560" y2="45" stroke="#d8c9a3"/><polyline fill="none" stroke="#0f766e" stroke-width="3" points="${pts}"/></svg>`:"";
}
function newDuel(){stopPlay();duel=runDuel($("aSel").value,$("bSel").value,$("seedIn").value||"42");
  step=Math.min(60,Math.max(0,parseInt(q.get("step")||"0",10)||0));renderArena();}
function stopPlay(){if(timer){clearInterval(timer);timer=null;$("playBtn").textContent="▶ Play";}}
$("newDuel").onclick=()=>{q.delete("step");newDuel();};
$("fwdBtn").onclick=()=>{step=Math.min(60,step+1);renderArena();};
$("backBtn").onclick=()=>{step=Math.max(0,step-1);renderArena();};
$("stepRange").oninput=e=>{step=+e.target.value;renderArena();};
$("playBtn").onclick=()=>{ if(timer)return stopPlay();
  if(step>=60)step=0; $("playBtn").textContent="⏸ Pause";
  timer=setInterval(()=>{step++;renderArena();if(step>=60)stopPlay();},650);};

/* replay */
let rep=null,repStep=0;
function renderReplay(){
  const ev=flat(rep),e=repStep>0?ev[repStep-1]:null;
  $("repSeed").textContent=rep.seed;$("repHash").textContent=rep.hash;
  $("headSeed").textContent=rep.seed;$("headHash").textContent=rep.hash;
  $("repRange").value=repStep;
  $("repWhy").innerHTML=e?whyFormula(rep,e)+" "+explain(rep,e):
    `${rep.botA} vs ${rep.botB} — final ${rep.totalA}–${rep.totalB}, winner: ${rep.winner}. Step through all 60 orders.`;
  $("repTable").innerHTML=tableHTML(rep,repStep,repStep-1);
}
function loadReplay(log){rep=log;repStep=Math.min(60,parseInt(q.get("rstep")||"0",10)||0);renderReplay();}
$("repLoad").onclick=()=>loadReplay(runDuel($("raSel").value,$("rbSel").value,$("rSeedIn").value||"42"));
$("repFwd").onclick=()=>{repStep=Math.min(60,repStep+1);renderReplay();};
$("repBack").onclick=()=>{repStep=Math.max(0,repStep-1);renderReplay();};
$("repRange").oninput=e=>{repStep=+e.target.value;renderReplay();};

/* leaderboard */
function renderBoard(){
  const seeds=["11","42","137"],st={};
  BOT_NAMES.forEach(n=>st[n]={w:0,d:0,l:0,pts:0,score:0,games:0});
  for(let i=0;i<BOT_NAMES.length;i++)for(let j=i+1;j<BOT_NAMES.length;j++)
    for(const s of seeds){const d=runDuel(BOT_NAMES[i],BOT_NAMES[j],s);
      const A=st[d.botA],B=st[d.botB];A.games++;B.games++;A.score+=d.totalA;B.score+=d.totalB;
      if(d.totalA>d.totalB){A.w++;B.l++;A.pts+=3;}else if(d.totalB>d.totalA){B.w++;A.l++;B.pts+=3;}
      else{A.d++;B.d++;A.pts++;B.pts++;}}
  const rows=Object.entries(st).sort((x,y)=>y[1].pts-x[1].pts||y[1].score-x[1].score);
  $("boardTable").innerHTML=`<tr><th>#</th><th>Bot</th><th>W</th><th>D</th><th>L</th>
    <th>League pts</th><th>Avg score</th></tr>`+rows.map(([n,s],i)=>
    `<tr><td>${i+1}</td><td><b>${n}</b> <span class="mut">${BOTS[n].tag}</span></td>
     <td>${s.w}</td><td>${s.d}</td><td>${s.l}</td><td><b>${s.pts}</b></td>
     <td>${(s.score/s.games).toFixed(1)}</td></tr>`).join("");
}

/* version comparison */
function renderCompare(){
  const X=$("xSel").value,Y=$("ySel").value;
  const seeds=$("cmpSeeds").value.split(",").map(s=>s.trim()).filter(Boolean);
  const opps=["Sprint","Marge","Zufall-fix"];
  let sum={X:{w:0,d:0,l:0,score:0},Y:{w:0,d:0,l:0,score:0}},changed=[];
  for(const opp of opps)for(const s of seeds){
    const dx=runDuel(X,opp,s),dy=runDuel(Y,opp,s);
    for(const [k,d] of [["X",dx],["Y",dy]]){sum[k].score+=d.totalA;
      if(d.totalA>d.totalB)sum[k].w++;else if(d.totalA<d.totalB)sum[k].l++;else sum[k].d++;}
    const ex=flat(dx),ey=flat(dy);
    ex.forEach((e,i)=>{const f=ey[i];
      const cat=(ev)=>ev.winner==="A"?"self":ev.winner==="B"?"opp":"none";
      if(cat(e)!==cat(f)||(e.winner==="A"&&f.winner==="A"&&e.profit!==f.profit))
        changed.push({opp,s,e,f});});
  }
  const diff=sum.Y.score-sum.X.score;
  $("cmpSummary").innerHTML=`<table><tr><th>Version</th><th>W</th><th>D</th><th>L</th><th>Total score</th></tr>
    <tr><td><b>X · ${X}</b></td><td>${sum.X.w}</td><td>${sum.X.d}</td><td>${sum.X.l}</td><td>${sum.X.score}</td></tr>
    <tr><td><b>Y · ${Y}</b></td><td>${sum.Y.w}</td><td>${sum.Y.d}</td><td>${sum.Y.l}</td><td>${sum.Y.score}</td></tr></table>
    <p style="font-size:19px">Y − X score difference: <b class="${diff>=0?"good":"bad"}">${diff>=0?"+":""}${diff}</b>
    over ${opps.length*seeds.length} duels · ${changed.length} orders changed result.</p>`;
  $("cmpTable").innerHTML=`<tr><th>Opponent</th><th>Seed</th><th>Leg·#</th><th>Size/Ceil</th>
    <th>X bid → result</th><th>Y bid → result</th></tr>`+changed.map(({opp,s,e,f})=>
    `<tr><td>${opp}</td><td>${s}</td><td>${e.leg+1}·${e.order}</td><td>${e.size}/${e.ceiling}</td>
     <td>${e.bidA??"pass"} → ${e.winner==="A"?"won +"+e.profit:e.winner==="B"?"lost":"none"}</td>
     <td>${f.bidA??"pass"} → ${f.winner==="A"?"won +"+f.profit:f.winner==="B"?"lost":"none"}</td></tr>`).join("");
}
$("cmpRun").onclick=renderCompare;

/* developer export/import */
$("expBtn").onclick=()=>{$("logText").value=JSON.stringify(duel,null,2);};
$("dlBtn").onclick=()=>{const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(duel,null,2)],{type:"application/json"}));
  a.download=`botarena-seed-${duel.seed}.json`;a.click();URL.revokeObjectURL(a.href);};
$("impBtn").onclick=()=>{try{const log=JSON.parse($("logText").value);
    if(!log.legs||!log.botA||!log.botB)throw new Error("not a duel log");
    log.hash=log.hash||hashStr(JSON.stringify(log)).slice(0,12);
    q.delete("rstep");loadReplay(log);showTab("replay");
    $("impMsg").textContent="Imported ✓";
  }catch(err){$("impMsg").textContent="Import failed: "+err.message;}};

/* tabs */
function showTab(t){document.querySelectorAll("#tabs button").forEach(b=>
    b.classList.toggle("on",b.dataset.tab===t));
  ["arena","replay","board","compare","dev"].forEach(x=>
    $("tab-"+x).classList.toggle("hidden",x!==t));}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));

newDuel();loadReplay(duel);renderBoard();renderCompare();
showTab(q.get("tab")||"arena");