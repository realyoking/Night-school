/* 夜校 Night School v7 — v6 script#3「真・3D 模型」MODEL_FILES 路徑表 + loadModels + 校長吉祥物部件（v6 第 986–1242 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 真・3D 模型（Kenney CC0，網上下載嘅 GLB） =================
   角色/鬼：Mini Characters + Graveyard Kit（有 idle/walk/sprint 動畫）
   傢俬道具：Furniture Kit / Platformer Kit / Graveyard Kit
   載入失敗會自動用返原本嘅方塊後備，遊戲唔會爛。 */
const MODEL_FILES={
  "char-student":"assets/models/char-student.glb","char-jiawu":"assets/models/char-jiawu.glb",
  "char-clown":"assets/models/char-clown.glb","char-robot":"assets/models/char-robot.glb",
  "char-king":"assets/models/char-king.glb","ghost":"assets/models/ghost.glb",
  "principal":"assets/models/principal.glb", /* 玩家提供嘅 rigged 長臂校長：idle/walk/run/attack，19.9MB 壓到約 1MB */
  "skeleton":"assets/models/skeleton.glb", /* Sketchfab 原版：Skeleton by diegoluga */
  "desk":"assets/models/desk.glb", /* Sketchfab 原版：School Desk by barism09 (CC BY) */
  "desk2":"assets/models/desk2.glb", /* Sketchfab 原版：Chinese High School Desk Chair by renderedbyzhai */
  "chair":"assets/models/chair.glb",
  "bookcase":"assets/models/bookcase.glb","locker":"assets/models/locker.glb",
  "books":"assets/models/books.glb","computer":"assets/models/computer.glb",
  "keyboard":"assets/models/keyboard.glb","laptop":"assets/models/laptop.glb",
  "table":"assets/models/table.glb","plant":"assets/models/plant.glb",
  "trashcan":"assets/models/trashcan.glb","box":"assets/models/box.glb",
  "lamp-ceiling":"assets/models/lamp-ceiling.glb",
  "key":"assets/models/key.glb","door":"assets/models/door.glb",
  "lantern":"assets/models/lantern.glb","coffin":"assets/models/coffin.glb",
  "candle":"assets/models/candle.glb","pumpkin":"assets/models/pumpkin.glb",
  "wall":"assets/models/wall.glb","wall-window":"assets/models/wall-window.glb",
  "wall-doorway":"assets/models/wall-doorway.glb","floor-tile":"assets/models/floor-tile.glb",
  "ceiling-tile":"assets/models/ceiling-tile.glb","column":"assets/models/column.glb",
  "door-panel":"assets/models/door-panel.glb","plating":"assets/models/plating.glb",
  "iron-fence":"assets/models/iron-fence.glb","gate":"assets/models/gate.glb",
  "lightpost":"assets/models/lightpost.glb","street-light":"assets/models/street-light.glb","brick-wall":"assets/models/brick-wall.glb",
  "bench-out":"assets/models/bench-out.glb","lantern-glass":"assets/models/lantern-glass.glb",
  "tree-oak":"assets/models/tree-oak.glb","tree-pine":"assets/models/tree-pine.glb",
  "path-tile":"assets/models/path-tile.glb","grass-tile":"assets/models/grass-tile.glb",
  "bush":"assets/models/bush.glb","signpost":"assets/models/signpost.glb",
  "path-stone":"assets/models/path-stone.glb","road-tile":"assets/models/road-tile.glb",
  "rug":"assets/models/rug.glb","ceiling-fan":"assets/models/ceiling-fan.glb",
  "coat-rack":"assets/models/coat-rack.glb","bench":"assets/models/bench.glb",
  "wheelchair":"assets/models/wheelchair.glb", /* Sketchfab 原版：Wheel Chair by Mohamed_Zain */
  "piano":"assets/models/piano.glb", /* Sketchfab 原版：Saloon Piano by addddy (CC BY-NC) */
  "cctv":"assets/models/cctv.glb", /* Sketchfab 原版：CCTV Camera by Smoggybeard */
  "medkit":"assets/models/medkit.glb", /* Sketchfab 原版：Medkit by bumstrum */
  "crowbar":"assets/models/crowbar.glb", /* Sketchfab 原版：Crowbar by SuperiorOne */
  "recorder":"assets/models/recorder.glb", /* Sketchfab 原版：H4n Pro Audio Recorder by Lillya */
  "walkie":"assets/models/walkie.glb" /* Sketchfab 原版：1980s Walky Talky by sketchgod */
};
const loadedModels={},propSpots=[],liveAvatars=new Set();
let modelsDone=0,modelsFailed=0;
const MODEL_YAW=Math.PI; // Kenney 角色模型面向 +Z，轉返去遊戲嘅 -Z 前方
function fitModel(obj,target,mode){
  const bb=new THREE.Box3().setFromObject(obj);
  const size=new THREE.Vector3();bb.getSize(size);
  const base=mode==="w"?Math.max(size.x,size.z):size.y;
  const sc=base>0.0001?target/base:1;
  obj.scale.setScalar(sc);
  const bb2=new THREE.Box3().setFromObject(obj);
  const c=new THREE.Vector3();bb2.getCenter(c);
  obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=bb2.min.y;
  return obj;
}
/* 舊化啞面：GLB 預設金屬度高，電筒一照就反光到似新嘢。
   全部材質拉高粗糙度、壓低金屬同環境反射、顏色壓暗少少，讀落塵封殘舊。 */
