/* 夜校 Night School v7 — v6 script#5「模型預覽圖」+「新手教學」+「開場故事動畫」（v6 第 4822–5027 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 模型預覽圖（用真 GLB 模型即時 render） ================= */
const thumbs={};
let thumbRenderer=null;
function renderThumb(modelKey,opts){
  const gltf=loadedModels[modelKey];
  if(!gltf)return null;
  if(!thumbRenderer){
    thumbRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    thumbRenderer.outputEncoding=THREE.sRGBEncoding;
  }
  thumbRenderer.setSize(opts.size||192,opts.size||192);
  const sc=new THREE.Scene();
  const h=opts.h||1.72;
  const cam=new THREE.PerspectiveCamera(opts.head?38:34,1,.1,50);
  if(opts.head){cam.position.set(0,2.1,1.12);cam.lookAt(0,2.02,0);} // 校長大頭貼面（jumpscare）
  else{cam.position.set(.55,h*.62,h*2.05);cam.lookAt(0,h*.48,0);}
  sc.add(new THREE.HemisphereLight(0xe8eefc,0x33201e,opts.head?.55:1.55));
  const dir=new THREE.DirectionalLight(0xfff2d8,opts.head?1.1:2.4);
  dir.position.set(opts.head?-2.2:2.5,opts.head?.6:4,5);sc.add(dir); // 大頭用下巴底光，更恐怖
  const rim=new THREE.PointLight(0xff3322,16,0,2);rim.position.set(-2.6,1.7,-2.2);sc.add(rim);
  const obj=(THREE.SkeletonUtils&&THREE.SkeletonUtils.clone)?THREE.SkeletonUtils.clone(gltf.scene):gltf.scene.clone(true);
  if(!opts.native)fitModel(obj,h,"h"); // 校長原生 2.42m 腳底原點，唔置中 z
  styleModel(obj,{tint:opts.tint,emissive:opts.emissive,emissiveIntensity:opts.emissive!=null?1.1:undefined,shadow:false});
  sc.add(obj);
  if(gltf.animations&&gltf.animations.length){
    const mixer=new THREE.AnimationMixer(obj);
    const clip=gltf.animations.find(a=>a.name===(opts.clip||"idle"))||gltf.animations.find(a=>a.name==="idle")||gltf.animations[0];
    mixer.clipAction(clip).play();mixer.update(opts.clipT==null?.45:opts.clipT);
  }
  const disc=new THREE.Mesh(new THREE.CircleGeometry(h*.34,28),
    new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.42}));
  disc.rotation.x=-Math.PI/2;disc.position.y=.012;sc.add(disc);
  thumbRenderer.render(sc,cam);
  return thumbRenderer.domElement.toDataURL("image/png");
}
const thumbQueue=[];
let thumbBusy=false;
const pendingThumbKeys=new Set();
let shopThumbsQueued=false;
function queueAllThumbs(){
  if(shopThumbsQueued)return;shopThumbsQueued=true;
  pendingThumbKeys.forEach(k=>makeThumb(k,true));
  pendingThumbKeys.clear();
}
function makeThumb(key,force){
  const skin=SKINS.find(sk=>sk.model===key);
  if(!skin&&key!=="ghost"&&key!=="principal"&&key!=="lantern")return;
  if(skin&&thumbs[key])return;
  if(!force&&key!=="ghost"&&key!=="principal"&&!(skin&&skin.id===save.skin)){pendingThumbKeys.add(key);return;}
  if(key==="lantern"){
    TORCHES.forEach(t=>{
      if(!thumbs["torch-"+t.id])
        thumbQueue.push(()=>{thumbs["torch-"+t.id]=renderThumb("lantern",{h:1.12,emissive:t.color});});
    });
  }else{
    thumbQueue.push(()=>{
      thumbs[key]=renderThumb(key,key==="principal"
        ?{h:2.42,native:true,tint:0xffffff}
        :{h:key==="ghost"?2.72:1.72,tint:key==="ghost"?0x5f7fe8:null});
      if(key==="principal"){
        // jumpscare 用真校長模型大頭 render（512px 貼面撲嚟）
        const head=renderThumb("principal",{native:true,head:true,size:512,tint:0xffffff});
        if(head){const im=$("scareImg");im.src=head;
          im.classList.remove("hidden");$("scareSvg").classList.add("hidden");}
      }
    });
  }
  processThumbQueue();
}
function processThumbQueue(){
  if(thumbBusy||!thumbQueue.length)return;
  thumbBusy=true;
  setTimeout(()=>{
    try{thumbQueue.shift()();}catch(e){/* 預覽失敗唔影響遊戲 */}
    thumbBusy=false;
    updateMenuPreview();
    if(!thumbQueue.length)renderShop();
    processThumbQueue();
  },40);
}
function updateMenuPreview(){
  const sk=skinOf(save.skin);
  $("menuSkinName").textContent=sk.name;
  if(thumbs[sk.model])$("menuPreview").src=thumbs[sk.model];
}

