/* 夜校 Night School v7 — v6 script#5「Firebase（Auth + 雲端存檔 + 多人）」（v6 第 4526–4821 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= Firebase（Auth + 雲端存檔 + 多人） ================= */
let db=null,roomRef=null,playersRef=null,stateRef=null,fbLoadPromise=null,fbConnected=false;
function loadScript(src){return new Promise((res,rej)=>{
  const s=document.createElement("script");s.src=src;
  const t=setTimeout(()=>rej(new Error("timeout")),9000);
  s.onload=()=>{clearTimeout(t);res();};
  s.onerror=()=>{clearTimeout(t);rej(new Error("load failed"));};
  document.head.appendChild(s);
});}
function setFbStatus(){
  const el=$("fbStatus");if(!el)return;
  el.innerHTML=fbConnected
    ?"🟢 <b>Firebase 已連線</b>：雲端存檔同步緊，可以建立房間同朋友即時連線玩。"
    :"🟡 <b>Firebase 未連線</b>：而家用本機模式（單人照玩、存檔喺呢部機）。學校網絡可能擋咗 Firebase，返到有網會自動同步。";
}
function ensureFirebase(opts){
  opts=opts||{};
  if(db)return Promise.resolve(true);
  if(!FB_READY)return Promise.resolve(false);
  if(fbLoadPromise)return fbLoadPromise;
  fbLoadPromise=(async()=>{
    try{
      if(typeof firebase==="undefined"){
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js");
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js");
      }
      if(!firebase.apps.length)firebase.initializeApp(FIREBASE_CONFIG);
      db=firebase.database();
      db.ref(".info/connected").on("value",snap=>{
        fbConnected=!!snap.val();setFbStatus();
        if(fbConnected&&currentAccount&&currentAccount.uid)cloudSaveNow();
      });
      return true;
    }catch(e){
      fbLoadPromise=null;fbConnected=false;setFbStatus();
      if(!opts.quiet)toast("連唔到 Firebase（學校網絡可能擋咗），而家用本機模式。");
      return false;
    }
  })();
  return fbLoadPromise;
}
function myPlayerData(){
  return {name:G.name,x:G.x,z:G.z,yaw:G.yaw,role:G.role,alive:G.alive,skin:save.skin,host:G.isHost,
    ready:!!G.ready,atk:G.lastAtk||0,ts:Date.now()};
}
function mpSyncSelf(force){
  if(G.mode!=="mp"||!playersRef)return;
  if(G.role==="ghost"&&G.attackSwingT>0)G.lastAtk=Date.now();
  playersRef.child(G.myId).update({x:+G.x.toFixed(2),z:+G.z.toFixed(2),yaw:+G.yaw.toFixed(3),
    alive:G.alive,role:G.role,skin:save.skin,ready:!!G.ready,atk:G.lastAtk||0,ts:Date.now()});
}
function mpSyncDoor(door){
  if(G.mode!=="mp"||!stateRef)return;
  stateRef.child("doors/"+door.id).set({open:door.open,locked:door.locked});
}
function mpSyncItem(it){
  if(G.mode!=="mp"||!stateRef)return;
  stateRef.child("items/"+it.kind).set({state:it.state,x:+it.x.toFixed(2),z:+it.z.toFixed(2),carrier:it.carrier||""});
}
function mpCollectKey(i){
  if(!stateRef)return;
  stateRef.child("keysTaken/"+i).set(true);
  stateRef.child("keysCount").transaction(v=>(v||0)+1);
}
function mpTakeFuse(){if(stateRef)stateRef.update({fuseTaken:true});}
function mpOpenGate(){if(stateRef)stateRef.update({gateOpen:true,fuseTaken:true});}
function mpCatch(id){if(playersRef)playersRef.child(id).update({alive:false});}
function mpWin(winner){if(stateRef)stateRef.update({phase:"ended",winner:winner});}

