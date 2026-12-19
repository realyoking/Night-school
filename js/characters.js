/* 夜校 Night School v7 — v6 script#3「角色模型」makeAvatar / animateAvatar（v6 第 2384–2461 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 角色模型 ================= */
function makeAvatar(skinId,isGhost,name,modelOverride,opts){
  opts=opts||{};
  const sk=skinOf(skinId),g=new THREE.Group(),fb=new THREE.Group();g.add(fb);
  const ghostly=isGhost||sk.ghostly;
  function m(c){const mm=mat(c,.85).clone();if(ghostly&&!isGhost){mm.transparent=true;mm.opacity=.62;}return mm;}
  const torso=box(fb,0,1.12,0,.62,.78,.34,m(isGhost?(opts.statue?0x5f6d7d:0x1d2c52):sk.body));
  if(sk.heart&&!isGhost){const h=box(fb,0,1.28,-.19,.2,.2,.03,mat(0xe03131,.7),false);h.rotation.z=Math.PI/4;}
  const head=box(fb,0,1.82,0,.52,.52,.5,m(isGhost?(opts.statue?0x5f6d7d:0xcfd4d6):sk.head));
  if(!isGhost)box(fb,0,2.1,.02,.56,.14,.54,m(0x1c1c20)); // hair（校長光頭，唔加）
  if(isGhost){
    [-.13,.13].forEach(x=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.055,10,10),new THREE.MeshStandardMaterial({color:0xff1a1a,emissive:0xff0000,emissiveIntensity:3}));e.position.set(x,1.88,-.26);fb.add(e);});
  }else{
    [-.12,.12].forEach(x=>box(fb,x,1.88,-.26,.07,.1,.02,mat(0x14161c,.6),false));
    if(sk.nose){const n=new THREE.Mesh(new THREE.SphereGeometry(.09,12,12),mat(0xe03131,.5));n.position.set(0,1.78,-.3);fb.add(n);}
    if(sk.crown){box(fb,0,2.24,0,.44,.16,.44,new THREE.MeshStandardMaterial({color:0xffc93c,emissive:0xaa7700,emissiveIntensity:.5,metalness:.7,roughness:.3}));[-.16,0,.16].forEach(x=>box(fb,x,2.4,0,.09,.18,.09,mat(0xffc93c,.35),false));}
    if(sk.antenna){box(fb,0,2.32,0,.04,.3,.04,mat(0x59636e,.4),false);const b=new THREE.Mesh(new THREE.SphereGeometry(.07,10,10),new THREE.MeshStandardMaterial({color:0x5dff9d,emissive:0x2fae62,emissiveIntensity:2}));b.position.y=2.5;fb.add(b);}
  }
  function limb(x,y,len,c){const pivot=new THREE.Group();pivot.position.set(x,y,0);const mesh=box(pivot,0,-len/2,0,.17,len,.19,m(c));fb.add(pivot);return pivot;}
  const armL=limb(-.42,1.44,.72,isGhost?(opts.statue?0x5f6d7d:0x1d2c52):sk.body),armR=limb(.42,1.44,.72,isGhost?(opts.statue?0x5f6d7d:0x1d2c52):sk.body);
  const legL=limb(-.17,.74,.74,isGhost?(opts.statue?0x5f6d7d:0x1d2c52):sk.legs),legR=limb(.17,.74,.74,isGhost?(opts.statue?0x5f6d7d:0x1d2c52):sk.legs);
  let label=null;
  if(name){
    const tex=canvasTex(256,56,(c)=>{c.font="bold 34px sans-serif";c.textAlign="center";c.shadowColor="#000";c.shadowBlur=6;c.fillStyle=isGhost?"#ff7b7b":"#ffffff";c.fillText(name,128,40);});
    label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
    label.scale.set(1.7,.37,1);label.position.y=isGhost?2.74:2.55;g.add(label);
  }
  scene.add(g);
  const av={group:g,fallback:fb,armL:armL,armR:armR,legL:legL,legR:legR,walkPhase:Math.random()*6,
    isGhost:!!isGhost,statue:!!opts.statue,modelKey:modelOverride||(isGhost?(opts.statue?"ghost":"principal"):(sk.model||"char-student")),
    model:null,mixer:null,actions:null,currentAction:null,mascot:null,attackT:0};
  if(isGhost&&opts.statue)av.mascot=addMascotParts(g,true); // 真校長模型唔再套藍色吉祥物部件，雕像保留石像造型
  liveAvatars.add(av);
  tryAttachAvatar(av);
  return av;
}
function playAvatarAttack(av){
  if(!av)return;
  if(av.mascot)av.mascot.armR.rotation.x=-2.4; // 雕像/後備：舉起長手
  const act=av.actions&&av.actions.attack;
  if(act){
    act.setLoop(THREE.LoopOnce,1);act.clampWhenFinished=true;
    av.attackT=act.getClip().duration/1.55;
    if(av.currentAction===act){act.reset();act.play();}
  }
}
function animateAvatar(av,speed,dt){
  if(av.attackT>0)av.attackT-=dt;
  if(av.mascot){
    av.walkPhase+=dt*(1.2+speed*1.9);
    const sway=speed>.25?Math.sin(av.walkPhase)*.55:Math.sin(av.walkPhase)*.08;
    av.mascot.armL.rotation.x=sway;av.mascot.armR.rotation.x=-sway;
    av.mascot.head.rotation.z=Math.sin(av.walkPhase*.55)*.09;
    av.mascot.head.rotation.x=speed>.25?.14:.05; // 低頭望住你
  }
  if(av.mixer&&av.actions){
    // 校長模型動作：idle / walk / run / attack（揮爪期間優先播 attack）
    const want=(av.attackT>0&&av.actions.attack)?"attack"
      :speed<.25?"idle"
      :av.modelKey==="principal"?(speed>3.35?"run":"walk")
      :(av.isGhost||speed>4.3)?"sprint":"walk";
    const act=av.actions[want]||av.actions.run||av.actions.sprint||av.actions.walk||av.actions.idle;
    if(act&&act!==av.currentAction){
      act.reset();act.fadeIn(.18);act.play();
      if(av.currentAction)av.currentAction.fadeOut(.18);
      av.currentAction=act;
    }
    if(act)act.timeScale=want==="attack"?1.55:want==="idle"?1:Math.max(.7,Math.min(1.7,speed/(want==="run"?3.9:3.1)));
    av.mixer.update(dt);
    if(av.statue)av.group.position.y=.42;
    else if(av.isGhost)av.group.position.y=speed>.25?Math.abs(Math.sin(av.walkPhase))*.045:0;
    return;
  }
  av.walkPhase+=dt*(2+speed*2.6);
  const sw=speed>.25?Math.sin(av.walkPhase)*.65:Math.sin(av.walkPhase)*.04;
  av.armL.rotation.x=sw;av.armR.rotation.x=-sw;av.legL.rotation.x=-sw;av.legR.rotation.x=sw;
  av.group.position.y=av.statue?.42:(speed>.25?Math.abs(Math.sin(av.walkPhase))*.05:0);
}
