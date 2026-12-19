/* 夜校 Night School v7 — v6 script#3「Three.js 場景」（v6 第 950–985 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= Three.js 場景 ================= */
const colliders=[]; // {minX,maxX,minZ,maxZ,disabled?}
const sightBlockers=[]; // 牆/櫃/書櫃：擋視線（枱椅唔擋）
let scene,camera,renderer,flash,flashTarget,ambientLight,hemiLight,exitLight,exitDoorMesh,gateLightObj,playerGlow;
let qualityTier=2,fpsFrames=0,fpsTime=0,fpsAvg=60,qualityCooldown=0; // 2高 1中 0低，FPS 自動縮放
const keyMeshes=[],batteryMeshes=[],flickerLights=[],medkitMeshes=[],cctvUnits=[];
let crowbarMesh=null,crateMesh=null,recorderMesh=null,recorderCd=0,walkieMesh=null,walkieT=3;
const hideSpots=[],trapMeshes=[],ventSpots=[],toySpots=[],gateMeshes=[];
let gateCollider=null,fuseMesh=null,fuseGlow=null,panelPos={x:13.85,z:-3.55},statueCollider=null;
let labSkeleton=null,wheelchairState=null,pianoNoteT=16,authGateOpen=true;
let statueAvatar=null,statueState={x:-26.5,z:0,moveT:2.4,cooldown:0,seenT:0};
const KEY_POS=[[-20.2,-12],[-5.2,12],[8.8,-12],[48,20.5],[48,-18]]; // 圖書館/美術室/實驗室/禮堂缺口後/校長室（紅門後）
const BAT_POS=[[-26,2.6],[-12.4,-9.5],[1.8,9.5],[12.6,-2.6],[36,2.6],[48,-2.6],[60,9.5],[7,2.6]];
const doors=[],questItems=[],bots=[];
let safeMesh=null,boardsMesh=null,boardsCollider=null,gapCollider=null,plankBridge=null,powerPanelPos={x:64.2,z:-3.55};
const LOCK_COLORS={red:{name:"紅匙",css:"#ff4438",hex:0xd92b31},blue:{name:"藍匙",css:"#4da3ff",hex:0x2f6fd9},
  green:{name:"綠匙",css:"#4dff88",hex:0x2fae62},yellow:{name:"黃匙",css:"#ffd23c",hex:0xe8b812}};
const matCache=new Map();
function mat(color,rough,extra){
  const key=color+"|"+(rough==null?.9:rough)+"|"+JSON.stringify(extra||{});
  if(!matCache.has(key))
    matCache.set(key,new THREE.MeshStandardMaterial(Object.assign({color:color,roughness:rough==null?.9:rough,metalness:0},extra||{})));
  return matCache.get(key);
}
let unitBoxGeo=null;
function box(parent,x,y,z,w,h,d,material,shadow){
  if(!unitBoxGeo)unitBoxGeo=new THREE.BoxGeometry(1,1,1);
  const m=new THREE.Mesh(unitBoxGeo,material);
  m.scale.set(w,h,d);m.position.set(x,y,z);
  if(shadow!==false){m.castShadow=true;m.receiveShadow=true;}
  parent.add(m);return m;
}
function addWall(x,z,w,d,color,h){h=h||3.4;const m=box(scene,x,h/2,z,w,h,d,mat(color==null?0x39434e:color,.95));colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});return m;}
function canvasTex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