async function joinRoom(create){
  audio();
  G.name=($("nameIn").value.trim()||"學生");save.name=G.name;persist();
  let code=$("roomIn").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(!code){code=randomCode();$("roomIn").value=code;}
  toast("連接緊 Firebase…");
  if(!(await ensureFirebase())){
    toast("連唔到 Firebase，多人模式用唔到 — 而家玩住單人模式先！");
    setTimeout(()=>startSolo(true),600);
    return;
  }
  if(!firebase.auth().currentUser){
    toast("多人模式要先用 Firebase 帳戶登入（而家係本機帳戶）。登出再用雲端帳戶登入，或者玩住單人先。");
    return;
  }
  G.room=code;G.mode="mp";G.isHost=!!create;G.role="student";G.alive=true;G.ready=!!create;
  G.x=-52.5;G.z=0;G.yaw=-Math.PI/2;
  bots.forEach(b=>disposeAvatar(b.av));bots.length=0;
  roomRef=db.ref("rooms/"+code);
  playersRef=roomRef.child("players");
  stateRef=roomRef.child("state");
  try{
    if(create){
      await roomRef.set({state:{phase:"lobby",keysCount:0,keysTaken:[false,false,false,false,false],winner:"",ghostId:"",fuseTaken:false,gateOpen:false},players:{}});
    }else{
      const snap=await roomRef.once("value");
      if(!snap.exists()){toast("搵唔到房間 "+code+"，叫朋友先建立房間，或者你自己開一間。");G.mode="menu";return;}
      if(snap.child("state/phase").val()==="playing"){toast("呢間房已經開咗局，等佢哋玩完或者開新房。");G.mode="menu";return;}
      const count=Object.keys(snap.child("players").val()||{}).length;
      if(count>=12){toast("房間滿咗（12/12），等下一局或者開新房。");G.mode="menu";return;}
    }
    const meRef=playersRef.child(G.myId);
    await meRef.set(myPlayerData());
  }catch(e){
    G.mode="menu";
    toast("入唔到房間（"+((e&&e.code)||"連線問題")+"）。如果係權限問題，要喺 Firebase Console 設定 Realtime Database 規則：rooms 只限已登入用戶。");
    return;
  }
  const meRef=playersRef.child(G.myId);
  meRef.onDisconnect().remove();
  $("lobbyCode").textContent=code;
  showScr("lobbyScr");
  $("btnStart").classList.toggle("hidden",!create);
  $("bossCountSel").classList.toggle("hidden",!create);
  $("lobbyWait").classList.toggle("hidden",!!create);
  $("btnReady").textContent=G.ready?"取消準備":"準備 Ready";
  listenRoom();
}
let roomListenersOn=false;
function listenRoom(){
  if(roomListenersOn)return;roomListenersOn=true;
  playersRef.on("value",snap=>{
    const players=snap.val()||{};
    // lobby list
    const ul=$("lobbyList");ul.innerHTML="";
    $("lobbyCount").textContent=Object.keys(players).length+" / 12";
    Object.entries(players).forEach(([id,p])=>{
      const li=document.createElement("li");
      li.innerHTML="<span>"+(p.ready?"✅ ":"⏳ ")+escapeHtml(p.name)+(id===G.myId?"（你）":"")
        +"</span><span class='tag'>"+(p.host?"房主":"玩家")+" · "+skinOf(p.skin).name+(p.ready?" · Ready":"")+"</span>";
      ul.appendChild(li);
    });
    // remotes sync
    Object.keys(remotes).forEach(id=>{if(!players[id]){disposeAvatar(remotes[id].av);delete remotes[id];}});
    Object.entries(players).forEach(([id,p])=>{
      if(id===G.myId){
        if(G.playing&&p.alive===false&&G.alive&&G.role==="student")onCaught();
        return;
      }
      if(!remotes[id]){
        remotes[id]={id:id,av:makeAvatar(p.skin,p.role==="ghost",p.name),x:p.x||0,z:p.z||0,tx:p.x||0,tz:p.z||0,yaw:p.yaw||0,tyaw:p.yaw||0,name:p.name,role:p.role,alive:p.alive!==false,skin:p.skin};
        remotes[id].av.group.visible=G.playing;
      }
      const r=remotes[id];
      r.tx=p.x;r.tz=p.z;r.tyaw=p.yaw;r.name=p.name;r.atk=p.atk||0;
      if(r.role!==p.role||r.skin!==p.skin){
        disposeAvatar(r.av);r.av=makeAvatar(p.skin,p.role==="ghost",p.name);r.role=p.role;r.skin=p.skin;
        r.av.group.position.set(r.x,0,r.z);
      }
      r.alive=p.alive!==false;
    });
    updatePlayerList();
    // ghost win check (host decides)
    if(G.playing&&G.isHost&&!G.ended){
      const all=Object.values(players);
      const students=all.filter(p=>p.role==="student");
      if(students.length&&students.every(p=>p.alive===false))mpWin("ghost");
    }
  });
  stateRef.on("value",snap=>{
    const st=snap.val();if(!st)return;
    if(st.phase==="playing"&&!G.playing&&!G.ended)startMpRound(st);
    if(st.phase==="playing"&&G.playing){
      // sync keys
      const taken=st.keysTaken||[];
      taken.forEach((t,i)=>{
        if(t&&!G.keysTaken[i]){
          G.keysTaken[i]=true;keyMeshes[i].taken=true;keyMeshes[i].group.visible=false;keyMeshes[i].light.visible=false;
        }
      });
      const cnt=typeof st.keysCount==="number"?st.keysCount:taken.filter(Boolean).length;
      if(cnt!==G.keys){G.keys=cnt;updateHUD();if(G.keys>=5)toast("金鎖匙齊晒！仲要完成逃生門任務鏈！");}
      if(st.fuseTaken&&!G.fuseTaken){
        G.fuseTaken=true;
        if(fuseMesh)fuseMesh.visible=false;
        if(fuseGlow)fuseGlow.visible=false;
      }
      if(st.gateOpen&&!G.gateOpen)openGate(true);
      if(st.endsAt)G.endsAt=st.endsAt;
      if(st.quest)applyQuestState(st.quest);
      if(st.doors){
        Object.entries(st.doors).forEach(([id,ds])=>{
          const door=doors[Number(id)];if(!door||!ds)return;
          door.locked=!!ds.locked;
          if(door.open!==!!ds.open)setDoor(door,!!ds.open,{fromSync:true});
        });
        updateQuestHUD();
      }
      if(st.items){
        Object.entries(st.items).forEach(([kind,is])=>{
          const it=questItems.find(i=>i.kind===kind);if(!it||!is)return;
          if(G.carry===it&&is.state==="carried"&&is.carrier===G.myId)return;
          it.state=is.state;it.x=is.x;it.z=is.z;it.carrier=is.carrier||null;
          it.group.position.set(it.x,.55,it.z);
          it.group.visible=it.state==="world";
          if(G.carry===it&&it.state!=="carried"){G.carry=null;updateQuestHUD();}
        });
      }
    }
    if(st.phase==="ended"&&!G.ended){
      const ghostWon=st.winner==="ghost"||st.winner==="ghost-timeout";
      const iWon=(ghostWon&&G.role==="ghost")||(!ghostWon&&G.role==="student"&&G.alive);
      jumpscareIfCaughtThen(()=>{
        endGame(iWon,
          st.winner==="ghost-timeout"?(G.role==="ghost"?"時間到，你贏咗！":"時間到，逃唔切…")
            :ghostWon?(G.role==="ghost"?"你捉晒所有人！":"校長捉晒所有學生…")
            :(G.role==="student"?"成功逃走！":"學生逃走咗…"),
          ghostWon?"夜校再次回復寂靜。撳「再玩一局」返大堂再嚟。":"逃生門打開，晨光照入嚟，你哋自由喇！",
          ghostWon?"ghost":"win");
      });
    }
    if(st.phase==="lobby"&&G.ended){
      G.ended=false;G.playing=false;G.alive=true;G.spectate=false;G.ready=G.isHost;
      $("btnReady").textContent=G.ready?"取消準備":"準備 Ready";
      resetWorld();
      $("hud").classList.add("hidden");showScr("lobbyScr");
      Object.values(remotes).forEach(r=>r.av.group.visible=false);
      mpSyncSelf(true);
    }
  });
}
function jumpscareIfCaughtThen(fn){fn();}
function startMpRound(st){
  audio();startAmbient();
  resetWorld();
  if(st.itemPos)randomizeQuestItems(st.itemPos);
  const ghostIds=st.ghostIds||(st.ghostId?[st.ghostId]:[]);
  G.role=ghostIds.includes(G.myId)?"ghost":"student";
  G.endsAt=st.endsAt||(Date.now()+10*60000);
  if(G.role==="ghost"){
    const spots=[[62,0],[48,10],[36,-14]];
    const s=spots[ghostIds.indexOf(G.myId)%spots.length];
    G.x=s[0];G.z=s[1];G.yaw=Math.PI/2;G.entered=true;
  }else{
    const spots=[[-52.5,0],[-52.5,-2.4],[-52.5,2.4],[-50.5,-3.6],[-50.5,3.6],[-54,-1.2],[-54,1.2],
      [-49,-1.8],[-49,1.8],[-53.5,-4],[-53.5,4]];
    const s=spots[Math.floor(Math.random()*spots.length)];
    G.x=s[0];G.z=s[1];G.yaw=-Math.PI/2;
  }
  if(aiGhost){disposeAvatar(aiGhost.av);aiGhost=null;}
  bots.forEach(b=>disposeAvatar(b.av));bots.length=0;
  mpSyncSelf(true);
  beginPlay();
  if(G.role==="ghost"){
    bigMsg("你係長臂校長","#ff7b7b",2800);
    toast("近身撳「攻擊」掣（電腦 F / 輕撳畫面）揮爪捉人，掂到唔算。鎖門可以撞開，閂住嘅門要推。限時 10 分鐘捉晒佢哋！");
  }else{
    bigMsg("你喺校門口…","#ffd76a",2800);
    toast("合作跟任務清單解鎖逃生門，限時 10 分鐘。房門閂住可以拖慢校長，俾捉到會觀戰。");
  }
  updatePlayerList();
}
let hostForceStartAt=0;
async function hostStart(){
  if(!G.isHost||!playersRef)return;
  const snap=await playersRef.once("value");
  const players=snap.val()||{};
  const ids=Object.keys(players);
  if(ids.length<2){toast("至少要 2 個玩家先開到局，叫朋友入房啦！");return;}
  const notReady=ids.filter(id=>id!==G.myId&&!players[id].ready);
  if(notReady.length&&Date.now()-hostForceStartAt>3500){
    hostForceStartAt=Date.now();
    toast("仲有 "+notReady.length+" 人未準備。再撳一次開始就強制開局。");
    return;
  }
  const sel=$("bossCountSel").value;
  const bossCount=sel==="auto"?(ids.length>=8?2:1):Math.min(Number(sel),ids.length-1);
  const shuffled=ids.slice().sort(()=>Math.random()-.5);
  const ghostIds=shuffled.slice(0,bossCount);
  randomizeQuestItems();
  const updates={};
  ids.forEach(id=>{
    updates["players/"+id+"/role"]=ghostIds.includes(id)?"ghost":"student";
    updates["players/"+id+"/alive"]=true;
    updates["players/"+id+"/ready"]=false;
  });
  updates["state"]={phase:"playing",keysCount:0,keysTaken:[false,false,false,false,false],winner:"",
    ghostId:ghostIds[0],ghostIds:ghostIds,fuseTaken:false,gateOpen:false,startedAt:Date.now(),
    endsAt:Date.now()+10*60000,itemPos:questItemPositions(),
    quest:{power:false,boards:false,plank:false,safe:false,final:false},doors:{},items:{}};
  await roomRef.update(updates);
}
function leaveRoom(){
  if(playersRef)playersRef.child(G.myId).remove();
  if(roomRef)roomRef.off();
  if(playersRef)playersRef.off();
  if(stateRef)stateRef.off();
  roomListenersOn=false;db=db; // keep firebase app for rejoin
  Object.values(remotes).forEach(r=>disposeAvatar(r.av));
  Object.keys(remotes).forEach(k=>delete remotes[k]);
  G.mode="menu";G.playing=false;G.ended=false;G.ready=false;G.endsAt=0;
  $("hud").classList.add("hidden");showScr("menuScr");
}
function randomCode(){const c="ABCDEFGHJKMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<4;i++)s+=c[Math.floor(Math.random()*c.length)];return s;}
