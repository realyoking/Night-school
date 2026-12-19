/* 夜校 Night School v7 — v6 script#4「Piggy 任務鏈」（v6 第 2694–2798 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= Piggy 任務鏈 ================= */
function questSteps(){
  return [
    {label:"搵齊金鎖匙 "+G.keys+"/5",done:G.keys>=5},
    {label:"保險絲開東翼閘",done:G.gateOpen},
    {label:"彩色匙開鎖門（紅校長室/藍電腦室/綠醫務室/黃飯堂）",
     done:doors.filter(d=>d.lock).every(d=>!d.locked)},
    {label:"木板鋪過禮堂缺口",done:G.quest.plank},
    {label:"士巴拿修逃生門電源",done:G.quest.power},
    {label:"鎚仔打爛逃生門封板",done:G.quest.boards},
    {label:"密碼紙開校長室保險箱拎逃生匙",done:G.quest.safe},
    {label:"用逃生匙開最終逃生門",done:G.quest.final}
  ];
}
function updateQuestHUD(){
  const el=$("questList");
  if(!G.playing||G.role==="ghost"){el.style.display="none";}
  else{
    el.style.display="block";
    const steps=questSteps();let curFound=false;
    el.innerHTML="<b>逃 生 任 務</b>"+steps.map(s=>{
      const cur=!s.done&&!curFound;if(cur)curFound=true;
      return "<div class='"+(s.done?"done":cur?"cur":"")+"'>"+(s.done?"✓ ":cur?"▶ ":"· ")+s.label+"</div>";
    }).join("");
  }
  const cb=$("carryBox");
  if(G.carry&&G.playing){
    cb.style.display="block";
    cb.textContent="拎住："+G.carry.name+"（Q / 放低掣放低）";
    document.body.classList.add("carrying");
  }else{cb.style.display="none";document.body.classList.remove("carrying");}
  document.body.classList.toggle("ghost-role",G.role==="ghost"&&G.playing);
}
function randomizeQuestItems(fromSync){
  questItems.forEach(it=>{
    const def=ITEM_DEFS[it.kind];
    let spot=def.pool[Math.floor(Math.random()*def.pool.length)];
    if(fromSync&&fromSync[it.kind])spot=fromSync[it.kind];
    it.x=spot[0];it.z=spot[1];it.state=it.kind==="escapeKey"?"hidden":"world";it.carrier=null;
    it.group.position.set(it.x,.55,it.z);
    it.group.visible=it.state==="world";
  });
  G.carry=null;
  updateQuestHUD();
}
function questItemPositions(){
  const out={};questItems.forEach(it=>{out[it.kind]=[it.x,it.z];});return out;
}
function dropCarried(atX,atZ){
  if(!G.carry)return;
  vmTouch("drop");
  const it=G.carry;G.carry=null;
  it.state="world";it.carrier=null;
  it.x=atX==null?G.x:atX;it.z=atZ==null?G.z:atZ;
  it.group.position.set(it.x,.55,it.z);it.group.visible=true;
  toast("放低咗"+it.name+"。");
  if(G.mode==="mp")mpSyncItem(it);
  updateQuestHUD();refreshInteractPrompt();
}
function pickupItem(it){
  if(G.carry&&G.carry!==it)dropCarried(G.x,G.z); // 一次拎一件：執新嘢自動放低舊嘢
  G.carry=it;it.state="carried";it.carrier=G.myId;it.group.visible=false;
  sPickup();makeNoise(4,G.x,G.z);
  toast("執起"+it.name+"。"+({
    redKey:"去開校長室紅門。",blueKey:"去開電腦室藍門。",greenKey:"去開醫務室綠門。",yellowKey:"去開飯堂黃門。",
    wrench:"去新翼東端修逃生門電源箱。",plank:"去禮堂鋪過缺口。",hammer:"去打爛逃生門封板。",
    code:"去校長室開保險箱。",escapeKey:"去東邊逃生門開鎖！"
  }[it.kind]||""));
  if(G.mode==="mp")mpSyncItem(it);
  updateQuestHUD();refreshInteractPrompt();
}
function consumeCarried(){
  if(!G.carry)return;
  const it=G.carry;G.carry=null;
  it.state="used";it.carrier=null;it.group.visible=false;
  if(G.mode==="mp")mpSyncItem(it);
  updateQuestHUD();
}
function unlockDoor(door,byBoss){
  if(!door.locked)return;
  door.locked=false;
  if(!byBoss)consumeCarried();
  setDoor(door,true,{slam:!!byBoss});
  bigMsg(door.name+"開咗！","#7dff9d",1800);
  toast(byBoss?"校長撞開咗"+door.name+"！":LOCK_COLORS[door.lock].name+"開咗"+door.name+"。");
  makeNoise(9,door.x,door.z);
  if(G.mode==="mp")mpSyncDoor(door);
  updateQuestHUD();
}
function applyQuestState(q){
  if(!q)return;
  G.quest.power=!!q.power;G.quest.boards=!!q.boards;G.quest.plank=!!q.plank;
  G.quest.safe=!!q.safe;G.quest.final=!!q.final;
  if(boardsMesh)boardsMesh.visible=!G.quest.boards;
  if(boardsCollider)boardsCollider.disabled=G.quest.boards;
  if(gapCollider)gapCollider.disabled=G.quest.plank;
  if(plankBridge)plankBridge.visible=G.quest.plank;
  if(G.quest.safe){
    const ek=questItems.find(i=>i.kind==="escapeKey");
    if(ek&&ek.state==="hidden"){ek.state="world";ek.group.visible=true;}
  }
  updateQuestHUD();
}
function syncQuest(){if(G.mode==="mp"&&stateRef)stateRef.child("quest").set(G.quest);}
