/* 夜校 Night School v7 — v6 script#3「模型磚塊」+「互動房門」（v6 第 1243–1435 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 模型磚塊（牆/地板/圍欄等重複模型用 InstancedMesh） =================
   每一塊都係真 GLB 模型；載入前/失敗先顯示後備平面，載入後自動隱藏。 */
const tileSets={};
function getTileSet(id,model,opts){
  if(!tileSets[id]){
    const fb=new THREE.Group();scene.add(fb);
    tileSets[id]={id:id,model:model,opts:opts||{},list:[],fallback:fb,built:false};
  }
  return tileSets[id];
}
function addTile(id,model,opts,x,y,z,ry,sx,sy,sz){
  getTileSet(id,model,opts).list.push({x:x,y:y,z:z,ry:ry,sx:sx,sy:sy,sz:sz});
}
function buildTileSet(set){
  const gltf=loadedModels[set.model];
  if(!gltf||set.built||!set.list.length)return;
  set.built=true;
  const src=gltf.scene;src.updateMatrixWorld(true);
  const bb=new THREE.Box3().setFromObject(src);
  const c=bb.getCenter(new THREE.Vector3());
  const meshes=[];src.traverse(o=>{if(o.isMesh)meshes.push(o);});
  meshes.forEach(m=>{
    const material=matteMaterial(m.material,set.opts);
    const inst=new THREE.InstancedMesh(m.geometry,material,set.list.length);
    const M=new THREE.Matrix4(),T=new THREE.Matrix4(),R=new THREE.Matrix4(),S=new THREE.Matrix4(),C=new THREE.Matrix4();
    set.list.forEach((t,i)=>{
      T.makeTranslation(t.x,t.y,t.z);R.makeRotationY(t.ry);S.makeScale(t.sx,t.sy,t.sz);
      C.makeTranslation(-c.x,-bb.min.y,-c.z);
      M.copy(T).multiply(R).multiply(S).multiply(C).multiply(m.matrixWorld);
      inst.setMatrixAt(i,M);
    });
    inst.castShadow=set.opts.shadow!==false;inst.receiveShadow=true;
    inst.instanceMatrix.needsUpdate=true;
    scene.add(inst);
  });
  set.fallback.visible=false;
}
/* 一段牆 = 一排 Building Kit 牆磚模型（plain / window / doorway）+ 碰撞 */
function wallRun(x1,z1,x2,z2,opts){
  opts=opts||{};
  const h=opts.h||3.4,y0=opts.y0||0;
  const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),alongX=Math.abs(dx)>Math.abs(dz);
  const ry=alongX?Math.PI/2:0;
  const tileW=opts.tileW||2,n=Math.max(1,Math.round(L/tileW)),w=L/n;
  for(let i=0;i<n;i++){
    const cx=x1+dx*(i+.5)/n,cz=z1+dz*(i+.5)/n;
    let model=opts.model||"wall";
    if(opts.pattern==="window")model=(i%2===0)?"wall-window":"wall";
    const id=model+"|"+(opts.variant||"in");
    const set=getTileSet(id,model,{tint:opts.tint,shadow:false,roughVar:true});
    addTile(id,model,{tint:opts.tint,shadow:false,roughVar:true},cx,y0,cz,ry,model==="wall"?3:1.6,h/2.4,w/2);
    box(set.fallback,cx,y0+h/2,cz,alongX?w:.34,h,alongX?.34:w,mat(opts.fallbackColor||0x39434e,.95),false);
  }
  if(opts.collider!==false&&y0===0){
    const aabb=(ax,az,bx,bz)=>({minX:Math.min(ax,bx)-(alongX?0:.17),maxX:Math.max(ax,bx)+(alongX?0:.17),
      minZ:Math.min(az,bz)-(alongX?.17:0),maxZ:Math.max(az,bz)+(alongX?.17:0)});
    if(opts.gap){
      const g=opts.gap/2,mx=(x1+x2)/2,mz=(z1+z2)/2,ux=dx/L,uz=dz/L;
      const c1=aabb(x1,z1,mx-ux*g,mz-uz*g),c2=aabb(mx+ux*g,mz+uz*g,x2,z2);
      colliders.push(c1,c2);sightBlockers.push(c1,c2);
    }else{const c=aabb(x1,z1,x2,z2);colliders.push(c);sightBlockers.push(c);}
  }
}
/* 一段圍欄 = Graveyard Kit 鐵欄模型 + 磚基座模型 + 碰撞 */
function fenceRun(x1,z1,x2,z2){
  const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),alongX=Math.abs(dx)>Math.abs(dz);
  const ry=alongX?0:Math.PI/2;
  const n=Math.max(1,Math.round(L/2)),w=L/n;
  const fenceSet=getTileSet("iron-fence|out","iron-fence",{tint:0x8d9aa8,shadow:false});
  const brickSet=getTileSet("brick-wall|out","brick-wall",{tint:0x9a6a58,shadow:false});
  for(let i=0;i<n;i++){
    const cx=x1+dx*(i+.5)/n,cz=z1+dz*(i+.5)/n;
    addTile("iron-fence|out","iron-fence",{tint:0x8d9aa8,shadow:false},cx,.45,cz,ry,w,2.56,2);
    addTile("brick-wall|out","brick-wall",{tint:0x9a6a58,shadow:false},cx,0,cz,ry,w,.62,1.7);
    box(fenceSet.fallback,cx,1.35,cz,alongX?w:.16,2.7,alongX?.16:w,mat(0x2c343c,.9),false);
    box(brickSet.fallback,cx,.22,cz,alongX?w:.5,.45,alongX?.5:w,mat(0x5d4038,.95),false);
  }
  colliders.push({minX:Math.min(x1,x2)-(alongX?0:.2),maxX:Math.max(x1,x2)+(alongX?0:.2),
    minZ:Math.min(z1,z2)-(alongX?.2:0),maxZ:Math.max(z1,z2)+(alongX?.2:0)});
}
/* 招牌：plating 模型做底板 + Canvas 文字面 */
function signBoard(x,y,z,ry,w,h,draw,tint){
  const nx=Math.sin(ry),nz=Math.cos(ry);
  addProp("plating",x-nx*.08,y-h/2,z-nz*.08,ry+Math.PI/2,h,"h",
    {tint:tint==null?0x6a4436:tint,stretch:[1,1,w/(2*h)],fallbackColor:0x2a1c14,shadow:false});
  const tex=canvasTex(512,Math.max(64,Math.round(512*h/w)),draw);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));
  m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);
  return m;
}

