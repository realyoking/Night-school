/* 夜校 Night School v7 — v6 script#4「主循環」loop / step + 畫質自動調節（v6 第 4025–4467 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 主循環 ================= */
let lastT=performance.now(),menuAngle=0,syncTimer=0;
function applyQualityTier(){
  if(!renderer)return;
  const names=["低（保流暢）","中","高"];
  renderer.setPixelRatio(qualityTier===2?Math.min(devicePixelRatio,1.35)
    :qualityTier===1?Math.min(devicePixelRatio,1.1):.75);
  renderer.shadowMap.enabled=qualityTier>0;
  if(flash){
    flash.castShadow=qualityTier>0;
    const sz=qualityTier===2?1024:768;
    if(flash.shadow.mapSize.x!==sz){
      flash.shadow.mapSize.set(sz,sz);
      if(flash.shadow.map){flash.shadow.map.dispose();flash.shadow.map=null;}
    }
  }
  const grain=$("grain");
  if(grain)grain.style.display=qualityTier===0?"none":"block";
  const el=$("qualityStatus");
  if(el)el.textContent="畫質：自動 · 而家「"+names[qualityTier]+"」約 "+Math.round(fpsAvg)
    +" FPS（ACES 色調 · 軟陰影 · 程序環境光 · 冇重後製，Google Sites 嵌入都行）";
}
function loop(now){
  requestAnimationFrame(loop);
  const rawDt=(now-lastT)/1000;
  const dt=Math.min(.05,rawDt);lastT=now;
  // FPS 自動畫質縮放：持續低 FPS 降級，流暢返先慢慢升返
  if(rawDt>0&&rawDt<1){
    fpsFrames++;fpsTime+=rawDt;qualityCooldown-=rawDt;
    if(fpsTime>=2.5){
      fpsAvg=fpsFrames/fpsTime;fpsFrames=0;fpsTime=0;
      if(qualityCooldown<=0){
        if(fpsAvg<34&&qualityTier>0){qualityTier--;qualityCooldown=6;applyQualityTier();}
        else if(fpsAvg>57&&qualityTier<(matchMedia("(pointer:coarse)").matches?1:2)){
          qualityTier++;qualityCooldown=10;applyQualityTier();
        }else{
          const el=$("qualityStatus");
          if(el)el.textContent="畫質：自動 · 而家「"+["低（保流暢）","中","高"][qualityTier]+"」約 "
            +Math.round(fpsAvg)+" FPS（ACES 色調 · 軟陰影 · 程序環境光 · 冇重後製，Google Sites 嵌入都行）";
        }
      }
    }
  }
  try{step(dt,now);}catch(err){const b=$("errBox");b.style.display="block";b.textContent="出錯："+err.message;}
}
function step(dt,now){
  // flickering lights / 全校停電
  const blackout=G.playing&&G.blackoutT>0;
  if(G.playing&&G.blackoutT>0){
    G.blackoutT-=dt;
    if(G.blackoutT<=0){sPower();toast("電嚟返喇…但係佢可能已經行近咗。");}
  }
  if(G.flickerBoostT>0)G.flickerBoostT-=dt;
  flickerLights.forEach(f=>{
    const n=Math.sin(now*.001+f.seed)*Math.sin(now*.017+f.seed*3);
    let mul=n>.9?.05:.68+Math.random()*.38;
    if(G.flickerBoostT>0)mul*=Math.random()<.5?.06:1.15;
    if(blackout)mul*=.03;
    f.light.intensity=f.base*mul;
  });
  if(labSkeleton)labSkeleton.rotation.y=-2.25+Math.sin(now*.00016)*.38; // 骨模型慢慢轉向你…
  if(G.playing){ // 音樂室鋼琴：冇人彈，自己響一個音
    pianoNoteT-=dt;
    if(pianoNoteT<=0){
      pianoNoteT=17+Math.random()*26;
      const notes=[220,261.63,311.13,349.23,392,466.16,523.25];
      const f=notes[Math.floor(Math.random()*notes.length)];
      const dist=Math.hypot(G.x+7,G.z+12),vol=Math.max(.015,.16-dist*.006);
      const pan=Math.max(-.8,Math.min(.8,(-7-G.x)*.05));
      tone(f,2.4,"triangle",vol,null,pan);tone(f*2,1.4,"sine",vol*.35,null,pan);
    }
  }
  if(G.playing&&G.hasWalkie&&G.alive){ // 對講機：佢越近，沙沙聲越密越大
    walkieT-=dt;
    let gd=999;
    if(G.mode==="solo"&&aiGhost&&aiGhost.active)gd=Math.hypot(G.x-aiGhost.x,G.z-aiGhost.z);
    if(walkieT<=0){
      if(gd<10){noiseBurst(.22,.05+(10-gd)*.012,2600);walkieT=gd<5?.9:2.2;
        if(gd<5&&Math.random()<.3)sWhisper(0,.1);}
      else{walkieT=6+Math.random()*7;
        if(Math.random()<.35){noiseBurst(.35,.05,2200);sWhisper(0,.07);
          toast("對講機沙沙聲入面，好似有人講：「…唔好回頭…」");}}
    }
  }
  if(wheelchairState){ // 輪椅冇人推，自己慢慢前後碌
    const wx=wheelchairState.baseX+Math.sin(now*.00007)*1.05;
    wheelchairState.group.position.x=wx;
    wheelchairState.group.rotation.y=-Math.PI/2+.15+Math.sin(now*.00011)*.16;
    const c=wheelchairState.collider;
    c.minX=wx-.5;c.maxX=wx+.5;c.minZ=wheelchairState.z-.42;c.maxZ=wheelchairState.z+.42;
  }
  exitLight.intensity=(blackout?2.2:11+Math.sin(now*.004)*2.6);
  if(gateLightObj&&blackout)gateLightObj.intensity*=.25;
  keyMeshes.forEach((k,i)=>{if(!k.taken){k.group.rotation.y+=dt*2.2;k.group.position.y=.95+Math.sin(now*.003+i)*.12;}});
  batteryMeshes.forEach((b,i)=>{if(!b.taken)b.group.rotation.y+=dt*1.6;});
  medkitMeshes.forEach((b,i)=>{if(!b.taken)b.group.rotation.y+=dt*.9;});
  cctvUnits.forEach(c=>{
    c.ledMat.emissiveIntensity=((now*.0014+c.phase)%1.6<.85)?2.6:.12;
    const target=Math.atan2(G.x-c.x,G.z-c.z);
    let dy=target-c.group.rotation.y;
    while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
    c.group.rotation.y+=dy*Math.min(1,dt*.7); // 鏡頭慢慢跟住你…
  });

  if(cineActive){updateCine(dt);renderFrame();return;}
  if(!G.playing){
    ambientLight.intensity=.56;hemiLight.intensity=.48;
    scene.fog.density=.017;
    if(aiGhost)aiGhost.av.group.visible=false;
    if(statueAvatar)statueAvatar.group.visible=false;
    if(shadowFigure)shadowFigure.group.visible=false;
    if(tutActive&&G.pendingPlay){
      // 教學期間企喺校門口望住學校
      showcase.forEach(av=>av.group.visible=false);
      camera.position.set(G.x,1.62,G.z);
      camera.lookAt(-30,1.9,0);
      flash.position.copy(camera.position);
      flashTarget.position.set(-33,1.2,0);flash.intensity=82;
      playerGlow.position.copy(camera.position);playerGlow.intensity=1.2;
    }else{
      // 主選單：校門外慢慢推鏡，學生同長臂校長企喺前院
      menuAngle+=dt*.07;
      camera.position.set(-45.8+Math.sin(menuAngle)*.9,2.05,Math.sin(menuAngle*1.3)*1.7);
      camera.lookAt(-31,1.9,0);
      flash.position.copy(camera.position);
      flashTarget.position.set(-33.5,1.2,0);
      flash.intensity=74;
      playerGlow.position.copy(camera.position);playerGlow.intensity=1.1;
      showcase.forEach(av=>{av.group.visible=true;animateAvatar(av,0,dt);});
    }
    if(!authGateOpen)renderFrame(); // 登入閘門開住就唔使渲染背後場景
    return;
  }
  if(aiGhost)aiGhost.av.group.visible=true;
  showcase.forEach(av=>av.group.visible=false);
  updateVent(dt);updateGateAnim(dt);updateTraps(dt);updateStareFigure(dt);updateStatue(dt);
  updateDoors(dt);updateBots(dt);
  G.attackCd=Math.max(0,G.attackCd-dt);
  if(G.attackSwingT>0)G.attackSwingT-=dt;
  questItems.forEach((it,i)=>{
    if(it.state==="world"){
      it.group.rotation.y+=dt*1.8;
      it.group.position.y=.55+Math.sin(now*.0032+i*1.3)*.09;
    }
  });
  if(G.mode==="mp"&&G.endsAt){
    const remain=Math.max(0,G.endsAt-Date.now());
    const mm=Math.floor(remain/60000),ss=Math.floor(remain%60000/1000);
    $("timerBox").textContent=mm+":"+(ss<10?"0":"")+ss;
    $("timerBox").style.color=remain<60000?"#ff5545":"#ffb3ab";
    if(remain<=0&&G.isHost&&!G.ended)mpWin("ghost-timeout");
  }

  /* --- player movement --- */
  const f=forwardVec(),r={x:-f.z,z:f.x};
  let mx=0,mz=0;
  if(keysDown["w"]||keysDown["arrowup"])mz+=1;
  if(keysDown["s"]||keysDown["arrowdown"])mz-=1;
  if(keysDown["a"]||keysDown["arrowleft"])mx-=1;
  if(keysDown["d"]||keysDown["arrowright"])mx+=1;
  mx+=joyVec.x;mz-=joyVec.y;
  let len=Math.hypot(mx,mz);if(len>1){mx/=len;mz/=len;len=1;}
  const immobilized=G.hidden||G.crawlT>0||G.caughtFreeze;
  if(immobilized){mx=0;mz=0;len=0;}
  if(G.trapSlowT>0)G.trapSlowT-=dt;
  const wantRun=(keysDown["shift"]||touchRun)&&len>.1&&!G.crouch&&G.trapSlowT<=0;
  const running=wantRun&&G.stamina>1&&G.role==="student"&&G.alive;
  if(running)G.stamina=Math.max(0,G.stamina-dt*26);else G.stamina=Math.min(100,G.stamina+dt*15);
  let speed=G.role==="ghost"?4.32:(running?5.3:(G.crouch?1.62:3.25));
  if(!G.alive)speed=4.6;
  if(G.trapSlowT>0)speed*=.36;
  const prevX=G.x,prevZ=G.z;
  const dx=(f.x*mz+r.x*mx)*speed*dt,dz=(f.z*mz+r.z*mx)*speed*dt;
  if(!immobilized){
    if(!G.alive){
      // 觀戰模式：穿牆飛住睇
      G.x=Math.max(-55,Math.min(65.5,G.x+dx));
      G.z=Math.max(-23.5,Math.min(23.5,G.z+dz));
    }else if(G.role==="ghost"){
      const gapWas=gapCollider?gapCollider.disabled:true;
      const boardsWas=boardsCollider?boardsCollider.disabled:true;
      if(gapCollider)gapCollider.disabled=true;
      if(boardsCollider)boardsCollider.disabled=true;
      moveEntity(G,dx,dz,.36);
      if(gapCollider)gapCollider.disabled=gapWas;
      if(boardsCollider)boardsCollider.disabled=boardsWas;
    }else moveEntity(G,dx,dz,.36);
  }
  const movedDist=Math.hypot(G.x-prevX,G.z-prevZ);
  const moving=len>.12&&movedDist>dt*.25;
  // --- 你嘅噪聲：蹲低靜、行路細、跑步大聲到成層聽到 ---
  if(G.role!=="student"||!G.alive||immobilized){G.noiseRadius=0;G.noiseLabel="安靜";}
  else if(!moving){G.noiseRadius=G.torchOn?.8:0;G.noiseLabel="安靜";}
  else if(G.crouch){G.noiseRadius=1.1;G.noiseLabel="好靜";}
  else if(running){G.noiseRadius=11.5;G.noiseLabel="好嘈！";}
  else{G.noiseRadius=4.6;G.noiseLabel="有聲";}
  const noiseEl=$("noiseLabel");
  noiseEl.textContent=G.noiseLabel;
  noiseEl.className=G.noiseRadius>8?"loud":(G.noiseRadius>2.5?"mid":"");
  // 腳步聲 + 地板吱呀（隨機一腳特別響，會引佢嚟）
  G.bobPhase=(G.bobPhase||0)+dt*(moving?(running?11:(G.crouch?5.2:8)):0);
  if(moving){
    const cyc=Math.floor(G.bobPhase/Math.PI);
    if(cyc!==G.stepCycle){
      G.stepCycle=cyc;
      sStep(running?.13:(G.crouch?.018:.05),cyc%2?.14:-.14,false);
      if(G.entered&&Math.random()<(running?.1:.045)){
        sCreak(0,.09);makeNoise(7.5,G.x,G.z);
        toast("地板吱——一聲…希望佢冇聽到。");
      }
    }
  }
  // 課室門口吱呀聲
  G.doorCreakCd-=dt;
  if(moving&&G.entered&&G.doorCreakCd<=0){
    const nearDoor=doors.some(d=>Math.hypot(G.x-d.x,G.z-d.z)<1.25);
    if(nearDoor){G.doorCreakCd=7;sCreak(panTo(G.x,G.z+(G.z>0?1:-1)),.075);makeNoise(5,G.x,G.z);}
  }
  // 鏡頭：呼吸搖晃 + 行路 bob + 追逐震動
  const bob=moving?Math.abs(Math.sin(G.bobPhase))*.055:0;
  const eyeH=G.crouch?1.14:1.62;
  const sway=Math.sin(now*.00115)*.012+(moving?Math.sin(G.bobPhase)*.01:0);
  camera.position.set(G.x,eyeH+bob+sway,G.z);
  const look=new THREE.Vector3(G.x+f.x*Math.cos(G.pitch),eyeH+bob+sway+Math.sin(G.pitch),G.z+f.z*Math.cos(G.pitch));
  camera.lookAt(look);
  const chaseShake=G.chasing?.012+Math.random()*.014:0;
  camera.rotateZ(Math.sin(now*.0009)*.006+(moving?Math.sin(G.bobPhase)*.011:0)+(Math.random()-.5)*chaseShake);
  if(G.scareShakeT>0){ // jumpscare 鏡頭狂震 + FOV 衝擊
    G.scareShakeT=Math.max(0,G.scareShakeT-dt);
    const amp=Math.min(1,G.scareShakeT)*.16;
    camera.position.x+=(Math.random()-.5)*amp;
    camera.position.y+=(Math.random()-.5)*amp*.8;
    camera.rotateZ((Math.random()-.5)*amp*.9);
    camera.rotateX((Math.random()-.5)*amp*.55);
  }
  const targetFov=G.chasing?78:(running?75:72);
  if(Math.abs(camera.fov-targetFov)>.05){
    camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*5);
    camera.updateProjectionMatrix();
  }
  // flashlight follows view（主光源；其餘光弱到得輪廓）
  flash.position.set(G.x,eyeH-.24+bob,G.z);
  flashTarget.position.set(G.x+f.x*12,eyeH+Math.sin(G.pitch)*12,G.z+f.z*12);
  playerGlow.position.set(G.x,eyeH,G.z);
  const isGhost=G.role==="ghost";
  if(isGhost||!G.alive){
    flash.intensity=0;playerGlow.intensity=isGhost?2.4:1.2;
    ambientLight.intensity+=((isGhost?1.02:.68)-ambientLight.intensity)*Math.min(1,dt*3);
    hemiLight.intensity+=((isGhost?.78:.52)-hemiLight.intensity)*Math.min(1,dt*3);
    scene.fog.density+=(.02-scene.fog.density)*Math.min(1,dt*2);
    $("nightTint").style.opacity=isGhost?1:.4;
  }else{
    const outside=G.x<-30;
    const ambT=G.blackoutT>0?.035:(outside?.36:.19);
    const hemiT=G.blackoutT>0?.025:(outside?.32:.15);
    ambientLight.intensity+=(ambT-ambientLight.intensity)*Math.min(1,dt*3);
    hemiLight.intensity+=(hemiT-hemiLight.intensity)*Math.min(1,dt*3);
    const fogT=G.blackoutT>0?.04:(outside?.018:(G.chasing?.034:.029));
    scene.fog.density+=(fogT-scene.fog.density)*Math.min(1,dt*2);
    $("nightTint").style.opacity=0;
    if(G.torchOn&&G.battery>0&&!G.hidden){
      G.battery=Math.max(0,G.battery-dt*(100/95));
      let inten=115;
      if(G.battery<22)inten*=Math.random()<.28?.18:1; // dying flicker
      if(G.blackoutT>0&&Math.random()<.16)inten*=.25;
      if(G.flickerBoostT>0&&Math.random()<.4)inten*=.3;
      flash.intensity=inten;
      playerGlow.intensity=2.6;
      if(G.battery===0){toast("電筒冇電喇！快啲搵電池燈！");sWhisper();}
    }else{flash.intensity=0;playerGlow.intensity=G.hidden?1.15:.8;}
  }
  $("grain").style.opacity=G.chasing?.13:(G.blackoutT>0?.11:.075);
  $("batFill").style.width=G.battery+"%";$("batFill").className=G.battery<25?"low":"";
  $("batPct").textContent=Math.round(G.battery)+"%";
  const ot=objectiveText();
  if($("objective").textContent!==ot)$("objective").textContent=ot;
  if(G.firstMatch)$("tutHint").textContent="教學提示："+(
    G.role==="ghost"?"近身撳攻擊掣揮爪捉人，掂到唔算":
    G.hidden?"等佢行開先出櫃，唔好出聲":
    G.quest.final?"逃生門開咗，衝出去！":
    G.x<-36?"向前行，穿過校門入前院":
    G.x<-30?"入學校大門，跟任務清單搵嘢":
    !G.gateOpen&&!G.fuseHeld?"南面校務處有青色保險絲，開東翼閘":
    "房門撳互動開/閂；跑會引校長嚟，聽到笑聲匿入櫃");
  if(!G.entered&&G.x>-29.5&&G.role==="student"){
    G.entered=true;sWhisper();sCreak(0,.09);
    toast(G.mode==="solo"?"你入咗學校…走廊尾好似有人笑。":"你入咗學校，小心長臂校長！");
  }
  refreshInteractPrompt();
  $("stamFill").style.width=G.stamina+"%";

  /* --- pickups --- */
  if(G.alive&&G.role==="student"&&!G.hidden&&G.crawlT<=0&&!G.caughtFreeze){
    keyMeshes.forEach((k,i)=>{
      if(!k.taken&&Math.hypot(G.x-k.x,G.z-k.z)<1.25)collectKey(i);
    });
    batteryMeshes.forEach(b=>{
      if(!b.taken&&Math.hypot(G.x-b.x,G.z-b.z)<1.1){
        vmTouch("pickup");b.taken=true;b.group.visible=false;G.battery=Math.min(100,G.battery+55);
        sBattery();makeNoise(6,b.x,b.z);
        toast("執到電池燈，電量 +55%（玻璃聲…希望佢冇聽到）");updateHUD();
      }
    });
    medkitMeshes.forEach(b=>{
      if(!b.taken&&Math.hypot(G.x-b.x,G.z-b.z)<1.1){
        vmTouch("pickup");b.taken=true;b.group.visible=false;
        G.stamina=100;G.trapSlowT=0;G.battery=Math.min(100,G.battery+15);
        if(G.mode==="solo"&&G.day>1){G.day--;bigMsg("醫療包 · 返返第 "+G.day+" 日","#7dff9d",2200);}
        sBattery();tone(880,.3,"triangle",.13,1320);makeNoise(5,b.x,b.z);
        toast("執到醫療包：體力回滿、電量 +15%");updateHUD();
      }
    });
    if(walkieMesh&&!walkieMesh.taken&&Math.hypot(G.x-walkieMesh.x,G.z-walkieMesh.z)<1.25){
      vmTouch("pickup");walkieMesh.taken=true;walkieMesh.group.visible=false;G.hasWalkie=true;
      sBattery();noiseBurst(.3,.09,2400);makeNoise(4,walkieMesh.x,walkieMesh.z);
      toast("執到對講機。…沙沙…佢行近嗰陣，部機自己會出聲警告你。");updateHUD();
    }
    if(crowbarMesh&&!crowbarMesh.taken&&Math.hypot(G.x-crowbarMesh.x,G.z-crowbarMesh.z)<1.1){
      vmTouch("pickup");crowbarMesh.taken=true;crowbarMesh.group.visible=false;G.hasCrowbar=true;
      sBattery();makeNoise(5,crowbarMesh.x,crowbarMesh.z);
      toast("執到撬棍！電腦室有個鎖住嘅木箱，撬得開。");updateHUD();
    }
    // 最終逃生：完成任務鏈開逃生門後，東邊逃生門或者校門都走得
    const atEast=G.x>ESCAPE_EAST_X&&Math.abs(G.z)<1.3;
    const atGate=G.x<ESCAPE_GATE_X&&Math.abs(G.z)<3.2&&G.entered;
    if(G.quest.final&&(atEast||atGate)){
      if(G.mode==="mp")mpWin("students");
      else endGame(true,"成功逃走！",
        "你完成晒任務鏈：金鎖匙、彩色門、木板、士巴拿、鎚、密碼紙，喺校長揮爪之前逃出夜校，勁！","win");
    }else if(atEast&&!G.quest.final){
      if(!G.doorWarn||now-G.doorWarn>3500){G.doorWarn=now;
        toast("逃生門未解鎖，跟任務清單做：金鎖匙 "+G.keys+"/5、修電源、拆封板、逃生匙。");tone(180,.25,"square",.12);}
    }else if(atGate&&!G.quest.final){
      if(!G.doorWarn||now-G.doorWarn>3500){G.doorWarn=now;
        toast("校門鎖住咗，要去東邊逃生門完成任務鏈先走得！");tone(180,.25,"square",.12);}
    }
  }

  /* --- solo AI 長臂校長（巡邏 / 聽聲調查 / 追逐 / 搜索） --- */
  let ghostDist=999;
  if(G.mode==="solo"&&aiGhost){
    ghostDist=updateSoloGhost(dt,now);
  }
  /* --- multiplayer remotes --- */
  if(G.mode==="mp"){
    Object.values(remotes).forEach(p=>{
      const px=p.x,pz=p.z;
      p.x+=(p.tx-p.x)*Math.min(1,dt*10);p.z+=(p.tz-p.z)*Math.min(1,dt*10);
      let dy=p.tyaw-p.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
      p.yaw+=dy*Math.min(1,dt*10);
      p.av.group.position.set(p.x,0,p.z);p.av.group.rotation.y=p.yaw;
      const sp=dt>0?Math.hypot(p.x-px,p.z-pz)/dt:0;
      animateAvatar(p.av,Math.min(sp,6),dt);
      p.av.group.visible=true;
      if(p.role==="ghost"&&p.alive)ghostDist=Math.min(ghostDist,Math.hypot(G.x-p.x,G.z-p.z));
      if(G.role==="ghost"&&p.role==="student"&&p.alive)
        ghostDist=Math.min(ghostDist,Math.hypot(G.x-p.x,G.z-p.z));
      // 遠端校長揮爪：睇到動畫 + 聽到聲；我係學生又喺範圍內就俾捉到（雙邊判定，唔靠掂）
      if(p.atk&&p.atk!==p.lastAtk){
        p.lastAtk=p.atk;
        playAvatarAttack(p.av); // 遠端校長揮爪動畫
        const d=Math.hypot(G.x-p.x,G.z-p.z);
        if(d<16)noiseBurst(.22,.16,1800,panTo(p.x,p.z),"bandpass");
        if(G.role==="student"&&G.alive&&p.role==="ghost"&&d<1.95&&hasLOS(p.x,p.z,G.x,G.z)
          &&!G.hidden&&G.crawlT<=0)onCaught();
      }
    });
    // 多人追逐感：校長玩家近到咁上下就起追逐音樂 + 偵測眼
    if(G.alive&&ghostDist<9){
      G.detection=Math.max(0,Math.min(1,1.15-ghostDist/9));
      G.chasing=ghostDist<6.5;
    }else{G.detection=Math.max(0,G.detection-dt*.5);G.chasing=false;}
    syncTimer-=dt;
    if(syncTimer<=0){syncTimer=1/12;mpSyncSelf();}
  }
  /* --- heartbeat / danger vignette / 偵測眼 / 追逐音樂 --- */
  const danger=G.role==="student"&&G.alive?Math.max(0,1-ghostDist/12):0;
  if(danger>0){
    $("vignette").style.opacity=danger*(.62+Math.sin(now*.013)*.38);
    G.heartTimer-=dt;
    if(G.heartTimer<=0){
      sHeart(danger);
      G.heartTimer=Math.max(.34,1.18-danger*.82); // 越近跳得越快
    }
  }else $("vignette").style.opacity=G.chasing?.35:0;
  const detectEl=$("detectWrap");
  if(G.role==="student"&&G.alive&&(G.detection>.04||G.chasing)){
    detectEl.style.opacity=1;
    $("detectFill").style.width=Math.round(Math.min(1,G.detection)*100)+"%";
    detectEl.querySelector(".eye").textContent=G.chasing?"佢 追 緊 你 ！":"佢 望 緊 你";
  }else detectEl.style.opacity=0;
  if(G.chasing&&G.alive&&!G.caughtFreeze){
    startChaseAudio();
    updateChaseAudio(dt,Math.max(.25,Math.min(1,1.15-ghostDist/11)));
  }else stopChaseAudio();

  /* --- random scare events --- */
  if(G.entered&&G.alive&&!G.caughtFreeze){
    G.eventTimer-=dt;
    if(G.eventTimer<=0){
      G.eventTimer=G.chasing?16+Math.random()*10:15+Math.random()*17;
      const roll=Math.random();
      if(roll<.2&&!G.chasing)triggerBlackout(4+Math.random()*3);
      else if(roll<.42&&!G.chasing)spawnStareFigure();
      else if(roll<.58){
        const pan=Math.random()*1.6-.8;
        sSlam(pan,.16);toast("砰！遠處有儲物櫃門自己閂埋…");
        setTimeout(()=>sCreak(pan,.06),700);
      }
      else if(roll<.74){
        sWhisper();
        // 遠處腳步聲由左行到右
        for(let i=0;i<4;i++)setTimeout(()=>sStep(.055,-.8+i*.53,true),i*430);
      }
      else if(roll<.88){
        sGiggle(Math.random()*1.6-.8,.07);
        toast("邊度傳嚟笑聲…？");
      }
      else{
        const t=toySpots[Math.floor(Math.random()*toySpots.length)];
        if(t){sToy(panTo(t.x,t.z));toast("遠處有玩具唧咗一聲，自己郁嘅。");}
        sCreak(Math.random()*1.4-.7,.07);
      }
    }
  }

  updateViewmodel(dt,now,moving,running);
  renderFrame();
}
function spawnShadow(){spawnStareFigure();}
function collectKey(i){
  if(G.keysTaken[i])return;
  vmTouch("pickup");
  G.keysTaken[i]=true;keyMeshes[i].taken=true;keyMeshes[i].group.visible=false;keyMeshes[i].light.visible=false;
  G.keys++;addCoins(20);G.earned+=20;sPickup();
  noiseBurst(.4,.09,3400); // 鎖匙叮噹聲
  makeNoise(9.5,keyMeshes[i].x,keyMeshes[i].z);
  bigMsg("拎到鎖匙 "+G.keys+" / 5  (+20)","#ffd76a",1900);
  if(G.keys>=5)toast("金鎖匙齊晒！仲要修電源、拆封板、拎逃生匙開最終逃生門！");
  else toast("鎖匙叮噹聲…校長可能聽到，快啲離開呢間房。");
  updateHUD();
  if(G.mode==="mp")mpCollectKey(i);
}
