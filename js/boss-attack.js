/* 夜校 Night School v7 — v6 script#4「校長攻擊（揮爪）」bossAttack（v6 第 2799–2830 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 校長攻擊（揮爪，唔係掂到就捉） ================= */
function clawSlashFx(){
  const el=$("clawSlash");
  el.classList.remove("show");void el.offsetWidth;el.classList.add("show");
}
function bossAttack(){
  if(!G.playing||G.role!=="ghost"||!G.alive||G.attackCd>0||G.caughtFreeze)return;
  G.attackCd=1.05;G.attackSwingT=.42;
  clawSlashFx();
  noiseBurst(.22,.2,1800,null,"bandpass");sGiggle(0,.1);
  if(navigator.vibrate)navigator.vibrate(60);
  if(G.mode==="mp"){
    mpSyncSelf(true); // atk 時間戳同步俾其他人睇揮爪
    let hit=null;
    Object.values(remotes).forEach(p=>{
      if(p.role!=="student"||!p.alive)return;
      const d=Math.hypot(G.x-p.x,G.z-p.z);
      if(d<1.95&&hasLOS(G.x,G.z,p.x,p.z)&&(!hit||d<hit.d))hit={p:p,d:d};
    });
    if(hit){
      hit.p.alive=false;mpCatch(hit.p.id);
      addCoins(30);G.earned+=30;sScream();
      bigMsg("捉到 "+hit.p.name+"！+30","#ff7b7b",2000);
      updateHUD();updatePlayerList();
    }else{
      // 揮爪打門：鎖門俾校長撞開
      const door=doors.find(d=>d.locked&&Math.hypot(G.x-d.x,G.z-d.z)<1.9);
      if(door)unlockDoor(door,true);
    }
  }
}