/* 吉祥物海報：鮮色底 + 長臂校長大頭笑臉（同黑校舍形成對比） */
function drawMascotPoster(g,w,h,title,sub,bg){
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.fillStyle="rgba(255,255,255,.92)";g.fillRect(14,14,w-28,h-28);
  g.fillStyle=bg;g.fillRect(24,24,w-48,h-48);
  // 長手
  g.strokeStyle="#2745a8";g.lineWidth=w*.075;g.lineCap="round";
  g.beginPath();g.moveTo(w*.24,h*.42);g.quadraticCurveTo(w*.05,h*.66,w*.14,h*.9);g.stroke();
  g.beginPath();g.moveTo(w*.76,h*.42);g.quadraticCurveTo(w*.95,h*.66,w*.86,h*.9);g.stroke();
  g.fillStyle="#ffd23c";
  g.beginPath();g.arc(w*.14,h*.91,w*.055,0,7);g.fill();
  g.beginPath();g.arc(w*.86,h*.91,w*.055,0,7);g.fill();
  // 大頭
  g.fillStyle="#2f55c4";g.beginPath();g.ellipse(w/2,h*.4,w*.27,h*.3,0,0,7);g.fill();
  g.fillStyle="#f4e7c8";g.beginPath();g.ellipse(w/2,h*.45,w*.19,h*.215,0,0,7);g.fill();
  g.fillStyle="#fff";
  g.beginPath();g.ellipse(w*.43,h*.36,w*.055,h*.075,0,0,7);g.fill();
  g.beginPath();g.ellipse(w*.57,h*.36,w*.055,h*.075,0,0,7);g.fill();
  g.fillStyle="#111";
  g.beginPath();g.ellipse(w*.43,h*.375,w*.024,h*.042,0,0,7);g.fill();
  g.beginPath();g.ellipse(w*.57,h*.375,w*.024,h*.042,0,0,7);g.fill();
  // 大笑口 + 牙
  g.fillStyle="#2a0808";g.beginPath();
  g.moveTo(w*.34,h*.5);g.quadraticCurveTo(w/2,h*.72,w*.66,h*.5);
  g.quadraticCurveTo(w/2,h*.63,w*.34,h*.5);g.fill();
  g.strokeStyle="#fff8e6";g.lineWidth=Math.max(3,w*.012);g.beginPath();
  for(let i=0;i<=6;i++){const x=w*(.37+i*.043);g.moveTo(x,h*.525);g.lineTo(x+w*.02,h*.575);g.lineTo(x+w*.04,h*.525);}
  g.stroke();
  // 紅煲呔
  g.fillStyle="#d92b31";
  g.beginPath();g.moveTo(w/2,h*.76);g.lineTo(w*.4,h*.715);g.lineTo(w*.4,h*.805);g.closePath();g.fill();
  g.beginPath();g.moveTo(w/2,h*.76);g.lineTo(w*.6,h*.715);g.lineTo(w*.6,h*.805);g.closePath();g.fill();
  g.fillStyle="#fff";g.textAlign="center";
  g.font="900 "+Math.round(w*.105)+"px sans-serif";g.fillText(title,w/2,h*.9);
  g.font="700 "+Math.round(w*.052)+"px sans-serif";g.fillText(sub,w/2,h*.955);
}
/* ================= 互動房門（雙葉門，開/閂有碰撞，彩色鎖門） ================= */
function makeDoor(x,z,axis,name,opts){
  opts=opts||{};
  const swing=opts.swing||1; // axis x: -1 向北開 / +1 向南開；axis z: +1 向東開
  const leaves=[];
  [-1,1].forEach(side=>{
    const pivot=new THREE.Group();
    if(axis==="x")pivot.position.set(x+side*.99,0,z);else pivot.position.set(x,0,z+side*.99);
    scene.add(pivot);
    const off=-side*.495;
    const panel=addProp("door-panel",axis==="x"?off:0,0,axis==="x"?0:off,
      axis==="x"?Math.PI/2:0,2.12,"h",
      {parent:pivot,tint:opts.lock?LOCK_COLORS[opts.lock].hex:0xc09a72,fallbackColor:opts.lock?LOCK_COLORS[opts.lock].hex:0x5d4a33});
    // 門邊色條 + 門柄：鎖門一眼睇到顏色，普通門金色柄
    const stripeMat=new THREE.MeshStandardMaterial({color:opts.lock?LOCK_COLORS[opts.lock].hex:0xd9a441,
      emissive:opts.lock?LOCK_COLORS[opts.lock].hex:0x664d00,emissiveIntensity:opts.lock?.55:.25,roughness:.7});
    const stripeW=opts.lock?.92:.13;
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(axis==="x"?stripeW:.07,2.02,axis==="x"?.07:stripeW),stripeMat);
    const stripeOff=opts.lock?off:-side*.1;
    stripe.position.set(axis==="x"?stripeOff:0,1.06,axis==="x"?0:stripeOff);pivot.add(stripe);
    const knob=new THREE.Mesh(new THREE.SphereGeometry(.055,10,10),stripeMat);
    knob.position.set(axis==="x"?-side*.12:.09,1.02,axis==="x"?.09:-side*.12);pivot.add(knob);
    leaves.push({pivot:pivot,side:side});
  });
  const collider=axis==="x"
    ?{minX:x-1,maxX:x+1,minZ:z-.2,maxZ:z+.2,dynamic:true}
    :{minX:x-.2,maxX:x+.2,minZ:z-1,maxZ:z+1,dynamic:true};
  colliders.push(collider);sightBlockers.push(collider);
  const door={id:doors.length,x:x,z:z,axis:axis,name:name,lock:opts.lock||null,locked:!!opts.lock,
    open:false,open01:0,leaves:leaves,collider:collider,swing:swing,ghostTimer:0,botTimer:0};
  doors.push(door);
  return door;
}
function setDoor(door,open,opts){
  opts=opts||{};
  if(door.open===open&&!opts.force)return;
  door.open=open;door.ghostTimer=0;
  if(!opts.silent){
    sCreak(panTo(door.x,door.z),Math.max(.05,distVol(Math.hypot(G.x-door.x,G.z-door.z),18,.16)));
    if(opts.slam){sSlam(panTo(door.x,door.z),.2);noiseBurst(.3,.18,600,panTo(door.x,door.z));}
  }
  if(G.mode==="mp"&&!opts.fromSync&&typeof mpSyncDoor==="function")mpSyncDoor(door);
  refreshInteractPrompt();
}
function doorBlockedBySomeone(door){
  const near=(x,z)=>Math.abs(x-door.x)<(door.axis==="x"?1.15:.75)&&Math.abs(z-door.z)<(door.axis==="x"?.75:1.15);
  if(near(G.x,G.z))return true;
  if(aiGhost&&near(aiGhost.x,aiGhost.z))return true;
  return bots.some(b=>b.alive&&near(b.x,b.z));
}
function updateDoors(dt){
  doors.forEach(door=>{
    const target=door.open?1:0;
    if(door.open01!==target){
      const step=dt*2.6;
      door.open01+=Math.sign(target-door.open01)*Math.min(step,Math.abs(target-door.open01));
      const ang=door.open01*1.82;
      door.leaves.forEach(l=>{
        // axis x 北開(swing=-1)/南開(+1)；axis z 東開(swing=+1)
        l.pivot.rotation.y=door.axis==="x"?(-l.side*-door.swing)*ang:(-l.side*door.swing)*ang;
      });
    }
    // 碰撞跟門狀態：開到過半先放行；閂門時有人企喺門口就等佢行開先實體化
    door.collider.disabled=door.open01>.5||(!door.open&&door.open01>.32&&doorBlockedBySomeone(door));
  });
}
