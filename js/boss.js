/* 夜校 Night School v7 — v6 script#4「恐怖機關 + AI 校長」（v6 第 3296–4024 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 恐怖機關：聽聲 / 匿櫃 / 陷阱 / 雕像 / AI 校長 ================= */
let interactTarget=null;
function segHitsBox(x1,z1,x2,z2,b){
  const dx=x2-x1,dz=z2-z1;let t0=0,t1=1;
  const clip=(p,q)=>{
    if(Math.abs(p)<1e-9)return q>=0;
    const r=q/p;
    if(p<0){if(r>t1)return false;if(r>t0)t0=r;}
    else{if(r<t0)return false;if(r<t1)t1=r;}
    return true;
  };
  return clip(-dx,x1-b.minX)&&clip(dx,b.maxX-x1)&&clip(-dz,z1-b.minZ)&&clip(dz,b.maxZ-z1)&&t0<t1;
}
function hasLOS(x1,z1,x2,z2){
  for(const b of sightBlockers){
    if(b.disabled)continue;
    // 起點/終點喺櫃入面嗰陣，嗰個櫃本身唔計（匿櫃另有判定）
    const inBox=(x,z)=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ;
    if(inBox(x1,z1)||inBox(x2,z2))continue;
    if(segHitsBox(x1,z1,x2,z2,b))return false;
  }
  return true;
}
function panTo(x,z){
  const f=forwardVec(),r={x:-f.z,z:f.x};
  const dx=x-G.x,dz=z-G.z,d=Math.hypot(dx,dz)||1;
  return Math.max(-1,Math.min(1,(dx*r.x+dz*r.z)/d));
}
function distVol(dist,maxD,base){
  return Math.max(0,base*(1-dist/maxD));
}
function clampGhostTarget(x,z){
  if(G.gateOpen||!aiGhost)return [x,z];
  // 閘未開：校長去唔到另一區，目標夾去閘邊望住，唔好卡死喺閘度
  if(aiGhost.x>14.5&&x<14.5)return [16.3,Math.max(-2.6,Math.min(2.6,z))];
  if(aiGhost.x<14.5&&x>14.5)return [12.7,Math.max(-2.6,Math.min(2.6,z))];
  return [x,z];
}
function setGhostInvestigate(x,z,fast){
  if(!aiGhost||aiGhost.state==="chase")return;
  const t=clampGhostTarget(x,z);
  aiGhost.state="investigate";aiGhost.targetX=t[0];aiGhost.targetZ=t[1];
  aiGhost.stateT=fast?0:1.6;aiGhost.stateAge=0;aiGhost.repath=0;
}
function setGhostChase(){
  if(!aiGhost||aiGhost.state==="chase")return;
  aiGhost.state="chase";aiGhost.detect=1;aiGhost.loseT=0;aiGhost.repath=0;aiGhost.stateAge=0;
  aiGhost.lastSeenX=G.x;aiGhost.lastSeenZ=G.z;
  sStinger();bigMsg("佢見到你喇！跑！","#ff5545",1700);
  if(navigator.vibrate)navigator.vibrate(90);
}
function setGhostPatrol(){
  if(!aiGhost)return;
  aiGhost.state="patrol";aiGhost.detect=Math.min(aiGhost.detect,.25);aiGhost.repath=0;aiGhost.stateAge=0;
  pickPatrolPoint();
}
function pickPatrolPoint(){
  if(!aiGhost)return;
  let pts=[[-22,0],[-22,-12],[-7,12],[7,-12],[7,12],[0,0],[-18,0],[11,0],[-7,-12],[22,0],
    [36,0],[48,0],[60,0],[36,-14],[48,-14],[60,-14],[36,14],[48,10],[60,14]];
  if(!G.gateOpen)pts=pts.filter(p=>aiGhost.x>14.5?p[0]>14.5:p[0]<14.5);
  // 巡邏都要有壓迫感：三成機會去玩家嗰區走廊（唔貼身，留返反應時間）
  if(Math.random()<.3&&G.playing){
    const near=pts.filter(p=>Math.hypot(p[0]-G.x,p[1]-G.z)>7&&Math.hypot(p[0]-G.x,p[1]-G.z)<26);
    if(near.length)pts=near;
  }
  let p=pts[Math.floor(Math.random()*pts.length)];
  for(let i=0;i<6&&Math.hypot(p[0]-aiGhost.x,p[1]-aiGhost.z)<4;i++)
    p=pts[Math.floor(Math.random()*pts.length)];
  aiGhost.targetX=p[0];aiGhost.targetZ=p[1];aiGhost.stateT=.6+Math.random()*1.4;aiGhost.stateAge=0;aiGhost.repath=0;
}
function makeNoise(radius,x,z,opts){
  opts=opts||{};
  if(G.mode!=="solo"||!aiGhost||!aiGhost.active||!G.alive||G.caughtFreeze)return;
  const d=Math.hypot(aiGhost.x-x,aiGhost.z-z);
  const eff=radius*(hasLOS(aiGhost.x,aiGhost.z,x,z)?1:.62);
  if(d>eff)return;
  if(opts.forceChase&&hasLOS(aiGhost.x,aiGhost.z,G.x,G.z)&&Math.hypot(aiGhost.x-G.x,aiGhost.z-G.z)<13){
    setGhostChase();return;
  }
  if(aiGhost.state!=="chase"){
    setGhostInvestigate(x,z,d<eff*.45);
    aiGhost.detect=Math.max(aiGhost.detect,d<eff*.4?.62:.38);
  }
}
function currentInteract(){
  if(!G.playing||!G.alive||G.crawlT>0||G.caughtFreeze)return null;
  if(G.hidden)return {kind:"exitHide",label:"出櫃（小心佢喺出面）"};
  const cands=[];
  if(G.role==="student"){
    hideSpots.forEach(s=>{
      const d=Math.hypot(G.x-s.exitX,G.z-s.exitZ);
      if(d<1.45)cands.push({kind:"hide",spot:s,d:d,label:"匿入儲物櫃"});
    });
    if(!G.fuseTaken&&Math.hypot(G.x-7,G.z-15.7)<1.55)
      cands.push({kind:"fuse",d:Math.hypot(G.x-7,G.z-15.7),label:"拎青色保險絲"});
    if(recorderMesh&&Math.hypot(G.x-recorderMesh.x,G.z-recorderMesh.z)<1.8)
      cands.push({kind:"recorder",d:Math.hypot(G.x-recorderMesh.x,G.z-recorderMesh.z),label:"播放錄音機（有聲，會引佢嚟）"});
    if(crateMesh&&!crateMesh.opened&&Math.hypot(G.x-crateMesh.x,G.z-crateMesh.z)<1.7)
      cands.push({kind:"crate",d:Math.hypot(G.x-crateMesh.x,G.z-crateMesh.z),
        label:G.hasCrowbar?"用撬棍撬開木箱（好嘈）":"鎖住嘅木箱（要撬棍先開到）"});
    if(!G.gateOpen&&Math.hypot(G.x-panelPos.x,G.z-panelPos.z)<1.7)
      cands.push({kind:"panel",d:Math.hypot(G.x-panelPos.x,G.z-panelPos.z),
        label:G.fuseHeld?"插入保險絲，開東翼閘":"電源箱（欠保險絲）"});
  }
  ventSpots.forEach(v=>{
    const d=Math.hypot(G.x-v.exitX,G.z-v.exitZ);
    if(d<1.7)cands.push({kind:"vent",spot:v,d:d,label:"爬通風管去另一邊（好嘈）"});
  });
  // 房門開/閂（校長同學生都用得；鎖門要彩色匙，校長可以撞開）
  doors.forEach(door=>{
    const d=Math.hypot(G.x-door.x,G.z-door.z);
    if(d<1.95){
      let label;
      if(door.locked){
        if(G.role==="ghost")label="撞開"+door.name+"（"+LOCK_COLORS[door.lock].name+"鎖）";
        else if(G.carry&&G.carry.kind===door.lock+"Key")label="用"+LOCK_COLORS[door.lock].name+"開"+door.name;
        else label=door.name+"鎖住，要"+LOCK_COLORS[door.lock].name;
      }else label=(door.open?"關":"開")+door.name+"門";
      cands.push({kind:"door",door:door,d:d,label:label});
    }
  });
  if(G.role==="student"){
    questItems.forEach(it=>{
      if(it.state!=="world")return;
      const d=Math.hypot(G.x-it.x,G.z-it.z);
      if(d<1.65)cands.push({kind:"item",item:it,d:d,
        label:"執起"+it.name+(G.carry?"（放低"+G.carry.name+"）":"")});
    });
    if(!G.quest.safe&&Math.hypot(G.x-44.6,G.z+22.9)<2)
      cands.push({kind:"safe",d:Math.hypot(G.x-44.6,G.z+22.9),
        label:G.carry&&G.carry.kind==="code"?"用密碼紙開保險箱":"保險箱（要密碼紙）"});
    if(!G.quest.power&&Math.hypot(G.x-powerPanelPos.x,G.z-powerPanelPos.z)<1.9)
      cands.push({kind:"power",d:Math.hypot(G.x-powerPanelPos.x,G.z-powerPanelPos.z),
        label:G.carry&&G.carry.kind==="wrench"?"用士巴拿修逃生門電源":"逃生門電源箱（要士巴拿）"});
    if(!G.quest.boards&&Math.hypot(G.x-64.6,G.z)<2.1)
      cands.push({kind:"boards",d:Math.hypot(G.x-64.6,G.z),
        label:G.carry&&G.carry.kind==="hammer"?"用鎚仔打爛封板":"封板（要鎚仔）"});
    if(!G.quest.plank&&Math.abs(G.x-48)<3.4&&Math.abs(G.z-17)<2.6)
      cands.push({kind:"plank",d:Math.hypot(G.x-48,G.z-17),
        label:G.carry&&G.carry.kind==="plank"?"鋪木板過缺口":"禮堂缺口（要木板）"});
    if(!G.quest.final&&Math.hypot(G.x-64.6,G.z)<2.3)
      cands.push({kind:"final",d:Math.hypot(G.x-64.6,G.z),
        label:"最終逃生門（金鎖匙 "+G.keys+"/5"+(G.quest.power?"":" · 未修電源")+(G.quest.boards?"":" · 未拆封板")
          +(G.carry&&G.carry.kind==="escapeKey"?" · 用逃生匙開":" · 要逃生匙")+"）"});
  }
  toySpots.forEach(t=>{
    const d=Math.hypot(G.x-t.x,G.z-t.z);
    if(d<1.35)cands.push({kind:"toy",spot:t,d:d,label:"撳玩具（會唧一聲引佢嚟）"});
  });
  cands.sort((a,b)=>a.d-b.d);
  return cands[0]||null;
}
function refreshInteractPrompt(){
  interactTarget=currentInteract();
  const el=$("interactPrompt");
  if(interactTarget&&G.playing){
    const html="<b>E</b>"+interactTarget.label;
    if(el.innerHTML!==html)el.innerHTML=html;
    el.classList.remove("hidden");
    $("btnInteract").textContent=interactTarget.kind==="exitHide"?"出櫃"
      :interactTarget.kind==="door"?(interactTarget.door.open?"關門":"開門")
      :interactTarget.kind==="item"?"執起":"互動";
  }else el.classList.add("hidden");
}
function doInteract(){
  if(!G.playing)return;
  audio();
  const t=interactTarget||currentInteract();
  if(!t)return;
  vmTouch(t.kind); // 伸手去開門/執嘢/用道具
  if(t.kind==="hide")enterHide(t.spot);
  else if(t.kind==="exitHide")exitHide();
  else if(t.kind==="fuse")takeFuse();
  else if(t.kind==="panel")insertFuse();
  else if(t.kind==="vent")startVent(t.spot);
  else if(t.kind==="recorder"){
    if(performance.now()<recorderCd){toast("錄音機倒帶緊…等陣先。");return;}
    recorderCd=performance.now()+16000;
    makeNoise(9,recorderMesh.x,recorderMesh.z);
    noiseBurst(.5,.1,1800);sWhisper(0,.16);
    bigMsg("錄音 03:33","#ffb3ab",2600);
    toast("「如果你聽到呢段，唔好去音樂室。佢自己會彈琴。」");
    setTimeout(()=>{if(G.playing){sWhisper(-.3,.14);tone(196,1.6,"sawtooth",.045,185,-.2);
      toast("「佢唔係跟住你。佢係跟住你嘅聲音。跑，就係叫佢嚟。」");}},4200);
    setTimeout(()=>{if(G.playing){noiseBurst(.7,.14,900);sGiggle(.3,.13);
      toast("「鎖匙唔係用嚟開門㗎。係用嚟——」滋滋滋…錄音斷咗。");}},8800);
  }
  else if(t.kind==="crate"){
    if(!G.hasCrowbar){tone(180,.25,"square",.12);sCreak(0,.08);
      toast("木箱鎖實咗。美術室好似有支撬棍…");makeNoise(5,G.x,G.z);}
    else{
      crateMesh.opened=true;crateMesh.group.rotation.z=.55;crateMesh.group.position.y=-.12;
      addCoins(150);G.battery=Math.min(100,G.battery+30);
      sCreak(0,.2);noiseBurst(.35,.16,500);makeNoise(13,crateMesh.x,crateMesh.z);
      bigMsg("撬開木箱 · +150 金幣","#ffd76a",2200);
      toast("箱入面有 150 金幣同電池！但撬箱聲好大，佢實聽到…快走！");
    }
  }
  else if(t.kind==="toy"){
    sToy(0);makeNoise(12,t.spot.x,t.spot.z);
    toast("唧——！成棟學校都聽到…");
  }
  else if(t.kind==="door"){
    const door=t.door;
    if(door.locked){
      if(G.role==="ghost")unlockDoor(door,true);
      else if(G.carry&&G.carry.kind===door.lock+"Key")unlockDoor(door,false);
      else{
        tone(160,.22,"square",.12);sCreak(0,.07);makeNoise(5,door.x,door.z);
        toast(door.name+"鎖住咗，要搵"+LOCK_COLORS[door.lock].name+"先開到。");
      }
    }else{
      setDoor(door,!door.open);
      makeNoise(door.open?6:4.5,door.x,door.z);
      toast(door.open?"開咗"+door.name+"門。":"閂咗"+door.name+"門，校長要推門先入到。");
    }
  }
  else if(t.kind==="item")pickupItem(t.item);
  else if(t.kind==="safe"){
    if(G.carry&&G.carry.kind==="code"){
      consumeCarried();G.quest.safe=true;syncQuest();
      const ek=questItems.find(i=>i.kind==="escapeKey");
      if(ek){ek.state="world";ek.x=46.2;ek.z=-20.6;ek.group.position.set(ek.x,.55,ek.z);ek.group.visible=true;
        if(G.mode==="mp")mpSyncItem(ek);}
      sPickup();noiseBurst(.4,.14,900);makeNoise(10,44.6,-22.9);
      bigMsg("保險箱開咗 · 逃生匙！","#ffd76a",2200);
      toast("保險箱入面有逃生匙，執起佢去東邊逃生門！");
      updateQuestHUD();
    }else{tone(160,.22,"square",.12);toast("保險箱要密碼先開到，搵密碼紙。");}
  }
  else if(t.kind==="power"){
    if(G.carry&&G.carry.kind==="wrench"){
      consumeCarried();G.quest.power=true;syncQuest();
      sPower();makeNoise(12,powerPanelPos.x,powerPanelPos.z);
      bigMsg("逃生門電源修好！","#6ff2ff",2000);
      toast("電源通咗，但咁大聲校長實聽到…");
      updateQuestHUD();
    }else{tone(160,.22,"square",.12);toast("電源箱壞咗，要士巴拿先修到。");}
  }
  else if(t.kind==="boards"){
    if(G.carry&&G.carry.kind==="hammer"){
      consumeCarried();G.quest.boards=true;syncQuest();applyQuestState(G.quest);
      sSlam(0,.22);noiseBurst(.45,.2,500);makeNoise(14,65,0);
      bigMsg("封板打爛咗！","#ffb03a",2000);
      toast("封板拆咗，仲差逃生匙同金鎖匙。");
    }else{tone(160,.22,"square",.12);sCreak(0,.08);toast("封板釘實咗，要鎚仔先打得爛。");}
  }
  else if(t.kind==="plank"){
    if(G.carry&&G.carry.kind==="plank"){
      consumeCarried();G.quest.plank=true;syncQuest();applyQuestState(G.quest);
      sCreak(0,.16);noiseBurst(.3,.12,600);makeNoise(8,48,17);
      bigMsg("木板鋪好！","#7dff9d",1900);
      toast("過到缺口喇，嗰邊有金鎖匙。");
    }else{tone(160,.22,"square",.12);toast("缺口太闊，要木板先過到。");}
  }
  else if(t.kind==="final"){
    const missing=[];
    if(G.keys<5)missing.push("金鎖匙 "+G.keys+"/5");
    if(!G.quest.power)missing.push("未修電源");
    if(!G.quest.boards)missing.push("未拆封板");
    if(!(G.carry&&G.carry.kind==="escapeKey"))missing.push("冇拎住逃生匙");
    if(missing.length){
      tone(160,.25,"square",.13);sCreak(0,.09);makeNoise(6,65,0);
      toast("逃生門未開到："+missing.join("、")+"。");
    }else{
      consumeCarried();G.quest.final=true;syncQuest();
      sPower();sWin();makeNoise(16,65,0);
      bigMsg("逃生門開咗！快走！","#4dff88",2600);
      toast("衝出去就贏！校長嚟緊喇！");
      updateQuestHUD();updateHUD();
    }
  }
  refreshInteractPrompt();updateHUD();
}
function enterHide(spot){
  // 佢望住你入櫃 = 匿都冇用
  let seen=false;
  if(G.mode==="solo"&&aiGhost&&aiGhost.active){
    const d=Math.hypot(aiGhost.x-G.x,aiGhost.z-G.z);
    seen=d<6.5&&hasLOS(aiGhost.x,aiGhost.z,G.x,G.z)&&(aiGhost.state==="chase"||d<3.6);
  }
  G.hidden=true;G.hideSpot=spot;G.seenHide=seen;G.crouch=false;
  G.x=spot.x;G.z=spot.z;G.yaw=spot.faceYaw;G.pitch=0;G.torchOn=false;
  $("hideSlats").classList.add("on");
  sLocker(false);makeNoise(8,spot.exitX,spot.exitZ);
  if(seen){toast("佢見到你匿入去喇！快啲出嚟跑！");sGiggle(panTo(aiGhost.x,aiGhost.z),.12);}
  else toast("匿好喇。唔好出聲，喺百葉縫望住出面…");
}
function exitHide(){
  if(!G.hidden||!G.hideSpot)return;
  const spot=G.hideSpot;
  G.hidden=false;G.hideSpot=null;G.seenHide=false;
  G.x=spot.exitX;G.z=spot.exitZ;G.yaw=spot.faceYaw;
  $("hideSlats").classList.remove("on");
  sLocker(true);makeNoise(6,G.x,G.z);
}
function takeFuse(){
  if(G.fuseTaken)return;
  G.fuseTaken=true;G.fuseHeld=true;
  if(fuseMesh)fuseMesh.visible=false;
  if(fuseGlow)fuseGlow.visible=false;
  sBattery();tone(1560,.25,"triangle",.14,2093);
  makeNoise(7,G.x,G.z);
  bigMsg("拎到保險絲","#6ff2ff",1800);
  toast("去東翼閘旁邊嘅電源箱插入佢。小心，開閘聲會引校長嚟。");
  if(G.mode==="mp")mpTakeFuse();
}
function insertFuse(){
  if(G.gateOpen)return;
  if(!G.fuseHeld){
    tone(180,.25,"square",.12);sCreak(0,.08);
    toast("電源箱冇保險絲。去南面校務處搵青色嗰條，或者爬通風管繞過去。");
    makeNoise(5,G.x,G.z);
    return;
  }
  G.fuseHeld=false;
  openGate(false);
  if(G.mode==="mp")mpOpenGate();
}
function openGate(fromSync){
  if(G.gateOpen)return;
  G.gateOpen=true;G.gateAnimT=1.25;G.blackoutT=Math.max(G.blackoutT,.7);
  if(gateCollider)gateCollider.disabled=true;
  sPower();
  bigMsg("東翼閘開咗","#ffd76a",2000);
  toast("閘升起嗰陣成棟樓都震 — 校長聽到喇，快啲入東邊搵鎖匙！");
  makeNoise(20,14.5,0);
  if(G.mode==="solo"&&aiGhost&&aiGhost.active&&aiGhost.state!=="chase")
    setGhostInvestigate(14.5,0,true);
  updateHUD();
}
function startVent(spot){
  G.crawlT=1.55;G.crawlDest={x:spot.destX,z:spot.destZ};G.crawlTeleported=false;
  G.hidden=false;$("hideSlats").classList.remove("on");
  $("crawlOverlay").classList.add("on");
  sVent();makeNoise(13,spot.exitX,spot.exitZ);
  toast("通風管鐵皮哐哐聲…佢可能聽到你爬緊去邊。");
}
function updateVent(dt){
  if(G.crawlT<=0)return;
  G.crawlT-=dt;
  if(!G.crawlTeleported&&G.crawlT<.8&&G.crawlDest){
    G.crawlTeleported=true;
    G.x=G.crawlDest.x;G.z=G.crawlDest.z;G.yaw=Math.PI;G.pitch=0;
    makeNoise(11,G.x,G.z);
  }
  if(G.crawlT<=0){
    G.crawlT=0;G.crawlDest=null;
    $("crawlOverlay").classList.remove("on");
    sVent();toast("爬出嚟喇。靜啲，唔知校長喺唔喺附近…");
    updateHUD();
  }
}
function updateGateAnim(dt){
  if(G.gateAnimT>0){
    G.gateAnimT-=dt;
    gateMeshes.forEach(g=>{g.position.y=Math.min(2.95,g.position.y+dt*2.45);});
  }
  if(fuseMesh&&!G.fuseTaken){
    fuseMesh.rotation.y+=dt*2;
    fuseMesh.position.y=.72+Math.sin(performance.now()*.004)*.07;
  }
}
function updateTraps(dt){
  trapMeshes.forEach(t=>{
    if(t.sprung){
      t.anim=Math.min(1,t.anim+dt*7);
      t.jaws.forEach(j=>j.pivot.rotation.x=j.side*1.18*(1-t.anim)+j.side*.08*t.anim);
      t.resetT-=dt;
      if(t.resetT<=0){t.sprung=false;t.anim=0;
        t.jaws.forEach(j=>j.pivot.rotation.x=j.side*1.18);}
      return;
    }
    if(G.playing&&G.alive&&G.role==="student"&&!G.hidden&&G.crawlT<=0&&!G.caughtFreeze
      &&Math.hypot(G.x-t.x,G.z-t.z)<.48){
      t.sprung=true;t.resetT=42;t.anim=0;
      G.trapSlowT=2.3;G.stamina=Math.max(0,G.stamina-32);
      sTrap();if(navigator.vibrate)navigator.vibrate([90,40,140]);
      bigMsg("踩中捕獸夾！","#ff5545",1600);
      toast("啪！隻腳俾夾住，行唔快 — 校長聽到聲嚟緊喇！");
      makeNoise(24,t.x,t.z,{forceChase:false});
      if(G.mode==="solo"&&aiGhost&&aiGhost.active)setGhostInvestigate(t.x,t.z,true);
    }
  });
}
function triggerBlackout(dur){
  G.blackoutT=Math.max(G.blackoutT,dur||5);
  sBlackout();
  toast("啪——全校停電！得返你支電筒…");
}
function spawnStareFigure(){
  if(shadowFigure||G.role!=="student"||!G.entered||G.hidden||Math.abs(G.z)>5)return;
  const f=forwardVec();
  let sx=G.x+f.x*15,sz=Math.abs(G.z)<4.5?0:Math.max(-2.4,Math.min(2.4,G.z));
  sx=Math.max(-27.5,Math.min(63.5,sx));
  if(!G.gateOpen&&((G.x<14.5&&sx>13.4)||(G.x>14.5&&sx<15.6)))sx=G.x<14.5?12.6:16.4;
  if(collide(sx,sz,.4)){sx=G.x-f.x*13;sz=0;sx=Math.max(-27.5,Math.min(63.5,sx));}
  if(Math.hypot(sx-G.x,sz-G.z)<7)return;
  shadowFigure=makeAvatar("ghost",true,null);
  shadowFigure.group.position.set(sx,0,sz);
  shadowFigure.group.rotation.y=Math.atan2(-(G.x-sx),-(G.z-sz));
  shadowTimer=3.1;G.flickerBoostT=1.4;
  sWhisper(panTo(sx,sz),.075);
  setTimeout(()=>{if(shadowFigure)sGiggle(panTo(sx,sz),.055);},650);
}
function updateStareFigure(dt){
  if(!shadowFigure)return;
  shadowTimer-=dt;
  animateAvatar(shadowFigure,0,dt);
  const p=shadowFigure.group.position;
  const d=Math.hypot(G.x-p.x,G.z-p.z);
  const f=forwardVec(),dx=p.x-G.x,dz=p.z-G.z,dl=Math.hypot(dx,dz)||1;
  const looking=(f.x*dx+f.z*dz)/dl>.82&&hasLOS(G.x,G.z,p.x,p.z);
  if(looking)shadowTimer-=dt*1.5;
  if(shadowTimer<=0||d<6.2){
    disposeAvatar(shadowFigure);shadowFigure=null;
    sSlam(panTo(p.x,p.z),.16);G.flickerBoostT=.8;
    toast("佢啱啱企喺走廊尾望住你…眨眼就唔見咗。");
  }
}
function syncStatueCollider(active){
  if(!statueCollider)return;
  statueCollider.disabled=!active;
  statueCollider.minX=statueState.x-.46;statueCollider.maxX=statueState.x+.46;
  statueCollider.minZ=statueState.z-.46;statueCollider.maxZ=statueState.z+.46;
}
function updateStatue(dt){
  if(!statueAvatar)return;
  const active=G.playing&&G.role==="student"&&G.alive&&G.entered&&!G.caughtFreeze;
  statueAvatar.group.visible=active;
  syncStatueCollider(active);
  if(!active)return;
  animateAvatar(statueAvatar,0,dt);
  statueState.cooldown-=dt;
  const dx=statueState.x-G.x,dz=statueState.z-G.z,d=Math.hypot(dx,dz);
  const f=forwardVec();
  const looking=d<19&&(f.x*dx+f.z*dz)/(d||1)>.62&&hasLOS(G.x,G.z,statueState.x,statueState.z);
  if(looking){
    statueState.seenT+=dt;statueState.moveT=2.3;
    if(d<5.5&&statueState.seenT>2.4){statueState.seenT=0;sGiggle(panTo(statueState.x,statueState.z),.05);}
    return;
  }
  statueState.seenT=0;
  if(G.hidden||G.crawlT>0||G.chasing||statueState.cooldown>0)return;
  // 同校長閘唔同區 / 太遠：喺你唔望嗰陣換位去你嗰區走廊
  const sameZone=G.gateOpen||((G.x<14.5)===(statueState.x<14.5));
  if(!sameZone||d>27){
    statueState.x=G.x<14.5?Math.max(-27,G.x-13):Math.min(63,G.x+13);
    if(!G.gateOpen&&G.x<14.5)statueState.x=Math.min(12.4,statueState.x);
    if(!G.gateOpen&&G.x>14.5)statueState.x=Math.max(16.6,statueState.x);
    statueState.z=0;statueState.cooldown=7;
    statueAvatar.group.position.set(statueState.x,.42,0);
    sScrape(panTo(statueState.x,0),.05);
    return;
  }
  statueState.moveT-=dt;
  if(statueState.moveT>0)return;
  statueState.moveT=2.5+Math.random()*1.4;
  if(d<3.4){
    // 佢已經貼到你後面：唔扣命，但停電 + 引校長嚟
    sGiggle(panTo(statueState.x,statueState.z),.14);sStinger();
    G.blackoutT=Math.max(G.blackoutT,2.2);
    G.battery=Math.max(0,G.battery-14);
    bigMsg("雕像喺你後面！","#ff5545",1800);
    toast("你一擰轉頭，佢已經企到咁近…望實佢，唔好眨眼！");
    makeNoise(14,G.x,G.z);
    statueState.x=-26.5;statueState.z=0;statueState.cooldown=16;
    statueAvatar.group.position.set(-26.5,.42,0);
    statueAvatar.group.rotation.y=Math.PI/2;
    return;
  }
  const path=findPath(statueState.x,statueState.z,G.x,G.z,{throughLocked:true});
  const wp=path[Math.min(2,path.length-1)]||{x:G.x,z:G.z};
  const wd=Math.hypot(wp.x-statueState.x,wp.z-statueState.z)||1;
  const stepLen=Math.min(1.45,wd);
  statueState.x+=(wp.x-statueState.x)/wd*stepLen;
  statueState.z+=(wp.z-statueState.z)/wd*stepLen;
  statueAvatar.group.position.set(statueState.x,.42,statueState.z);
  statueAvatar.group.rotation.y=Math.atan2(-(G.x-statueState.x),-(G.z-statueState.z));
  sScrape(panTo(statueState.x,statueState.z),distVol(d,20,.11));
}
function segmentClear(x1,z1,x2,z2,r){
  const d=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.ceil(d/.3));
  for(let i=1;i<n;i++)if(collide(x1+(x2-x1)*i/n,z1+(z2-z1)*i/n,r||.34))return false;
  return true;
}
function moveGhostToward(tx,tz,speed,dt){
  const gh=aiGhost;
  gh.repath-=dt;
  if(gh.repath<=0){
    gh.path=findPath(gh.x,gh.z,tx,tz,{throughLocked:gh.state!=="patrol"});gh.pathI=1;
    gh.repath=gh.state==="chase"?.45:.9;
  }
  let wx=tx,wz=tz;
  if(gh.path&&gh.pathI<gh.path.length){
    // 跳過已經直線去到嘅 waypoint，唔好逐格磨蹭卡傢俬角
    while(gh.pathI<gh.path.length-1
      &&segmentClear(gh.x,gh.z,gh.path[gh.pathI+1].x,gh.path[gh.pathI+1].z,.34))gh.pathI++;
    wx=gh.path[gh.pathI].x;wz=gh.path[gh.pathI].z;
    if(Math.hypot(gh.x-wx,gh.z-wz)<.55)gh.pathI++;
  }
  if(Math.hypot(gh.x-tx,gh.z-tz)<6&&segmentClear(gh.x,gh.z,tx,tz,.34)){wx=tx;wz=tz;}
  const d=Math.hypot(wx-gh.x,wz-gh.z);
  if(d>.04){
    // 校長長手長腳：跨得過禮堂缺口、爬得過封板（門就一定要推/撞）
    const gapWas=gapCollider?gapCollider.disabled:true;
    const boardsWas=boardsCollider?boardsCollider.disabled:true;
    if(gapCollider)gapCollider.disabled=true;
    if(boardsCollider)boardsCollider.disabled=true;
    moveEntity(gh,(wx-gh.x)/d*speed*dt,(wz-gh.z)/d*speed*dt,.36);
    if(gapCollider)gapCollider.disabled=gapWas;
    if(boardsCollider)boardsCollider.disabled=boardsWas;
    gh.yaw=Math.atan2(-(wx-gh.x),-(wz-gh.z));
  }
  gh.av.group.position.set(gh.x,0,gh.z);
  gh.av.group.rotation.y=gh.yaw;
  animateAvatar(gh.av,speed,dt);
  // 沉重腳步 + 長手拖地聲，越近越大聲，左右有方向
  gh.stepT-=dt*speed;
  if(gh.stepT<=0){
    gh.stepT=1.55;
    const pd=Math.hypot(G.x-gh.x,G.z-gh.z);
    if(pd<19)sStep(distVol(pd,19,.34),panTo(gh.x,gh.z),true);
  }
  return Math.hypot(G.x-gh.x,G.z-gh.z);
}
/* 校長推門：閂住嘅門拖慢佢（普通門等一陣推開；鎖門追逐/調查時撞開，巡邏就掉頭） */
function ghostDoorLogic(dt){
  const gh=aiGhost;
  doors.forEach(door=>{
    if(door.open){door.ghostTimer=0;return;}
    const d=Math.hypot(gh.x-door.x,gh.z-door.z);
    if(d>1.5){door.ghostTimer=0;return;}
    door.ghostTimer+=dt;
    if(door.locked){
      const delay=gh.state==="chase"?2.1:(gh.state==="investigate"||gh.state==="search")?3.4:1.1;
      if(door.ghostTimer>=delay){
        door.ghostTimer=0;
        if(gh.state==="patrol"){pickPatrolPoint();gh.repath=0;}
        else unlockDoor(door,true);
      }
    }else if(door.ghostTimer>=(gh.state==="chase"?.32:.8)){
      door.ghostTimer=0;
      setDoor(door,true,{slam:gh.state==="chase"});
      if(gh.state==="chase"&&Math.hypot(G.x-door.x,G.z-door.z)<12)
        toast("砰！校長推開咗"+door.name+"門！");
    }
  });
}
/* 校長攻擊：近身揮爪（有前搖，閃得開），打中玩家或者 AI 隊友 */
function ghostAttackLogic(dt){
  const gh=aiGhost;
  gh.atkCd=Math.max(0,(gh.atkCd||0)-dt);
  // 目標：最近嘅生存者（玩家或隊友）
  let target=null,td=1e9;
  if(G.alive&&(!G.hidden||G.seenHide)&&G.crawlT<=0){
    td=Math.hypot(G.x-gh.x,G.z-gh.z);target={x:G.x,z:G.z,isPlayer:true};
  }
  bots.forEach(b=>{
    if(!b.alive)return;
    const d=Math.hypot(b.x-gh.x,b.z-gh.z);
    if(d<td){td=d;target={x:b.x,z:b.z,bot:b};}
  });
  if(gh.atkWindup>0){
    gh.atkWindup-=dt;
    /* 揮爪前搖播 attack 動作（喺觸發嗰刻已播，呢度唔重播） */
    if(gh.atkWindup<=0){
      gh.atkCd=1.15;
      noiseBurst(.22,.2,1800,panTo(gh.x,gh.z),"bandpass");
      if(target&&td<1.95&&hasLOS(gh.x,gh.z,target.x,target.z)){
        if(target.isPlayer)onCaught();
        else{
          target.bot.alive=false;target.bot.av.group.visible=false;
          sScream();bigMsg(target.bot.name+" 俾校長捉到！","#ff7b7b",2200);
          toast(target.bot.name+" 俾捉到喇，聽日先返嚟…");
          updatePlayerList();
        }
      }else if(td<4)toast("校長揮爪打空咗，快跑！");
    }
    return;
  }
  if(target&&td<1.8&&gh.atkCd<=0&&hasLOS(gh.x,gh.z,target.x,target.z)){
    gh.atkWindup=.38;
    playAvatarAttack(gh.av); // 校長舉爪揮擊動畫
    gh.yaw=Math.atan2(-(target.x-gh.x),-(target.z-gh.z));
    sGiggle(panTo(gh.x,gh.z),.14);
    if(target.isPlayer)toast("佢舉起長手喇 — 閃開！");
  }
}
function updateSoloGhost(dt,now){
  const gh=aiGhost;
  if(!gh)return 999;
  gh.av.group.visible=G.playing;
  if(!G.playing||G.caughtFreeze)return Math.hypot(G.x-gh.x,G.z-gh.z);
  if(!gh.active){
    if(G.entered||G.x>-36||now-G.startTime>30000)gh.delay-=dt;
    if(gh.delay<=0){
      gh.active=true;gh.state="patrol";pickPatrolPoint();
      sSlam(panTo(gh.x,gh.z),.14);sGiggle(panTo(gh.x,gh.z),.07);
      bigMsg("佢醒咗…","#ff7b7b",1900);
      toast("遠處傳嚟笑聲同拖地聲。佢開始巡邏喇，唔好跑出聲。");
    }
    return Math.hypot(G.x-gh.x,G.z-gh.z);
  }
  const dist=Math.hypot(G.x-gh.x,G.z-gh.z);
  const los=hasLOS(gh.x,gh.z,G.x,G.z);
  // 貼到咁近一定發現你：即刻追，唔會企定唔郁
  if(G.alive&&!G.hidden&&G.crawlT<=0&&dist<3.4&&los&&gh.state!=="chase")setGhostChase();
  bots.forEach(b=>{
    if(b.alive&&Math.hypot(b.x-gh.x,b.z-gh.z)<3.2&&gh.state==="patrol")
      setGhostInvestigate(b.x,b.z,true);
  });
  ghostDoorLogic(dt);
  ghostAttackLogic(dt);
  // --- 視覺偵測 ---
  if(G.alive&&!G.hidden&&G.crawlT<=0){
    const gf={x:-Math.sin(gh.yaw),z:-Math.cos(gh.yaw)};
    const toP={x:(G.x-gh.x)/(dist||1),z:(G.z-gh.z)/(dist||1)};
    const inFov=(gf.x*toP.x+gf.z*toP.z)>.28||dist<3.4;
    const viewRange=G.crouch?7.5:(G.torchOn&&G.battery>0?15.5:10.5);
    if(los&&inFov&&dist<viewRange){
      const rate=(1.75-dist/viewRange*1.25)*(G.crouch?.55:1)*(G.torchOn?1.15:.8);
      gh.detect=Math.min(1,gh.detect+dt*Math.max(.22,rate));
      gh.lastSeenX=G.x;gh.lastSeenZ=G.z;
      if(gh.detect>=1)setGhostChase();
      else if(gh.detect>.45&&gh.state==="patrol")setGhostInvestigate(G.x,G.z,true);
    }else if(gh.state!=="chase"){
      gh.detect=Math.max(0,gh.detect-dt*.16);
    }
    // --- 連續噪聲：跑步最引佢 ---
    if(G.noiseRadius>0&&dist<G.noiseRadius*(los?1:.62)){
      gh.hearT+=dt;
      if(gh.state!=="chase"&&gh.hearT>.35){
        setGhostInvestigate(G.x,G.z,G.noiseRadius>8);
        gh.detect=Math.max(gh.detect,G.noiseRadius>8?.6:.4);
        gh.hearT=0;
      }
    }else gh.hearT=Math.max(0,gh.hearT-dt);
  }
  if(G.hidden&&!G.seenHide){
    gh.detect=Math.max(0,gh.detect-dt*.5);
    if(gh.state==="chase"){
      gh.loseT+=dt;
      if(gh.loseT>1.6){gh.state="search";gh.stateT=3.6;gh.stateAge=0;const st1=clampGhostTarget(gh.lastSeenX,gh.lastSeenZ);gh.targetX=st1[0];gh.targetZ=st1[1];gh.repath=0;
        toast("佢跟甩咗你…唔好即刻出櫃。");}
    }
  }
  // --- 狀態機 ---
  gh.stateAge=(gh.stateAge||0)+dt;
  if((gh.state==="investigate"&&gh.stateAge>15)||(gh.state==="search"&&gh.stateAge>13)
    ||(gh.state==="patrol"&&gh.stateAge>24))setGhostPatrol();
  let speed=0;
  if(gh.state==="chase"){
    if(los&&!G.hidden){gh.lastSeenX=G.x;gh.lastSeenZ=G.z;gh.loseT=0;}
    else{
      gh.loseT+=dt;
      if(gh.loseT>3.4&&dist>6){
        gh.state="search";gh.stateT=4;gh.stateAge=0;const st2=clampGhostTarget(gh.lastSeenX,gh.lastSeenZ);gh.targetX=st2[0];gh.targetZ=st2[1];gh.repath=0;
        toast("佢睇唔到你喇，喺附近搵緊…靜啲。");
      }
    }
    speed=Math.min(4.08,3.78+G.keys*.06);
    const ct=clampGhostTarget(los&&!G.hidden?G.x:gh.lastSeenX,los&&!G.hidden?G.z:gh.lastSeenZ);
    moveGhostToward(ct[0],ct[1],speed,dt);
  }else if(gh.state==="investigate"){
    speed=3.45;
    const d=moveGhostToward(gh.targetX,gh.targetZ,speed,dt);
    if(Math.hypot(gh.x-gh.targetX,gh.z-gh.targetZ)<.8){
      gh.stateT-=dt;animateAvatar(gh.av,0,dt);
      gh.yaw+=dt*.9;gh.av.group.rotation.y=gh.yaw;
      if(gh.stateT<=0)setGhostPatrol();
    }
  }else if(gh.state==="search"){
    speed=3.15;
    moveGhostToward(gh.targetX,gh.targetZ,speed,dt);
    if(Math.hypot(gh.x-gh.targetX,gh.z-gh.targetZ)<.9){
      gh.stateT-=dt;animateAvatar(gh.av,0,dt);
      gh.yaw+=dt*1.25;gh.av.group.rotation.y=gh.yaw;
      if(gh.stateT<=0){setGhostPatrol();toast("佢行開咗…而家先好郁。");}
    }
  }else{ // patrol
    speed=2.62;
    moveGhostToward(gh.targetX,gh.targetZ,speed,dt);
    if(Math.hypot(gh.x-gh.targetX,gh.z-gh.targetZ)<.9){
      gh.stateT-=dt;animateAvatar(gh.av,0,dt);
      if(gh.stateT<=0)pickPatrolPoint();
    }
  }
  gh.giggleT-=dt;
  if(gh.giggleT<=0){
    gh.giggleT=gh.state==="chase"?4.5:9+Math.random()*8;
    if(dist<20)sGiggle(panTo(gh.x,gh.z),distVol(dist,20,.13));
  }
  // 脫困升級：重新尋路 -> 側移繞開 -> 傳送去同區走廊位（唔好成局卡死喺傢俬/門邊）
  gh.stuckT=(gh.stuckT||0)+dt;
  if(gh.stuckT>1.6){
    const moved=Math.hypot(gh.x-(gh.lastX==null?gh.x:gh.lastX),gh.z-(gh.lastZ==null?gh.z:gh.lastZ));
    const waitingAtDoor=doors.some(d=>!d.open&&Math.hypot(gh.x-d.x,gh.z-d.z)<1.6);
    if(speed>0&&moved<.22&&gh.atkWindup<=0&&!waitingAtDoor){
      gh.stuckCount=(gh.stuckCount||0)+1;
      gh.repath=0;gh.pathI++;
      if(gh.stuckCount===2){
        // 側移一步繞開卡住嘅角位
        const side=Math.random()<.5?1:-1;
        const nx=gh.x+Math.cos(gh.yaw)*side*1.1,nz=gh.z-Math.sin(gh.yaw)*side*1.1;
        if(!collide(nx,nz,.36)){gh.x=nx;gh.z=nz;}
      }else if(gh.stuckCount>=3){
        const spots=[[-22,0],[-7,0],[7,0],[22,0],[36,0],[48,0],[60,0]]
          .filter(p=>(G.gateOpen||(p[0]<14.5)===(gh.x<14.5))
            &&Math.hypot(p[0]-G.x,p[1]-G.z)>9&&!collide(p[0],p[1],.36));
        if(spots.length){
          const sp=spots[Math.floor(Math.random()*spots.length)];
          gh.x=sp[0];gh.z=sp[1];gh.path=[];gh.repath=0;
          gh.av.group.position.set(gh.x,0,gh.z);
          if(Math.hypot(G.x-gh.x,G.z-gh.z)<22)sGiggle(panTo(gh.x,gh.z),.1);
        }
        gh.stuckCount=0;
        if(gh.state!=="chase")setGhostPatrol();
      }
    }else if(moved>=.22)gh.stuckCount=0;
    gh.stuckT=0;gh.lastX=gh.x;gh.lastZ=gh.z;
  }
  const newDist=Math.hypot(G.x-gh.x,G.z-gh.z);
  G.detection=gh.state==="chase"?1:gh.detect;
  G.chasing=gh.state==="chase";
  return newDist;
}
