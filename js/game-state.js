/* 夜校 Night School v7 — v6 script#4「遊戲狀態」+ A* 尋路（v6 第 2465–2582 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 遊戲狀態 ================= */
/* 逃生判定：集齊 5 條鎖匙後，衝返西面校門外（x < -37.3）或者去東邊綠色出口都贏。
   單人同多人共用呢個判定（多人經 mpWin 同步）。 */
const ESCAPE_GATE_X=-37.3,ESCAPE_EAST_X=64.55;
const G={
  mode:"menu", // menu | solo | mp
  playing:false, role:"student", alive:true,
  x:-26,z:0,yaw:-Math.PI/2,pitch:0, // yaw: facing +x when -PI/2? forward=(sin? ) see move code
  battery:100,torchOn:true,stamina:100,
  keys:0, keysTaken:[false,false,false,false,false],
  earned:0, caughtRewarded:false, ended:false,
  name:"學生", room:"", isHost:false, myId:"p"+Math.random().toString(36).slice(2,9),
  startTime:0, scareTimer:0, heartTimer:0, eventTimer:20,
  entered:false, firstMatch:false, pendingPlay:false,
  day:1, maxDays:3, caughtFreeze:false,
  hidden:false, hideSpot:null, seenHide:false, crouch:false,
  noiseRadius:0, noiseLabel:"安靜", detection:0, chasing:false,
  fuseHeld:false, fuseTaken:false, gateOpen:false, gateAnimT:0,
  blackoutT:0, trapSlowT:0, crawlT:0, crawlDest:null, crawlTeleported:false,
  doorCreakCd:0, stepCycle:0, flickerBoostT:0,
  quest:{power:false,boards:false,plank:false,safe:false,final:false},
  carry:null, attackCd:0, attackSwingT:0, endsAt:0, ready:false, spectate:false, lastAtk:0
};
let aiGhost=null; // {av,x,z,yaw,path,pathI,repath,speed}
const remotes={}; // id -> {av,x,z,tx,tz,yaw,tyaw,name,role,alive,skin,speed}
let shadowFigure=null,shadowTimer=0,showcase=[];
function refreshShowcase(){showcase.forEach(disposeAvatar);showcase=[];const st=makeAvatar(save.skin,false,null);st.group.position.set(-38.9,0,-3.3);st.group.rotation.y=Math.PI/2+.3;const gh=makeAvatar("ghost",true,null);gh.group.position.set(-38.2,0,0.1);gh.group.rotation.y=Math.PI/2-.18;showcase=[st,gh];}
const keysDown={};
let joyVec={x:0,y:0},touchRun=false;

function forwardVec(){return {x:-Math.sin(G.yaw),z:-Math.cos(G.yaw)};}
function collide(x,z,r){
  r=r||.36;
  for(const c of colliders){
    if(c.disabled)continue;
    if(x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r)return true;
  }
  return x<-55.6||x>65.85||z<-23.6||z>23.6;
}
function moveEntity(e,dx,dz,r){
  if(!collide(e.x+dx,e.z,r))e.x+=dx;
  if(!collide(e.x,e.z+dz,r))e.z+=dz;
}
/* A* for AI ghost on 1m grid */
let pathGridCache=null;
function findPath(sx,sz,tx,tz,opts){
  const W=128,H=52,ox=-58,oz=-26;
  const cell=(x,z)=>[Math.max(0,Math.min(W-1,Math.floor(x-ox))),Math.max(0,Math.min(H-1,Math.floor(z-oz)))];
  if(!pathGridCache){
    // 靜態碰撞格預先計好（地圖大咗都唔使每格掃晒所有 collider）
    pathGridCache=new Uint8Array(W*H);
    for(let cz=0;cz<H;cz++)for(let cx=0;cx<W;cx++){
      const x=ox+cx+.5,z=oz+cz+.5;let hit=x<-55.6||x>65.85||z<-23.6||z>23.6;
      if(!hit)for(const c of colliders){
        if(c.dynamic||c.disabled)continue;
        if(x>c.minX-.36&&x<c.maxX+.36&&z>c.minZ-.36&&z<c.maxZ+.36){hit=true;break;}
      }
      pathGridCache[cz*W+cx]=hit?1:0;
    }
  }
  const doorColliders=new Set(doors.map(d=>d.collider));
  const dynamicColliders=colliders.filter(c=>c.dynamic&&!doorColliders.has(c));
  // 鎖門：巡邏校長同 AI 隊友唔可以穿門尋路（會卡死喺門口）；追逐/調查校長會撞開，先准穿
  const lockedDoors=(opts&&opts.throughLocked)?[]:doors.filter(d=>d.locked).map(d=>d.collider);
  const blocked=(cx,cz)=>{
    if(pathGridCache[cz*W+cx])return true;
    const x=ox+cx+.5,z=oz+cz+.5;
    for(const c of dynamicColliders){
      if(c.disabled)continue;
      if(x>c.minX-.36&&x<c.maxX+.36&&z>c.minZ-.36&&z<c.maxZ+.36)return true;
    }
    for(const c of lockedDoors){
      if(x>c.minX-.36&&x<c.maxX+.36&&z>c.minZ-.36&&z<c.maxZ+.36)return true;
    }
    return false;
  };
  let [ax,az]=cell(sx,sz);const [bx,bz]=cell(tx,tz);
  if(blocked(bx,bz)){/* target near wall: still allow */}
  const came=new Map(),gs=new Map(),closed=new Set();
  const key=(x,z)=>x+","+z;
  const heap=[]; // [f,k] binary heap
  const hpush=(f,k)=>{heap.push([f,k]);let i=heap.length-1;
    while(i>0){const par=(i-1)>>1;if(heap[par][0]<=heap[i][0])break;
      const t=heap[par];heap[par]=heap[i];heap[i]=t;i=par;}};
  const hpop=()=>{const top=heap[0],last=heap.pop();
    if(heap.length){heap[0]=last;let i=0;
      for(;;){let l=i*2+1,r=l+1,m=i;
        if(l<heap.length&&heap[l][0]<heap[m][0])m=l;
        if(r<heap.length&&heap[r][0]<heap[m][0])m=r;
        if(m===i)break;const t=heap[m];heap[m]=heap[i];heap[i]=t;i=m;}}
    return top;};
  gs.set(key(ax,az),0);hpush(Math.abs(bx-ax)+Math.abs(bz-az),key(ax,az));
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let guard=0;
  while(heap.length&&guard++<20000){
    const cur=hpop()[1];
    if(closed.has(cur))continue;closed.add(cur);
    const [cx,cz]=cur.split(",").map(Number);
    if(cx===bx&&cz===bz){
      const path=[];let k=cur;
      while(k){const [px,pz]=k.split(",").map(Number);path.unshift({x:ox+px+.5,z:oz+pz+.5});k=came.get(k);}
      return path;
    }
    for(const d of dirs){
      const nx=cx+d[0],nz=cz+d[1];
      if(nx<0||nz<0||nx>=W||nz>=H)continue;
      if(blocked(nx,nz)&&!(nx===bx&&nz===bz))continue;
      if(d[0]&&d[1]&&(blocked(cx+d[0],cz)||blocked(cx,cz+d[1])))continue;
      const nk=key(nx,nz),ng=(gs.get(cur)||0)+(d[0]&&d[1]?1.414:1);
      if(ng<(gs.get(nk)==null?1e9:gs.get(nk))){
        gs.set(nk,ng);came.set(nk,cur);
        hpush(ng+Math.hypot(bx-nx,bz-nz),nk);
      }
    }
  }
  return [{x:tx,z:tz}];
}
