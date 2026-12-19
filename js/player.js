/* 夜校 Night School v7 — v6 script#4「控制」鍵盤/搖桿/多點觸控（v6 第 2583–2693 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 控制 ================= */
addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();keysDown[k]=true;
  if(!G.playing||e.repeat)return;
  if(k==="f"){if(G.role==="ghost")bossAttack();else toggleTorch();}
  if(k==="e")doInteract();
  if(k==="c")toggleCrouch();
  if(k==="q")dropCarried();
});
addEventListener("keyup",e=>{keysDown[e.key.toLowerCase()]=false;});
/* 多點觸控分工（每隻手指用 pointerId 分開追蹤，互不干擾）：
   左搖桿手指 = 只行路，永遠唔轉鏡頭；
   右邊畫面拖動手指 = 只轉鏡頭；
   按鈕手指 = 撳掣，行緊路都即刻有反應（pointerdown 觸發，唔等 click）。 */
let lookPointerId=null,lastPX=0,lastPY=0,lookDownAt=0,lookDownX=0,lookDownY=0;
function bindLook(el){
  el.addEventListener("pointerdown",e=>{
    if(!G.playing)return;
    if(e.target.closest("button,input,select,.panel,#joy"))return; // 搖桿/按鈕嘅手指唔入鏡頭控制
    if(lookPointerId!==null)return; // 已有一隻手指轉緊鏡，唔搶
    lookPointerId=e.pointerId;lastPX=e.clientX;lastPY=e.clientY;
    lookDownAt=performance.now();lookDownX=e.clientX;lookDownY=e.clientY;
  });
  addEventListener("pointermove",e=>{
    if(e.pointerId!==lookPointerId||!G.playing)return; // 只跟轉鏡嗰隻手指
    G.yaw-=(e.clientX-lastPX)*.0042;
    G.pitch=Math.max(-1.25,Math.min(1.25,G.pitch-(e.clientY-lastPY)*.0042));
    if(G.hidden&&G.hideSpot){ // 櫃入面只可以喺百葉縫偷望
      let dy=G.yaw-G.hideSpot.faceYaw;
      while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
      G.yaw=G.hideSpot.faceYaw+Math.max(-.58,Math.min(.58,dy));
      G.pitch=Math.max(-.38,Math.min(.38,G.pitch));
    }
    lastPX=e.clientX;lastPY=e.clientY;
    if(e.cancelable)e.preventDefault();
  },{passive:false});
  const endLook=e=>{
    if(e.pointerId!==lookPointerId)return;
    // 校長：輕撳畫面（唔係拖動）= 攻擊
    if(G.playing&&G.role==="ghost"&&e.type==="pointerup"
      &&performance.now()-lookDownAt<380
      &&Math.hypot(e.clientX-lookDownX,e.clientY-lookDownY)<8)bossAttack();
    lookPointerId=null;
  };
  addEventListener("pointerup",endLook);
  addEventListener("pointercancel",endLook);
}
if(matchMedia("(pointer:coarse)").matches)document.body.classList.add("touch");
function bindJoystick(){
  const joy=$("joy"),knob=$("joyKnob");let joyId=null;
  function setKnob(dx,dy){knob.style.transform="translate("+dx+"px,"+dy+"px)";}
  function move(e){
    const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=42;
    if(len>max){dx=dx/len*max;dy=dy/len*max;}
    if(Math.hypot(dx,dy)<6){dx=0;dy=0;} // 死區，唔好輕微漂移
    setKnob(dx,dy);joyVec={x:dx/max,y:dy/max};
  }
  joy.addEventListener("pointerdown",e=>{
    if(joyId!==null)return;
    joyId=e.pointerId;
    try{joy.setPointerCapture(joyId);}catch(err){}
    move(e);e.preventDefault();e.stopPropagation();
  },{passive:false});
  joy.addEventListener("pointermove",e=>{
    if(e.pointerId!==joyId)return;
    move(e);if(e.cancelable)e.preventDefault();
  },{passive:false});
  function end(e){
    if(e.pointerId!==joyId)return;
    joyId=null;joyVec={x:0,y:0};setKnob(0,0);
  }
  joy.addEventListener("pointerup",end);joy.addEventListener("pointercancel",end);
  // 按鈕：pointerdown 即刻觸發（另一隻手指行緊搖桿都撳到），唔用 click
  function bindTap(id,fn){
    const b=$(id);
    b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();fn();},{passive:false});
  }
  const rb=$("btnRun");let runId=null;
  rb.addEventListener("pointerdown",e=>{
    runId=e.pointerId;touchRun=true;rb.style.background="rgba(47,174,98,.6)";
    e.preventDefault();e.stopPropagation();
  },{passive:false});
  ["pointerup","pointercancel"].forEach(ev=>rb.addEventListener(ev,e=>{
    if(e.pointerId!==runId)return;
    runId=null;touchRun=false;rb.style.background="";
  }));
  bindTap("btnTorch",()=>toggleTorch());
  bindTap("btnInteract",()=>doInteract());
  bindTap("btnCrouch",()=>toggleCrouch());
  bindTap("btnAttack",()=>bossAttack());
  bindTap("btnDrop",()=>dropCarried());
  bindTap("interactPrompt",()=>doInteract());
  // 遊戲進行中阻止頁面捲動/縮放（選單唔受影響）
  document.addEventListener("touchmove",e=>{
    if(G.playing&&e.cancelable)e.preventDefault();
  },{passive:false});
}
function toggleTorch(){
  if(G.role==="ghost"||G.hidden||G.crawlT>0)return;
  G.torchOn=!G.torchOn;vmTouch("torch");tone(G.torchOn?900:600,.06,"square",.06);
  makeNoise(3,G.x,G.z);
}
function toggleCrouch(){
  if(!G.playing||G.hidden||G.crawlT>0||G.role==="ghost")return;
  G.crouch=!G.crouch;
  $("btnCrouch").textContent=G.crouch?"企返起":"蹲低";
  $("btnCrouch").style.background=G.crouch?"rgba(47,174,98,.6)":"";
  tone(G.crouch?420:560,.07,"triangle",.07);
}