/* ================= 新手教學（首次自動播，可跳過 / 重溫） ================= */
const TUT_ICONS={
  move:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffd76a" stroke-width="1.7"><path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3"/></svg>',
  key:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffd76a" stroke-width="1.7"><circle cx="8" cy="15" r="5"/><path d="M11.5 11.5 21 2M16 7l3.5 3.5M13 10l2.5 2.5"/></svg>',
  ghost:'<svg viewBox="0 0 24 24" fill="none" stroke="#ff4438" stroke-width="1.7"><path d="M5 21V11a7 7 0 0 1 14 0v10l-3.5-2.6L12 21l-3.5-2.6L5 21z"/><circle cx="9.2" cy="11" r="1.15" fill="#ff4438"/><circle cx="14.8" cy="11" r="1.15" fill="#ff4438"/></svg>',
  lantern:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffd76a" stroke-width="1.7"><path d="M9 3h6M10 3v3h4V3M8 6h8l1.2 12a2 2 0 0 1-2 2.2H8.8a2 2 0 0 1-2-2.2L8 6z"/><path d="M12 10.5c1.4 1.6 1.4 3.4 0 4.8-1.4-1.4-1.4-3.2 0-4.8z" fill="#ffd76a"/></svg>',
  coin:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffd76a" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.4"/><path d="M12 8.6v6.8M9.8 10.2c.5-.8 3.9-.8 4.4.2.4.9-.6 1.4-2.2 1.6-1.7.2-2.7.8-2.2 1.7.5 1 4 1 4.5.1"/></svg>',
  people:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffd76a" stroke-width="1.7"><circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c.8-3.4 3.2-5 6.2-5s5.4 1.6 6.2 5M16.4 5.2a3.4 3.4 0 0 1 0 5.9M18.6 15.4c1.5.7 2.5 2.2 2.9 4.6"/></svg>'
};
function tutSteps(){
  const touch=document.body.classList.contains("touch");
  return [
    {icon:"move",title:"點樣行？點樣靜？",body:touch?
      "用<b>左邊搖桿</b>行路（搖桿唔會轉鏡頭），<b>拖動右邊畫面</b>望四周，行緊路都可以同時撳掣。<br>「跑」好快但<b>好嘈</b>；「蹲低」行得慢但幾乎冇聲；「互動」掣開門、執嘢、匿櫃。":
      "用 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 行路，<b>拖動滑鼠</b>望四周。<br><kbd>Shift</kbd> 跑（好嘈！）、<kbd>C</kbd> 蹲低靜行、<kbd>E</kbd> 互動、<kbd>F</kbd> 電筒、<kbd>Q</kbd> 放低物品。"},
    {icon:"key",title:"目標：任務鏈逃生",body:"跟左邊<b>任務清單</b>：搵齊 <b>5 條金鎖匙</b>、保險絲開東翼閘、<b>彩色匙</b>開鎖門、木板過缺口、士巴拿修電源、鎚拆封板、密碼紙開保險箱拎<b>逃生匙</b>。<br>物品每局隨機放，一次只拎一件，執新嘢會放低舊嘢。"},
    {icon:"ghost",title:"長臂校長聽到你",body:"<span class='r'>長臂校長</span>高過門框、手拖地，喺 14 間房巡邏。<br>跑步、踩<b>捕獸夾</b>、開門聲都會引佢嚟；佢要<b>推門</b>先入到房，閂門可以拖慢佢。佢近身會<b>舉手揮爪</b>，閃開就打唔中！"},
    {icon:"ghost",title:"匿櫃 + 唔好眨眼",body:"聽到笑聲同拖地聲，即刻<b>匿入綠色「匿櫃」牌下面嘅儲物櫃</b>，喺百葉縫偷望 — 但俾佢見到你入櫃就冇用。<br>走廊嗰座<b>校長雕像</b>，唔望住佢佢就會行近你…望實佢！"},
    {icon:"lantern",title:"電筒會冇電，仲會停電",body:"成棟學校黑到得返你支電筒，電量跌到 0 就乜都睇唔到。<br>執<b>電池燈</b>補電；隨時會<b>全校停電</b>，停電嗰陣唔好亂跑出聲。"},
    {icon:"coin",title:"你得三日",body:"俾校長捉到唔會即刻完：你會喺校門口醒返，鎖匙保留，但用咗一日。<br><b>三日</b>都俾佢捉到就真係走唔甩。拎鎖匙 +20、贏一局 +100，金幣解鎖新角色同電筒光色。"},
    {icon:"people",title:"Piggy 多人模式",body:"主選單入<b>房間號</b>，最多 <b>12 人</b>一齊玩，撳準備等房主開始。<br>隨機抽 <b>1–2 個校長</b>揮爪捉人，其餘人合作解任務鏈，限時 10 分鐘。俾捉到會觀戰。單人模式有 AI 隊友陪你。"}
  ];
}
let tutStep=0,tutCb=null,tutActive=false;
function startTutorial(cb){
  tutStep=0;tutCb=cb||null;tutActive=true;
  showScr("tutScr");renderTut();
}
function renderTut(){
  const steps=tutSteps(),st=steps[tutStep];
  $("tutKicker").textContent="新 手 教 學 · "+(tutStep+1)+" / "+steps.length;
  $("tutIcon").innerHTML=TUT_ICONS[st.icon];
  $("tutTitle").textContent=st.title;
  $("tutBody").innerHTML=st.body;
  $("tutDots").innerHTML=steps.map((_,i)=>'<i class="'+(i<=tutStep?"on":"")+'"></i>').join("");
  $("btnTutBack").style.display=tutStep===0?"none":"block";
  $("btnTutNext").textContent=tutStep===steps.length-1?(G.pendingPlay?"入校門開始！":"完成教學"):"下一步";
}
function finishTutorial(){
  tutActive=false;save.tutDone=true;persist();
  $("tutScr").classList.add("hidden");
  const cb=tutCb;tutCb=null;
  if(cb)cb();else showScr("menuScr");
}

