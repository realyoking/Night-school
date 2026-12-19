/* 夜校 Night School v7 — v6 script#4「HUD / 訊息」（v6 第 3006–3047 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= HUD / 訊息 ================= */
function bigMsg(text,color,ms){const b=$("bigMsg");b.textContent=text;b.style.color=color||"#fff";b.style.opacity=1;setTimeout(()=>b.style.opacity=0,ms||2400);}
function objectiveText(){
  if(!G.alive)return "觀戰模式：你俾校長捉到喇，飛住睇朋友逃生…";
  if(G.role==="ghost")return "你係長臂校長：近身撳攻擊掣揮爪捉人（掂到唔算），唔好俾佢哋解開逃生門！";
  if(G.hidden)return G.seenHide?"佢見到你匿入櫃喇 — 快啲出嚟跑！":"匿好，唔好出聲…等佢行開先出櫃";
  if(G.crawlT>0)return "爬緊通風管，啲鐵皮聲好大…";
  if(G.quest.final)return "逃生門開咗！衝出東邊逃生門（或者返校門）逃走！";
  if(G.x<-36)return "第 "+G.day+" 日：穿過校門，跟左邊任務清單逐步解鎖逃生門。跑會好嘈，佢聽到㗎";
  if(G.x<-30)return "入學校大門 — 14 間房，彩色匙同工具隨機放，記住唔好踩捕獸夾";
  if(!G.gateOpen&&G.fuseHeld)return "拎住保險絲去東翼閘旁邊嘅電源箱，開閘入新翼";
  const cur=questSteps().find(s=>!s.done);
  return "而家做："+(cur?cur.label:"逃走！")+"（金鎖匙 "+G.keys+"/5）· 聽到笑聲即刻匿櫃";
}
function updateHUD(){
  $("keyCount").textContent=G.keys+"/5";
  Array.prototype.forEach.call($("keySlots").children,(el,i)=>el.classList.toggle("on",i<G.keys));
  const r=$("hudRole");
  if(!G.alive){r.textContent="觀戰中";r.className="hud-box ghost";}
  else if(G.role==="ghost"){r.textContent="長臂校長 · 捉晒佢哋";r.className="hud-box ghost";}
  else{r.textContent=G.mode==="solo"?("學生 · 第 "+G.day+" / "+G.maxDays+" 日"):"學生 · 逃出去";r.className="hud-box student";}
  $("objective").textContent=objectiveText();
  if(gateLightObj)gateLightObj.color.setHex(G.quest.final?0x2eff70:0xffb45e);
  refreshCoins();updateQuestHUD();
}
function updatePlayerList(){
  const el=$("hudPlayers");
  if(G.mode==="solo"){
    if(!bots.length){el.innerHTML="";return;}
    el.innerHTML="<div>🎒 "+escapeHtml(G.name)+"（你）</div>"+bots.map(b=>
      "<div class='"+(b.alive?"":"dead")+"'>🎒 "+escapeHtml(b.name)+(b.alive?"":"（俾捉到）")+"</div>").join("");
    return;
  }
  if(G.mode!=="mp"){el.innerHTML="";return;}
  let html="<div>"+(G.role==="ghost"?"<span class='g'>校長·":"🎒 ")+escapeHtml(G.name)+"（你）</span></div>";
  Object.values(remotes).forEach(p=>{
    html+="<div class='"+(p.alive?"":"dead")+"'>"+(p.role==="ghost"?"<span class='g'>校長·":"🎒 ")+escapeHtml(p.name)+"</span></div>";
  });
  el.innerHTML=html;
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
