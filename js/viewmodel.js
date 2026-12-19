/* 夜校 Night School v7 — v6 script#4「第一身手臂 Viewmodel」（v6 第 2831–3005 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 第一身手臂 Viewmodel（獨立圖層渲染，唔穿牆） =================
   學生：右手揸電筒（袖色跟解鎖 skin），行路 bob、互動伸手掂。
   校長：長臂蒼白手 + 利爪，攻擊揮爪橫掃畫面。
   用第二個 scene + clearDepth 疊上去，永遠唔會穿牆/俾傢俬遮。 */
let vmScene=null,vmCamera=null,vmSurv=null,vmBoss=null,vmMats=null,vmLens=null,vmGlow=null,vmLight=null;
let vmBossFingers=[],vmSurvFingers=null,vmCuff=null;
let vmReachT=0,vmReachDur=.46,vmReachKind="",vmMoveSm=0,vmLagX=0,vmLagY=0,vmLastYaw=0,vmLastPitch=0;
let vmSkinId="",vmTorchId="";
function vmTouch(kind){
  if(!G.playing||!G.alive)return;
  vmReachKind=kind||"use";
  vmReachDur=kind==="torch"?.3:.48;
  vmReachT=vmReachDur;
}
function vmLimb(parent,ax,ay,az,bx,by,bz,r1,r2,material){
  const a=new THREE.Vector3(ax,ay,az),b=new THREE.Vector3(bx,by,bz);
  const dir=b.clone().sub(a),len=dir.length();
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,len,12),material);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  parent.add(m);return m;
}
function vmBall(parent,x,y,z,sx,sy,sz,material){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),material);
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
}
function buildViewmodel(){
  vmScene=new THREE.Scene();
  vmCamera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.01,6);
  vmScene.add(new THREE.AmbientLight(0x8fa3c4,.85));
  const key=new THREE.DirectionalLight(0xfff0d8,1.15);key.position.set(-1.2,1.6,.8);vmScene.add(key);
  const rim=new THREE.DirectionalLight(0xff5a4a,.5);rim.position.set(1.4,-.4,-1);vmScene.add(rim);
  vmLight=new THREE.PointLight(0xfff2d8,0,2.4,1.6);vmLight.position.set(.25,-.25,-.95);vmScene.add(vmLight);
  const std=(c,r,extra)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?.85:r,metalness:0},extra||{}));
  vmMats={
    sleeve:std(0x2b4a7a,.9),skin:std(0xf2c79b,.75),cuff:std(0x1c3358,.9),
    bossSleeve:std(0x1d2c52,.92),bossSkin:std(0xcfd4d6,.8),claw:std(0x2a2226,.55),
    torchBody:std(0x23272e,.5,{metalness:.55}),torchHead:std(0x3a4048,.42,{metalness:.65})
  };
  /* --- 學生手 + 電筒 --- */
  vmSurv=new THREE.Group();vmScene.add(vmSurv);
  vmLimb(vmSurv,.32,-.36,.32,.155,-.175,.185,.088,.07,vmMats.sleeve);       // 袖
  vmCuff=vmLimb(vmSurv,.175,-.195,.205,.14,-.16,.17,.074,.07,vmMats.cuff); // 袖口
  vmLimb(vmSurv,.155,-.175,.185,.02,-.025,.055,.056,.044,vmMats.skin);     // 前臂
  vmBall(vmSurv,0,-.012,.012,.076,.06,.092,vmMats.skin);                   // 手掌
  // 電筒（沿 -Z 指向畫面中心）
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(.034,.037,.23,16),vmMats.torchBody);
  handle.rotation.x=Math.PI/2;handle.position.set(0,.008,-.045);vmSurv.add(handle);
  const head=new THREE.Mesh(new THREE.CylinderGeometry(.058,.04,.085,18),vmMats.torchHead);
  head.rotation.x=Math.PI/2;head.position.set(0,.008,-.195);vmSurv.add(head);
  vmLens=new THREE.Mesh(new THREE.CircleGeometry(.05,20),
    new THREE.MeshBasicMaterial({color:0xfff2d8}));
  vmLens.position.set(0,.008,-.239);vmLens.rotation.y=Math.PI;vmSurv.add(vmLens);
  const glowTex=canvasTex(128,128,c=>{const gr=c.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,"rgba(255,255,255,.95)");gr.addColorStop(.35,"rgba(255,255,255,.32)");
    gr.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=gr;c.fillRect(0,0,128,128);});
  vmGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xfff2d8,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,opacity:.85}));
  vmGlow.scale.set(.42,.42,1);vmGlow.position.set(0,.008,-.27);vmSurv.add(vmGlow);
  // 手指揸住電筒柄（互動伸手時會張開）
  vmSurvFingers=new THREE.Group();vmSurv.add(vmSurvFingers);
  [-.105,-.068,-.031,.006].forEach(z=>{
    vmLimb(vmSurvFingers,-.052,.038,z,-.012,.062,z,.017,.016,vmMats.skin);
    vmLimb(vmSurvFingers,-.012,.062,z,.042,.018,z,.016,.014,vmMats.skin);
    vmBall(vmSurvFingers,.045,.012,z,.017,.017,.017,vmMats.skin);
  });
  vmLimb(vmSurvFingers,.062,-.03,.055,.05,.03,-.028,.018,.015,vmMats.skin); // 拇指
  /* --- 校長長臂 + 利爪 --- */
  vmBoss=new THREE.Group();vmScene.add(vmBoss);
  vmLimb(vmBoss,.44,-.48,.36,.235,-.255,.215,.112,.088,vmMats.bossSleeve); // 西裝袖
  vmLimb(vmBoss,.265,-.285,.24,.225,-.245,.205,.094,.09,
    new THREE.MeshStandardMaterial({color:0xe8e2d2,roughness:.9}));        // 白恤衫袖口
  vmLimb(vmBoss,.235,-.255,.215,.03,-.03,.06,.066,.05,vmMats.bossSkin);    // 蒼白長前臂
  vmBall(vmBoss,0,-.015,.01,.102,.086,.125,vmMats.bossSkin);               // 大手掌
  vmBossFingers=[];
  [-.078,-.027,.027,.078].forEach((x,i)=>{
    const f=new THREE.Group();f.position.set(x,.012,-.085);vmBoss.add(f);
    const len=1-(Math.abs(i-1.5)*.09);
    vmLimb(f,0,0,0,0,-.02,-.135*len,.027,.02,vmMats.bossSkin);
    vmLimb(f,0,-.02,-.135*len,0,-.062,-.235*len,.02,.014,vmMats.bossSkin);
    const claw=new THREE.Mesh(new THREE.ConeGeometry(.017,.12,10),vmMats.claw);
    claw.position.set(0,-.082,-.285*len);claw.rotation.x=-Math.PI/2-.42;f.add(claw);
    vmBossFingers.push(f);
  });
  const thumb=new THREE.Group();thumb.position.set(.095,-.03,-.02);vmBoss.add(thumb);
  vmLimb(thumb,0,0,0,.035,-.03,-.11,.026,.019,vmMats.bossSkin);
  vmLimb(thumb,.035,-.03,-.11,.045,-.07,-.19,.019,.013,vmMats.bossSkin);
  const tclaw=new THREE.Mesh(new THREE.ConeGeometry(.016,.1,10),vmMats.claw);
  tclaw.position.set(.048,-.09,-.235);tclaw.rotation.x=-Math.PI/2-.42;thumb.add(tclaw);
  vmBossFingers.push(thumb);
  vmSkinId="";vmTorchId="";
}
function renderFrame(){
  renderer.render(scene,camera);
  if(!G.playing||!G.alive||G.hidden||G.crawlT>0)return; // 選單/觀戰/匿櫃/爬管唔顯示手
  if(!vmScene)buildViewmodel();
  renderer.autoClear=false;
  renderer.clearDepth(); // 手永遠喺最前，唔穿牆
  renderer.render(vmScene,vmCamera);
  renderer.autoClear=true;
}
function updateViewmodel(dt,now,moving,running){
  if(!vmScene)buildViewmodel();
  const aspect=innerWidth/innerHeight;
  if(Math.abs(vmCamera.aspect-aspect)>.01){vmCamera.aspect=aspect;vmCamera.updateProjectionMatrix();}
  // skin / 電筒色跟解鎖同步
  if(vmSkinId!==save.skin){
    vmSkinId=save.skin;const sk=skinOf(save.skin);
    vmMats.sleeve.color.setHex(sk.body);vmMats.skin.color.setHex(sk.head);
    vmMats.cuff.color.setHex(sk.id==="king"?0xd9a441:sk.body).multiplyScalar(sk.id==="king"?1:.62);
    const ghostly=!!sk.ghostly;
    [vmMats.sleeve,vmMats.skin,vmMats.cuff].forEach(m=>{
      m.transparent=ghostly;m.opacity=ghostly?.72:1;});
    vmMats.skin.metalness=sk.id==="robot"?.55:0;
    vmMats.skin.roughness=sk.id==="robot"?.42:.75;
  }
  if(vmTorchId!==save.torch){
    vmTorchId=save.torch;const c=torchOf(save.torch).color;
    vmLens.material.color.setHex(c);vmGlow.material.color.setHex(c);vmLight.color.setHex(c);
  }
  const isBoss=G.role==="ghost";
  vmSurv.visible=!isBoss;vmBoss.visible=isBoss;
  // 郁動 bob + 呼吸 + 轉鏡滯後（手跟唔切鏡頭嗰種真實感）
  vmMoveSm+=(((moving)?1:0)-vmMoveSm)*Math.min(1,dt*8);
  let dyaw=G.yaw-vmLastYaw;
  while(dyaw>Math.PI)dyaw-=Math.PI*2;while(dyaw<-Math.PI)dyaw+=Math.PI*2;
  const lagTx=Math.max(-.1,Math.min(.1,-dyaw/Math.max(dt,.008)*.03));
  const lagTy=Math.max(-.07,Math.min(.07,(G.pitch-vmLastPitch)/Math.max(dt,.008)*.022));
  vmLagX+=(lagTx-vmLagX)*Math.min(1,dt*7);
  vmLagY+=(lagTy-vmLagY)*Math.min(1,dt*7);
  vmLastYaw=G.yaw;vmLastPitch=G.pitch;
  const bobAmp=vmMoveSm*(running?1.75:G.crouch?.55:1);
  const bobY=Math.sin(G.bobPhase||0)*.02*bobAmp+Math.sin(now*.0016)*.005;
  const bobX=Math.cos((G.bobPhase||0)*.5)*.013*bobAmp;
  // 互動伸手
  let reach=0;
  if(vmReachT>0){vmReachT=Math.max(0,vmReachT-dt);
    reach=Math.sin(Math.PI*(1-vmReachT/vmReachDur));reach*=reach;}
  const bx=aspect<.8?.235:aspect<1.25?.30:.365;
  const crouchDrop=G.crouch?-.055:0;
  if(!isBoss){
    const itemLike=["item","pickup","fuse","drop"].indexOf(vmReachKind)>=0;
    const torchFlick=vmReachKind==="torch"?reach:0;
    vmSurv.position.set(
      bx+bobX+vmLagX-reach*.17,
      -.345+bobY+vmLagY+crouchDrop+reach*(itemLike?-.05:.075),
      -.66-reach*(itemLike?.34:.27)-torchFlick*.02);
    vmSurv.rotation.set(-.12-reach*.55+vmLagY*1.4,-.18+vmLagX*1.6,.1+torchFlick*.55+bobX*1.2);
    if(vmSurvFingers)vmSurvFingers.rotation.x=-reach*.85; // 伸手時手指張開去掂
    const lit=G.torchOn&&G.battery>0&&flash&&flash.intensity>0;
    vmLens.material.color.setHex(lit?torchOf(save.torch).color:0x2c3138);
    vmGlow.visible=lit;vmLight.intensity=lit?1.15:0;
  }else{
    // 校長揮爪：蓄力後拉 -> 橫掃 -> 收返
    let sx=0,sy=0,rz=0,spread=.25;
    if(G.attackSwingT>0){
      const p=Math.max(0,Math.min(1,1-G.attackSwingT/.42));
      if(p<.18){const q=p/.18;sx=.15*q;sy=.11*q;rz=-.38*q;spread=.25+.4*q;}
      else if(p<.55){const q=(p-.18)/.37,e=1-Math.pow(1-q,3);
        sx=.15-.82*e;sy=.11-.24*e;rz=-.38+1.25*e;spread=.65+.55*e;}
      else{const q=(p-.55)/.45,e=q*q*(3-2*q);
        sx=-.67*(1-e);sy=-.13*(1-e);rz=.87*(1-e);spread=1.2-.95*e;}
    }
    vmBoss.position.set(bx+.06+bobX*1.3+vmLagX+sx-reach*.2,
      -.40+bobY*1.25+vmLagY+sy+reach*.09,
      -.72-reach*.3-(G.attackSwingT>0?.14:0));
    vmBoss.rotation.set(-.08-reach*.5+vmLagY*1.4,-.14+vmLagX*1.6,.16+rz+bobX*1.4);
    vmBossFingers.forEach((f,i)=>{
      f.rotation.y=(i-1.5)*.16*spread;
      f.rotation.x=-.18*spread+reach*-.3;
    });
    vmLight.intensity=0;
  }
}