/* ================= 開場故事動畫（真 3D 場景運鏡，可跳過 / 重溫） ================= */
let cineActive=false,cineT=0,cineCb=null,cineGhost=null,cineSeg=-1;
const CINE_DUR=17;
const CINE_KEYS=[
  {t:0,   p:[-46.5,1.9,2.1], l:[-36,2.4,0],  cap:"十年前，夜校嘅校長失蹤咗…"},
  {t:3.6, p:[-40.5,1.85,.7],  l:[-31,2.6,0],  cap:"從此每晚，走廊都有<span class='r'>笑聲</span>同拖地聲。"},
  {t:7.2, p:[-33,1.7,0],      l:[-24,1.5,0],  cap:"今晚，你入嚟搵鎖匙。記住：唔好跑出聲。"},
  {t:10.8,p:[-23,1.65,.6],    l:[-9,1.4,-2],  cap:"搵齊 <b>5 條鎖匙</b>，開東翼閘，逃出校門。"},
  {t:13.8,p:[-15,1.65,0],     l:[6,1.5,0],    cap:"<span class='r'>長臂校長</span>一直喺度等你。"},
  {t:17,  p:[-13.2,1.65,0],   l:[6,1.5,0],    cap:""}
];
function startCine(cb){
  audio();startAmbient();
  cineActive=true;cineT=0;cineSeg=-1;cineCb=cb||null;
  ["menuScr","shopScr","tutScr","lobbyScr","endScr"].forEach(id=>$(id).classList.add("hidden"));
  $("hud").classList.add("hidden");
  $("cine").classList.remove("hidden");
  const fade=$("cineFade");fade.style.opacity=1;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{fade.style.opacity=0;}));
  showcase.forEach(av=>av.group.visible=false);
  if(aiGhost)aiGhost.av.group.visible=false;
  if(cineGhost)disposeAvatar(cineGhost);
  cineGhost=makeAvatar("ghost",true,null);
  cineGhost.group.position.set(-1,0,0);
  cineGhost.group.rotation.y=Math.PI/2;
  cineGhost.group.visible=false;
  $("cineCaption").style.opacity=0;
}
function endCine(){
  if(!cineActive)return;
  cineActive=false;
  $("cine").classList.add("hidden");
  if(cineGhost){disposeAvatar(cineGhost);cineGhost=null;}
  const cb=cineCb;cineCb=null;
  if(cb)cb();else showScr("menuScr");
}
function updateCine(dt){
  cineT+=dt;
  const t=Math.min(cineT,CINE_DUR);
  let i=0;
  while(i<CINE_KEYS.length-2&&t>=CINE_KEYS[i+1].t)i++;
  const a=CINE_KEYS[i],b=CINE_KEYS[i+1];
  const local=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)));
  const e=local*local*(3-2*local);
  const lerp=(u,v)=>u+(v-u)*e;
  camera.position.set(lerp(a.p[0],b.p[0]),lerp(a.p[1],b.p[1]),lerp(a.p[2],b.p[2]));
  const look=new THREE.Vector3(lerp(a.l[0],b.l[0]),lerp(a.l[1],b.l[1]),lerp(a.l[2],b.l[2]));
  camera.lookAt(look);
  ambientLight.intensity=.42;hemiLight.intensity=.34;scene.fog.density=.024;
  flash.position.copy(camera.position);
  flashTarget.position.copy(camera.position).add(look.clone().sub(camera.position).multiplyScalar(3));
  let inten=92;
  if((t>9.7&&t<10.5)||t>14.4)inten*=Math.random()<.42?.12:1; // 電筒閃爍
  flash.intensity=inten;
  if(i!==cineSeg){
    cineSeg=i;
    const cap=$("cineCaption");
    cap.innerHTML=a.cap;
    if(i===1||i===3)sWhisper();
    if(i===2){sCreak(0,.12);noiseBurst(.5,.14,300);} // 校門吱呀聲
    if(i===4){sSlam();sGiggle(0,.11);sWhisper();}
  }
  $("cineCaption").style.opacity=(a.cap&&local>.06&&local<.92)?1:0;
  if(cineGhost){
    cineGhost.group.visible=t>13.9;
    if(t>14.6){
      cineGhost.group.position.x-=dt*1.35; // 鬼慢慢行近鏡頭
      animateAvatar(cineGhost,3.2,dt);
    }
  }
  $("cineProgFill").style.width=(t/CINE_DUR*100)+"%";
  if(t>16)$("cineFade").style.opacity=Math.min(1,t-16);
  if(cineT>=CINE_DUR)endCine();
}
