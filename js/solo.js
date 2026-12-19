/* 夜校 Night School v7 — v6 script#4「開局 / 結束」+「AI 隊友」+ startSolo / jumpscare / onCaught（v6 第 3048–3295 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 開局 / 結束 ================= */
function resetWorld(){
  G.keys=0;G.keysTaken=[false,false,false,false,false];G.battery=100;G.torchOn=true;G.stamina=100;
  G.alive=true;G.ended=false;G.earned=0;G.caughtRewarded=false;G.pitch=0;G.eventTimer=16+Math.random()*14;
  G.entered=false;G.firstMatch=!save.playedOnce;
  G.day=1;G.caughtFreeze=false;G.hidden=false;G.hideSpot=null;G.seenHide=false;G.crouch=false;
  G.detection=0;G.chasing=false;G.fuseHeld=false;G.fuseTaken=false;G.gateOpen=false;G.gateAnimT=0;
  G.blackoutT=0;G.trapSlowT=0;G.crawlT=0;G.crawlDest=null;G.flickerBoostT=0;
  G.quest={power:false,boards:false,plank:false,safe:false,final:false};
  G.carry=null;G.attackCd=0;G.attackSwingT=0;G.endsAt=0;G.spectate=false;
  doors.forEach(d=>{
    d.open=false;d.open01=0;d.locked=!!d.lock;d.ghostTimer=0;
    d.leaves.forEach(l=>l.pivot.rotation.y=0);
    d.collider.disabled=false;
  });
  if(boardsMesh)boardsMesh.visible=true;
  if(boardsCollider)boardsCollider.disabled=false;
  if(gapCollider)gapCollider.disabled=false;
  if(plankBridge)plankBridge.visible=false;
  randomizeQuestItems();
  keyMeshes.forEach(k=>{k.taken=false;k.group.visible=true;k.light.visible=true;});
  batteryMeshes.forEach(b=>{b.taken=false;b.group.visible=true;});
  medkitMeshes.forEach(b=>{b.taken=false;b.group.visible=true;});
  if(crowbarMesh){crowbarMesh.taken=false;crowbarMesh.group.visible=true;}
  if(crateMesh){crateMesh.opened=false;crateMesh.group.rotation.set(0,.25,0);crateMesh.group.position.y=0;}
  G.hasCrowbar=false;
  if(walkieMesh){walkieMesh.taken=false;walkieMesh.group.visible=true;}
  G.hasWalkie=false;walkieT=3;
  if(fuseMesh)fuseMesh.visible=true;
  if(fuseGlow)fuseGlow.visible=true;
  gateMeshes.forEach(g=>{g.position.y=0;g.visible=true;});
  if(gateCollider)gateCollider.disabled=false;
  trapMeshes.forEach(t=>{t.sprung=false;t.resetT=0;t.anim=0;
    t.jaws.forEach(j=>j.pivot.rotation.x=j.side*1.18);});
  statueState={x:-26.5,z:0,moveT:2.4,cooldown:0,seenT:0};
  if(statueAvatar){statueAvatar.group.position.set(-26.5,.42,0);
    statueAvatar.group.rotation.y=Math.PI/2;statueAvatar.group.visible=false;}
  if(shadowFigure){disposeAvatar(shadowFigure);shadowFigure=null;}
  $("vignette").style.opacity=0;
  $("hideSlats").classList.remove("on");
  $("crawlOverlay").classList.remove("on");
  $("detectWrap").style.opacity=0;
  stopChaseAudio();
}
/* ================= AI 隊友（單人 Piggy 氣氛：幫手搵鎖匙、會俾校長捉） ================= */
function setupBots(){
  bots.forEach(b=>disposeAvatar(b.av));bots.length=0;
  if(save.bots===false)return;
  [["阿明","student",-52.5,-2.4],["小芬","clown",-52.5,2.4]].forEach(def=>{
    const av=makeAvatar(def[1],false,def[0]);
    av.group.position.set(def[2],0,def[3]);av.group.visible=false;
    bots.push({name:def[0],av:av,x:def[2],z:def[3],yaw:-Math.PI/2,alive:true,
      path:[],pathI:0,repath:Math.random()*.5,targetKey:-1,state:"seek",stateT:0,stepT:0});
  });
}
function botAccessibleKey(i){
  if(G.keysTaken[i])return false;
  if(i===3&&!G.quest.plank)return false; // 禮堂缺口後
  if(i===4&&doors.some(d=>d.lock==="red"&&d.locked))return false; // 校長室紅門
  if(i>=3&&!G.gateOpen)return false; // 新翼要先開閘
  return true;
}
function updateBots(dt){
  bots.forEach(b=>{
    b.av.group.visible=G.playing&&G.mode==="solo";
    if(!G.playing||G.mode!=="solo"||!b.alive||G.caughtFreeze)return;
    const gh=aiGhost;
    const ghostDist=gh&&gh.active?Math.hypot(gh.x-b.x,gh.z-b.z):999;
    let tx=null,tz=null,speed=3.35;
    if(!G.entered){
      // 未入校之前隊友跟住你，唔會自己衝入去拎晒鎖匙
      tx=G.x;tz=G.z;
      if(Math.hypot(tx-b.x,tz-b.z)<2.8)tx=null;
    }else if(ghostDist<7.5){
      // 逃跑：去最近匿櫃位方向，跑快啲
      let best=null,bd=1e9;
      hideSpots.forEach(s=>{const d=Math.hypot(s.exitX-b.x,s.exitZ-b.z);if(d<bd){bd=d;best=s;}});
      if(best){tx=best.exitX;tz=best.exitZ;}
      speed=4.55;b.state="flee";
    }else{
      b.state="seek";
      if(b.targetKey<0||!botAccessibleKey(b.targetKey)){
        b.targetKey=-1;let bd=1e9;
        KEY_POS.forEach((p,i)=>{
          if(!botAccessibleKey(i))return;
          if(bots.some(o=>o!==b&&o.alive&&o.targetKey===i))return;
          const d=Math.hypot(p[0]-b.x,p[1]-b.z);if(d<bd){bd=d;b.targetKey=i;}
        });
      }
      if(b.targetKey>=0){
        tx=KEY_POS[b.targetKey][0];tz=KEY_POS[b.targetKey][1];
        if(Math.hypot(tx-b.x,tz-b.z)<1.2){
          collectKey(b.targetKey);
          toast(b.name+" 拎到一條金鎖匙！（"+G.keys+"/5）");
          b.targetKey=-1;tx=null;
        }
      }else{
        // 冇鎖匙可拎就跟住玩家
        tx=G.x;tz=G.z;
        if(Math.hypot(tx-b.x,tz-b.z)<2.6)tx=null;
      }
    }
    if(tx==null){animateAvatar(b.av,0,dt);b.av.group.position.set(b.x,0,b.z);return;}
    // 開沿途嘅門（鎖門開唔到就等/繞路）
    doors.forEach(d=>{
      if(!d.open&&!d.locked&&Math.hypot(d.x-b.x,d.z-b.z)<1.45)setDoor(d,true);
    });
    b.repath-=dt;
    if(b.repath<=0){b.path=findPath(b.x,b.z,tx,tz);b.pathI=1;b.repath=.8;}
    let wx=tx,wz=tz;
    if(b.path&&b.pathI<b.path.length){
      wx=b.path[b.pathI].x;wz=b.path[b.pathI].z;
      if(Math.hypot(b.x-wx,b.z-wz)<.55)b.pathI++;
    }
    const d=Math.hypot(wx-b.x,wz-b.z);
    if(d>.05){
      moveEntity(b,(wx-b.x)/d*speed*dt,(wz-b.z)/d*speed*dt,.36);
      b.yaw=Math.atan2(-(wx-b.x),-(wz-b.z));
    }
    b.av.group.position.set(b.x,0,b.z);b.av.group.rotation.y=b.yaw;
    animateAvatar(b.av,speed,dt);
  });
}
function setupSolo(){
  audio();startAmbient();
  G.mode="solo";G.role="student";G.name=($("nameIn").value.trim()||"學生");
  save.name=G.name;persist();
  resetWorld();
  G.x=-52.5;G.z=0;G.yaw=-Math.PI/2;G.pendingPlay=true;
  if(aiGhost)disposeAvatar(aiGhost.av);
  // 校長一開始就喺西翼走廊東端巡邏（之前 spawn 喺東翼，閘未開成局都見唔到佢郁）
  aiGhost={av:makeAvatar("ghost",true,"長臂校長"),x:11,z:0,yaw:Math.PI/2,path:[],pathI:0,repath:0,
    active:false,delay:1.5,state:"dormant",stateT:0,detect:0,loseT:0,
    targetX:11,targetZ:0,lastSeenX:11,lastSeenZ:0,stepT:0,giggleT:9,hearT:0,
    atkCd:0,atkWindup:0,stuckT:0,lastX:11,lastZ:0,stuckCount:0};
  aiGhost.av.group.position.set(11,0,0);
  aiGhost.av.group.visible=false;
  setupBots();
  ["menuScr","shopScr","tutScr","lobbyScr","endScr"].forEach(id=>$(id).classList.add("hidden"));
  $("hud").classList.add("hidden");
}
function startSolo(withCine){
  setupSolo();
  const after=()=>{if(!save.tutDone)startTutorial(()=>beginPlay());else beginPlay();};
  if(withCine)startCine(after);else after();
}
function beginPlay(){
  G.playing=true;G.pendingPlay=false;G.startTime=performance.now();
  ["menuScr","shopScr","tutScr","lobbyScr","endScr"].forEach(id=>$(id).classList.add("hidden"));
  $("cine").classList.add("hidden");
  $("hud").classList.remove("hidden");
  $("tutHint").classList.toggle("hidden",!G.firstMatch);
  flash.color.setHex(torchOf(save.torch).color);
  updateHUD();updatePlayerList();
  if(statueAvatar)statueAvatar.group.visible=G.role==="student";
  $("timerBox").style.display=G.mode==="mp"?"block":"none";
  if(G.mode==="solo"){
    bigMsg("第 1 日 · 你喺校門口…","#ffd76a",2600);
    toast("跟左邊任務清單：金鎖匙、彩色匙、工具、密碼紙，逐步解開逃生門。房門要撳互動開/閂，閂門可以拖慢校長！");
  }
}
function endGame(won,title,desc,emoji){
  if(G.ended)return;G.ended=true;G.playing=false;G.pendingPlay=false;
  G.chasing=false;stopChaseAudio();
  $("hideSlats").classList.remove("on");$("crawlOverlay").classList.remove("on");
  $("interactPrompt").classList.add("hidden");$("detectWrap").style.opacity=0;
  if(statueAvatar)statueAvatar.group.visible=false;
  save.playedOnce=true;persist();$("tutHint").classList.add("hidden");
  if(won){addCoins(100);G.earned+=100;sWin();}
  const thumb=(G.role==="ghost"||!won?(thumbs.principal||thumbs.ghost):thumbs[skinOf(save.skin).model])||thumbs.principal||thumbs.ghost;
  if(thumb)$("endImg").src=thumb;
  $("endTitle").textContent=title;$("endDesc").textContent=desc;
  $("endEarn").textContent=G.earned>0?("今局賺咗 +"+G.earned+" 金幣（而家有 "+save.coins+"）"):"";
  $("hud").classList.add("hidden");
  $("endScr").classList.remove("hidden");
  refreshCoins();
}
function jumpscare(then){
  stopChaseAudio();
  // 尖叫 + 不協和 sting + 低頻轟鳴（有 compressor 壓住，嚇人但唔爆音）
  sScream();sStinger();
  tone(46,1.15,"sine",.5,28);noiseBurst(.5,.34,320,null,"lowpass");
  tone(1244,.5,"sawtooth",.14,311,null,.06);tone(932,.55,"square",.1,233,null,.12);
  const s=$("scare");
  const hasScareImg=!!$("scareImg").getAttribute("src"); // 有校長大頭 render 就用真模型頭，冇先用 SVG 後備
  $("scareImg").classList.toggle("hidden",!hasScareImg);
  $("scareSvg").classList.toggle("hidden",hasScareImg);
  s.classList.remove("show","blackout");void s.offsetWidth; // 重播動畫
  s.classList.add("show");
  G.scareShakeT=1.3; // 鏡頭狂震（step 入面處理）
  if(navigator.vibrate)navigator.vibrate([200,40,300,40,420]);
  setTimeout(()=>{ // 黑屏 + 耳邊耳語
    s.classList.add("blackout");
    sWhisper(-.55,.14);sGiggle(.45,.09);
    tone(65,1.1,"sine",.3,38,null,.08);
  },1300);
  setTimeout(()=>{
    s.classList.remove("show","blackout");G.scareShakeT=0;
    if(then)then();
  },2050);
}
function onCaught(){
  if(!G.alive||G.ended||G.caughtFreeze)return;
  G.caughtFreeze=true;G.chasing=false;G.detection=1;
  if(G.carry)dropCarried(G.x,G.z); // 俾捉到會跌低拎住嘅嘢，朋友可以執返
  if(G.mode!=="solo"){G.alive=false;G.spectate=true;if(G.mode==="mp")mpSyncSelf(true);}
  if(!G.caughtRewarded){G.caughtRewarded=true;addCoins(10);G.earned+=10;}
  updateHUD();
  jumpscare(()=>{
    G.caughtFreeze=false;
    if(G.mode==="solo"){
      if(G.day<G.maxDays){
        G.day++;respawnAtGate();
        bigMsg("第 "+G.day+" 日","#ff7b7b",2600);
        toast("長臂校長捉到你，拖返你去校門口。鎖匙保留，仲有 "+(G.maxDays-G.day+1)+" 日機會。");
      }else{
        G.alive=false;
        endGame(false,"三日都俾校長捉到…",
          "你拎到 "+G.keys+" 條鎖匙。記住：跑會引佢嚟，蹲低靜行；聽到笑聲匿入櫃；唔好踩捕獸夾；雕像要望實佢。",
          "ghost");
      }
    }else toast("校長揮爪捉到你！而家係觀戰模式，飛住睇朋友逃生…");
  });
}
function respawnAtGate(){
  G.alive=true;G.x=-52.5;G.z=0;G.yaw=-Math.PI/2;G.pitch=0;
  G.battery=Math.max(G.battery,65);G.torchOn=true;G.stamina=100;
  G.hidden=false;G.hideSpot=null;G.seenHide=false;G.crouch=false;
  G.detection=0;G.chasing=false;G.blackoutT=0;G.trapSlowT=0;G.crawlT=0;G.entered=false;
  $("hideSlats").classList.remove("on");$("crawlOverlay").classList.remove("on");
  trapMeshes.forEach(t=>{t.sprung=false;t.resetT=0;t.anim=0;
    t.jaws.forEach(j=>j.pivot.rotation.x=j.side*1.18);});
  statueState={x:-26.5,z:0,moveT:2.4,cooldown:6,seenT:0};
  if(statueAvatar){statueAvatar.group.position.set(-26.5,.42,0);
    statueAvatar.group.rotation.y=Math.PI/2;statueAvatar.group.visible=true;}
  if(aiGhost){
    aiGhost.x=11;aiGhost.z=0;aiGhost.state="patrol";aiGhost.detect=0;aiGhost.active=true;
    aiGhost.path=[];aiGhost.repath=0;aiGhost.targetX=11;aiGhost.targetZ=0;aiGhost.stuckCount=0;
    aiGhost.atkCd=0;aiGhost.atkWindup=0;pickPatrolPoint();
    aiGhost.av.group.position.set(11,0,0);
  }
  bots.forEach((b,i)=>{
    b.alive=true;b.x=-52.5;b.z=i===0?-2.4:2.4;b.targetKey=-1;b.path=[];b.repath=0;
    b.av.group.position.set(b.x,0,b.z);b.av.group.visible=true;
  });
  updateHUD();updatePlayerList();
}
