/* 夜校 Night School v7 — v6 script#5「主選單接線」init()（v6 第 5028–5091 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 主選單接線 ================= */
function init(){
  buildSchool();
  refreshShowcase();
  loadModels();
  bindLook(document.body);
  bindJoystick();
  if(save.name)$("nameIn").value=save.name;
  $("roomIn").value=randomCode();
  refreshCoins();renderShop();updateMenuPreview();
  initAuth();
  setFbStatus();
  ensureFirebase({quiet:true}); // 背景載入 Firebase + 連線狀態，唔阻住入遊戲
  $("btnSolo").onclick=()=>{leaveRoomSilent();startSolo(true);};
  const botsBtn=$("btnBotsToggle");
  const renderBotsBtn=()=>{botsBtn.textContent=save.bots===false
    ?"AI 隊友：關（自己一個入校）":"AI 隊友：開（2 個同學一齊搵鎖匙）";};
  renderBotsBtn();
  botsBtn.onclick=()=>{save.bots=save.bots===false?true:false;persist();renderBotsBtn();audio();tone(700,.08,"sine",.1);};
  $("btnCreate").onclick=()=>joinRoom(true);
  $("btnJoin").onclick=()=>joinRoom(false);
  $("btnDice").onclick=()=>{$("roomIn").value=randomCode();audio();tone(700,.08,"sine",.1);};
  $("btnShop").onclick=()=>{audio();queueAllThumbs();renderShop();showScr("shopScr");};
  $("btnHeroShop").onclick=()=>{audio();queueAllThumbs();renderShop();showScr("shopScr");};
  $("btnHow").onclick=()=>{audio();startTutorial(null);};
  $("btnCine").onclick=()=>{audio();startCine(null);};
  $("btnShopBack").onclick=()=>showScr(G.ended?"endScr":"menuScr");
  $("btnSkipCine").onclick=()=>endCine();
  $("btnTutNext").onclick=()=>{audio();tone(700,.07,"sine",.08);
    if(tutStep>=tutSteps().length-1)finishTutorial();else{tutStep++;renderTut();}};
  $("btnTutBack").onclick=()=>{if(tutStep>0){tutStep--;renderTut();}};
  $("btnTutSkip").onclick=()=>finishTutorial();
  addEventListener("keydown",e=>{
    if(e.key==="Escape"&&cineActive)endCine();
    else if(e.key==="Escape"&&tutActive)finishTutorial();
  });
  $("btnStart").onclick=hostStart;
  $("btnReady").onclick=()=>{
    G.ready=!G.ready;audio();tone(G.ready?880:520,.09,"sine",.1);
    $("btnReady").textContent=G.ready?"取消準備":"準備 Ready";
    if(playersRef)playersRef.child(G.myId).update({ready:G.ready});
  };
  $("btnLeave").onclick=leaveRoom;
  $("btnAgain").onclick=()=>{
    if(G.mode==="mp"){
      if(G.isHost){
        stateRef.update({phase:"lobby",winner:"",keysCount:0,keysTaken:[false,false,false,false,false],
          fuseTaken:false,gateOpen:false,endsAt:0,doors:{},items:{},
          quest:{power:false,boards:false,plank:false,safe:false,final:false}});
        G.ended=false;showScr("lobbyScr");
      }else{G.ended=false;showScr("lobbyScr");toast("等房主開新一局，記得撳準備…");}
    }else startSolo(false);
  };
  $("btnEndShop").onclick=()=>{queueAllThumbs();renderShop();showScr("shopScr");};
  $("btnEndMenu").onclick=()=>{if(G.mode==="mp")leaveRoom();else{G.mode="menu";showScr("menuScr");}};
  document.addEventListener("pointerdown",()=>audio(),{once:true});
  requestAnimationFrame(loop);
}
function leaveRoomSilent(){
  if(G.mode==="mp"&&playersRef){playersRef.child(G.myId).remove();}
  Object.values(remotes).forEach(r=>disposeAvatar(r.av));
  Object.keys(remotes).forEach(k=>delete remotes[k]);
}
init();