let roughVarTex=null;
function getRoughVarTex(){
  if(roughVarTex)return roughVarTex;
  // 程序生成粗糙度變化：拖地水痕/舊蠟反光，唔使下載貼圖
  roughVarTex=canvasTex(256,256,(g)=>{
    g.fillStyle="#d8d8d8";g.fillRect(0,0,256,256);
    for(let i=0;i<70;i++){
      const x=Math.random()*256,y=Math.random()*256,r=14+Math.random()*58;
      const gr=g.createRadialGradient(x,y,0,x,y,r);
      const dark=Math.random()<.55;
      gr.addColorStop(0,dark?"rgba(70,70,70,.55)":"rgba(255,255,255,.4)");
      gr.addColorStop(1,"rgba(128,128,128,0)");
      g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();
    }
    g.strokeStyle="rgba(90,90,90,.35)";g.lineWidth=7;
    for(let i=0;i<9;i++){
      g.beginPath();g.moveTo(Math.random()*256,0);
      g.bezierCurveTo(Math.random()*256,90,Math.random()*256,170,Math.random()*256,256);g.stroke();
    }
  });
  roughVarTex.encoding=THREE.LinearEncoding;
  roughVarTex.wrapS=roughVarTex.wrapT=THREE.RepeatWrapping;
  roughVarTex.repeat.set(3,3);
  return roughVarTex;
}
function matteMaterial(material,opts){
  const m=material.clone();
  if("roughness" in m)m.roughness=Math.max(.88,m.roughness==null?.9:m.roughness);
  if(opts&&opts.roughVar&&"roughnessMap" in m&&!m.roughnessMap)m.roughnessMap=getRoughVarTex();
  if("metalness" in m)m.metalness=Math.min(.18,m.metalness==null?0:m.metalness);
  if("envMapIntensity" in m)m.envMapIntensity=.32;
  if(m.color)m.color.multiplyScalar(opts&&opts.tint!=null?.94:.86);
  if(opts&&opts.tint!=null&&m.color)m.color.multiply(new THREE.Color(opts.tint));
  const whiteish=m.color&&(m.color.r+m.color.g+m.color.b)>1.6;
  if(opts&&opts.emissive!=null&&m.emissive&&(!opts.emissiveWhiteOnly||whiteish)){m.emissive=new THREE.Color(opts.emissive);m.emissiveIntensity=opts.emissiveIntensity==null?.7:opts.emissiveIntensity;}
  else if(m.name==="Pupil"&&m.emissive)m.emissiveIntensity=2.4; // 校長紅瞳要發光
  else if(m.emissiveIntensity>.6)m.emissiveIntensity=.6; // 原版錄音機螢幕/CCTV 玻璃自帶發光，壓暗少少先夠殘舊
  if(opts&&opts.opacity!=null){m.transparent=true;m.opacity=opts.opacity;}
  return m;
}
function styleModel(obj,opts){
  opts=opts||{};
  obj.traverse(o=>{
    if(o.isMesh){
      o.castShadow=opts.shadow!==false;o.receiveShadow=true;
      o.material=Array.isArray(o.material)?o.material.map(m=>matteMaterial(m,opts)):matteMaterial(o.material,opts);
    }
  });
}
/* 道具位：先放後備方塊，模型到咗就換走 */
function addProp(model,x,y,z,rotY,fit,mode,opts){
  opts=opts||{};
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotY||0;(opts.parent||scene).add(g);
  const fbH=mode==="w"?fit*.6:fit;
  const fb=box(g,0,fbH/2,0,mode==="w"?fit:fit*.7,fbH,mode==="w"?fit*.5:fit*.5,mat(opts.fallbackColor==null?0x5d4a33:opts.fallbackColor,.9),opts.shadow!==false);
  const spot={model:model,group:g,fallback:fb,fit:fit,mode:mode||"h",opts:opts,attached:false};
  propSpots.push(spot);tryAttachProp(spot);
  return g;
}
function tryAttachProp(spot){
  const gltf=loadedModels[spot.model];
  if(!gltf||spot.attached)return;
  spot.attached=true;
  const obj=gltf.scene.clone(true);
  if(spot.opts.tiltX)obj.rotation.x=spot.opts.tiltX; // 原版錄音機/撬棍係直立模型，瞓低先啱放枱面/地面
  fitModel(obj,spot.fit,spot.mode);
  if(spot.opts.stretch){obj.scale.x*=spot.opts.stretch[0];obj.scale.y*=spot.opts.stretch[1];obj.scale.z*=spot.opts.stretch[2];}
  styleModel(obj,spot.opts);
  spot.group.add(obj);
  if(spot.fallback){spot.group.remove(spot.fallback);spot.fallback=null;}
}
function loadModels(){
  const total=Object.keys(MODEL_FILES).length;
  const el=$("modelStatus");
  const failedNames=[]; // v7：失敗要列名，唔好淨係數量（方便知係邊個檔案俾網絡封咗）
  function status(){
    if(!el)return;
    if(modelsDone+modelsFailed>=total)
      el.innerHTML=modelsFailed===0
        ?"✓ <b>真・3D 模型已載入</b>：牆、地板、校門、圍欄、樹、角色（Kenney CC0）、rigged 長臂校長（行/跑/揮爪動作）＋書枱、骨架、輪椅、鋼琴、CCTV 等 Sketchfab 原版模型"
        :"⚠️ 有 "+modelsFailed+" 個模型載入唔到（"+failedNames.join("、")+"），已用後備方塊代替，照樣玩得。";
    else el.textContent="3D 模型載入中… "+(modelsDone+modelsFailed)+" / "+total+"（載入緊都玩得住）"+(failedNames.length?"；已失敗："+failedNames.join("、"):"");
  }
  status();
  if(typeof THREE.GLTFLoader!=="function"){modelsFailed=total;failedNames.push.apply(failedNames,Object.keys(MODEL_FILES));status();return;}
  const loader=new THREE.GLTFLoader();
  const DEFERRED=new Set(["desk","desk2","skeleton","chair","bookcase","books","computer","keyboard","laptop","table",
    "plant","trashcan","box","locker","coffin","candle","rug","ceiling-fan","coat-rack","bench","wheelchair","piano","cctv","medkit","crowbar","recorder","walkie"]);
  const loadOne=([key,url])=>loader.load(url,gltf=>{
      loadedModels[key]=gltf;modelsDone++;status();
      propSpots.forEach(tryAttachProp);
      liveAvatars.forEach(tryAttachAvatar);
      Object.values(tileSets).forEach(set=>{if(set.model===key)buildTileSet(set);});
      makeThumb(key);
    },undefined,()=>{modelsFailed++;failedNames.push(key);status();});
  const entries=Object.entries(MODEL_FILES);
  entries.filter(([k])=>!DEFERRED.has(k)).forEach(loadOne);
  const deferred=entries.filter(([k])=>DEFERRED.has(k));
  let di=0;
  const loadNextDeferred=()=>{
    if(di>=deferred.length)return;
    loadOne(deferred[di++]);
    setTimeout(loadNextDeferred,140);
  };
  setTimeout(loadNextDeferred,1600);
}
/* 長臂校長吉祥物部件：大頭笑臉 + 拖地長手 + 紅煲呔（套喺 CC0 鬼模型上面） */
function mascotFaceTex(statue){
  return canvasTex(256,320,(g)=>{
    g.clearRect(0,0,256,320);
    g.fillStyle=statue?"#8d99a6":"#f4e7c8";
    g.beginPath();g.ellipse(128,160,104,142,0,0,7);g.fill();
    g.fillStyle="#fff";
    g.beginPath();g.ellipse(84,112,30,44,0,0,7);g.fill();
    g.beginPath();g.ellipse(172,112,30,44,0,0,7);g.fill();
    g.fillStyle="#050505";
    g.beginPath();g.ellipse(84,122,13,25,0,0,7);g.fill();
    g.beginPath();g.ellipse(172,122,13,25,0,0,7);g.fill();
    if(!statue){g.fillStyle="#ff1a1a";
      g.beginPath();g.arc(84,128,4,0,7);g.fill();
      g.beginPath();g.arc(172,128,4,0,7);g.fill();}
    g.fillStyle=statue?"#2c343c":"#2a0808";
    g.beginPath();g.moveTo(38,190);g.quadraticCurveTo(128,292,218,190);
    g.quadraticCurveTo(128,252,38,190);g.fill();
    g.strokeStyle=statue?"#c9d2da":"#fff8e6";g.lineWidth=6;g.lineJoin="round";g.beginPath();
    for(let i=0;i<=7;i++){const x=52+i*21;g.moveTo(x,202);g.lineTo(x+10,228);g.lineTo(x+20,202);}
    g.stroke();
  });
}
function addMascotParts(parent,statue){
  const g=new THREE.Group();parent.add(g);
  const blue=new THREE.MeshStandardMaterial({color:statue?0x5f6d7d:0x2f55c4,roughness:statue?.97:.92,
    emissive:statue?0x000000:0x0a1c52,emissiveIntensity:.55,metalness:0});
  const yellow=new THREE.MeshStandardMaterial({color:statue?0x8d99a6:0xd9b23c,roughness:.94,metalness:0});
  const head=new THREE.Group();head.position.set(0,2.56,-.1);g.add(head);
  const skull=new THREE.Mesh(new THREE.SphereGeometry(.5,24,20),blue);
  skull.scale.set(.95,1.3,.9);skull.castShadow=true;head.add(skull);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.8,1),
    new THREE.MeshBasicMaterial({map:mascotFaceTex(statue),transparent:true}));
  face.position.set(0,-.03,-.56);face.rotation.y=Math.PI;head.add(face);
  const belly=new THREE.Mesh(new THREE.CircleGeometry(.35,24),yellow);
  belly.scale.set(1,1.55,1);belly.position.set(0,1.24,-.62);belly.rotation.y=Math.PI;g.add(belly);
  const bowMat=new THREE.MeshStandardMaterial({color:statue?0x6d4a4e:0xb3242a,roughness:.94,metalness:0});
  [-1,1].forEach(s=>{
    const bow=new THREE.Mesh(new THREE.ConeGeometry(.19,.38,4),bowMat);
    bow.position.set(s*.21,2,-.66);bow.rotation.z=s*Math.PI/2;bow.rotation.y=Math.PI/4;g.add(bow);
  });
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),bowMat);
  knot.position.set(0,2,-.68);g.add(knot);
  const arms={};
  [-1,1].forEach(s=>{
    const pivot=new THREE.Group();pivot.position.set(s*.74,2.12,0);pivot.rotation.z=s*.13;g.add(pivot);
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.125,.1,1.78,12),blue);
    arm.position.y=-.89;arm.castShadow=true;pivot.add(arm);
    const hand=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),yellow);
    hand.scale.set(1,1.3,1);hand.position.y=-1.86;hand.castShadow=true;pivot.add(hand);
    arms[s<0?"armL":"armR"]=pivot;
  });
  return {group:g,head:head,armL:arms.armL,armR:arms.armR};
}
function tryAttachAvatar(av){
  const gltf=loadedModels[av.modelKey];
  if(!gltf||av.model)return;
  const obj=(THREE.SkeletonUtils&&THREE.SkeletonUtils.clone)?THREE.SkeletonUtils.clone(gltf.scene):gltf.scene.clone(true);
  obj.rotation.y=MODEL_YAW;
  const isPrincipal=av.modelKey==="principal";
  if(isPrincipal){
    // 校長原生 2.42m、原點喺腳底、面向 +Z：只按高度縮放，唔壓窄、唔置中 z（保留大頭前突同長手）
    const bb=new THREE.Box3().setFromObject(obj),sz=new THREE.Vector3();bb.getSize(sz);
    obj.scale.setScalar(sz.y>0.0001?2.42/sz.y:1);
    const bb2=new THREE.Box3().setFromObject(obj);
    obj.position.y-=bb2.min.y;
    obj.traverse(o=>{if(o.isMesh)o.frustumCulled=false;}); // 長手大頭，唔好俾視錐裁走
  }else{
    fitModel(obj,av.isGhost?2.72:1.72,"h");
    if(av.isGhost)obj.scale.x*=.62,obj.scale.z*=.62;
  }
  styleModel(obj,av.statue?{tint:0x77879a,opacity:1}
    :isPrincipal?{tint:0xffffff} // 啞面舊化，唔染藍、唔加自發光（紅瞳除外）
    :av.isGhost?{tint:0x2a44b8,opacity:.985,emissive:0x08164a,emissiveIntensity:.35}
    :{});
  av.group.add(obj);av.model=obj;
  if(av.fallback){av.group.remove(av.fallback);av.fallback=null;}
  if(gltf.animations&&gltf.animations.length){
    av.mixer=new THREE.AnimationMixer(obj);
    av.actions={};
    gltf.animations.forEach(clip=>{av.actions[clip.name]=av.mixer.clipAction(clip);});
    const first=av.actions.idle||Object.values(av.actions)[0];
    if(first){first.play();av.currentAction=first;}
  }
}
function disposeAvatar(av){
  if(!av)return;
  liveAvatars.delete(av);
  if(av.mixer)av.mixer.stopAllAction();
  if(scene&&av.group)scene.remove(av.group);
}
