/* 夜校 Night School v7 — v6 script#3 buildSchool() 地圖建造（14 房/走廊/操場/校門）（v6 第 1473–2383 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
function buildSchool(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x02040a);
  scene.fog=new THREE.FogExp2(0x02040a,.026);
  camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,260);
  /* 學校安全畫質（WebGL，唔用 WebGPU，Google Sites 嵌入都行）：
     ACES 電影色調 + sRGB + FogExp2 + PCF 軟陰影 + 程序化環境光；
     冇重 HDRI、冇 lightmap 烘焙、冇重後製，FPS 低自動降級。 */
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  renderer.setSize(innerWidth,innerHeight);
  qualityTier=matchMedia("(pointer:coarse)").matches?1:2;
  renderer.setPixelRatio(Math.min(devicePixelRatio,qualityTier===2?1.35:1.1));
  renderer.shadowMap.enabled=true;
  try{
    const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");
    const gpu=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):"";
    if(/swiftshader|llvmpipe|software|angle \(google/i.test(gpu)
      ||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2)){
      qualityTier=0;
      renderer.setPixelRatio(.7);
      renderer.shadowMap.enabled=false;
    }
  }catch(e){}
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  // 程序化環境光（PMREM 細場景：月光窗 + 暖燈），金屬/玻璃唔會全黑，唔使下載 HDRI
  // 延遲生成唔阻載入；低畫質（學校舊電腦/軟件渲染）直接跳過
  setTimeout(()=>{try{
    if(qualityTier===0)return;
    const envScene=new THREE.Scene();
    envScene.background=new THREE.Color(0x0a1226);
    const win=new THREE.Mesh(new THREE.PlaneGeometry(6,4),
      new THREE.MeshBasicMaterial({color:0x8fb2e8}));
    win.position.set(-6,4,-4);win.lookAt(0,1,0);envScene.add(win);
    const lamp=new THREE.Mesh(new THREE.PlaneGeometry(3,2),
      new THREE.MeshBasicMaterial({color:0xffc06a}));
    lamp.position.set(6,3,3);lamp.lookAt(0,1,0);envScene.add(lamp);
    const floorGlow=new THREE.Mesh(new THREE.PlaneGeometry(10,10),
      new THREE.MeshBasicMaterial({color:0x1c2a1e}));
    floorGlow.rotation.x=-Math.PI/2;floorGlow.position.y=-2;envScene.add(floorGlow);
    const pmrem=new THREE.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(envScene,.04).texture;
    pmrem.dispose();
  }catch(e){/* 環境光失敗唔影響遊戲 */}},900);
  $("game").appendChild(renderer.domElement);
  addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

  ambientLight=new THREE.AmbientLight(0x2c3a52,.34);scene.add(ambientLight);
  hemiLight=new THREE.HemisphereLight(0x33455f,0x05070a,.3);scene.add(hemiLight);
  const moon=new THREE.DirectionalLight(0x7d97c4,.22);moon.position.set(-40,46,-30);scene.add(moon);
  playerGlow=new THREE.PointLight(0xffe2b0,2.6,5.6,1.9);scene.add(playerGlow);

  /* ---- 夜空：漸變天幕 + 星 + 月亮 ---- */
  const skyTex=canvasTex(64,512,(g)=>{
    const gr=g.createLinearGradient(0,0,0,512);
    gr.addColorStop(0,"#02040c");gr.addColorStop(.55,"#0a1226");gr.addColorStop(.82,"#1c2a44");gr.addColorStop(1,"#33222a");
    g.fillStyle=gr;g.fillRect(0,0,64,512);
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(150,24,16),
    new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false}));
  scene.add(sky);
  const starGeo=new THREE.BufferGeometry(),starPos=[];
  for(let i=0;i<900;i++){
    const a=Math.random()*Math.PI*2,e=Math.random()*Math.PI*.48+.06,r=140;
    starPos.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r);
  }
  starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPos,3));
  const starTex=canvasTex(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);
    gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.4,"rgba(220,232,255,.7)");gr.addColorStop(1,"rgba(220,232,255,0)");
    g.fillStyle=gr;g.fillRect(0,0,32,32);});
  const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,map:starTex,
    transparent:true,depthWrite:false,fog:false,opacity:.9}));
  scene.add(stars);
  const moonTex=canvasTex(256,256,(g)=>{
    const gr=g.createRadialGradient(128,128,40,128,128,128);
    gr.addColorStop(0,"rgba(240,244,255,.95)");gr.addColorStop(.42,"rgba(215,226,248,.9)");
    gr.addColorStop(.5,"rgba(170,190,230,.28)");gr.addColorStop(1,"rgba(170,190,230,0)");
    g.fillStyle=gr;g.fillRect(0,0,256,256);
    g.fillStyle="rgba(190,200,220,.5)";
    [[105,100,17],[150,140,12],[122,162,9],[158,96,8]].forEach(c=>{g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.fill();});
  });
  const moonSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,transparent:true,fog:false,depthWrite:false}));
  moonSpr.position.set(-105,58,-48);moonSpr.scale.set(34,34,1);scene.add(moonSpr);

  /* ---- 地面：全部模型磚（草地 / 石路 / 馬路 / 室內地板 / 天花） ---- */
  const grassSet=getTileSet("grass-tile|out","grass-tile",{tint:0x39543e,shadow:false});
  const gfb=new THREE.Mesh(new THREE.PlaneGeometry(150,84),mat(0x16241a,1));
  gfb.rotation.x=-Math.PI/2;gfb.position.set(4,-.04,0);gfb.receiveShadow=true;grassSet.fallback.add(gfb);
  for(let x=-66;x<=78;x+=4)for(let z=-38;z<=38;z+=4)
    addTile("grass-tile|out","grass-tile",{tint:0x39543e,shadow:false},x,-.02,z,0,4,1,4);
  const pathSet=getTileSet("path-tile|out","path-tile",{tint:0x646a62,shadow:false});
  const pfb=new THREE.Mesh(new THREE.PlaneGeometry(28,4),mat(0x3d382e,1));
  pfb.rotation.x=-Math.PI/2;pfb.position.set(-42,.005,0);pfb.receiveShadow=true;pathSet.fallback.add(pfb);
  for(let x=-55;x<=-29;x+=2)[-1,1].forEach(z=>
    addTile("path-tile|out","path-tile",{tint:0x646a62,shadow:false},x,0,z,0,2,1,2));
  const roadSet=getTileSet("road-tile|out","road-tile",{tint:0x6a7480,shadow:false});
  const rfb=new THREE.Mesh(new THREE.PlaneGeometry(2.4,84),mat(0x1c2026,1));
  rfb.rotation.x=-Math.PI/2;rfb.position.set(-58,.002,0);rfb.receiveShadow=true;roadSet.fallback.add(rfb);
  for(let z=-37;z<=37;z+=2)
    addTile("road-tile|out","road-tile",{tint:0x6a7480,shadow:false},-58,.01,z,Math.PI/2,2,1,2);
  const floorSet=getTileSet("floor-tile|in","floor-tile",{tint:0x4d5d6e,shadow:false,roughVar:true});
  const ffb=new THREE.Mesh(new THREE.PlaneGeometry(98,50),mat(0x232a31,.9));
  ffb.rotation.x=-Math.PI/2;ffb.position.set(18,-.01,0);ffb.receiveShadow=true;floorSet.fallback.add(ffb);
  for(let x=-29;x<=65;x+=2)for(let z=-23;z<=23;z+=2)
    addTile("floor-tile|in","floor-tile",{tint:0x4d5d6e,shadow:false},x,-.1,z,0,1,1,1);
  const ceilSet=getTileSet("ceiling-tile|in","ceiling-tile",{tint:0x323c47,shadow:false});
  box(ceilSet.fallback,18,3.5,0,98,.16,50,mat(0x11161d,1),false);
  for(let x=-28;x<=64;x+=4)for(let z=-22;z<=22;z+=4)
    addTile("ceiling-tile|in","ceiling-tile",{tint:0x323c47,shadow:false},x,3.4,z,0,2,1,2);
  // 走廊牆腳板（plating 模型磚）
  const trimSet=getTileSet("plating|trim","plating",{tint:0x47755c,shadow:false});
  // 踢腳板唔可以橫過門口（之前成塊綠色 plating 擋住校務處等所有房門下半截）
  const TRIM_DOOR_X=[-22,-7,7,22,36,48,60];
  [-3.76,3.76].forEach(z=>{for(let x=-29;x<=65;x+=2){
    if(TRIM_DOOR_X.some(dx=>Math.abs(x-dx)<1.5))continue;
    addTile("plating|trim","plating",{tint:0x47755c,shadow:false},x,0,z,Math.PI/2,1,.92,1);}});
  // 濕地面反光片（平價粗糙度對比：電筒照落去有水痕反光）
  const wetMat=new THREE.MeshStandardMaterial({color:0x10161e,roughness:.14,metalness:.22,
    transparent:true,opacity:.42,envMapIntensity:.9});
  [[-18,.8,5,2.2],[-2,-1,4,1.8],[12,.6,4.5,2],[26,-.8,4,1.7],[40,.7,5,2.1],[54,-.6,4.5,1.9],
   [-22,-12,4,2.4],[7,12,4,2.2],[48,10,5,2.6],[36,-14,4,2.2]].forEach(p=>{
    const wet=new THREE.Mesh(new THREE.CircleGeometry(1,22),wetMat);
    wet.rotation.x=-Math.PI/2;wet.position.set(p[0],.028,p[1]);
    wet.scale.set(p[2]/2,p[3]/2,1);wet.receiveShadow=true;scene.add(wet);
  });

  /* ---- 牆：全部 Building Kit 牆磚模型 ---- */
  const TINT_IN=0x77879a,TINT_OUT=0x66798e,TINT_COR=0x7d8b74;
  // 外牆（窗磚交替）+ 二樓外牆（校門望過去有高度）
  wallRun(-30,-20.25,30,-20.25,{pattern:"window",variant:"out",tint:TINT_OUT,fallbackColor:0x39434e});
  wallRun(-30,20.25,30,20.25,{pattern:"window",variant:"out",tint:TINT_OUT,fallbackColor:0x39434e});
  wallRun(-30,-20.25,30,-20.25,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  wallRun(-30,20.25,30,20.25,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  // 西面校舍門面：大門口（doorway 磚放大）+ 兩邊窗牆 + 二樓
  wallRun(-30.25,-20,-30.25,-3.5,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(-30.25,3.5,-30.25,20,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(-30.25,-3.5,-30.25,3.5,{model:"wall-doorway",tileW:7,gap:3.15,variant:"out",tint:TINT_OUT});
  wallRun(-30.25,-20,-30.25,20,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  // 舊東牆 = 新翼入口：走廊大門口 + 電腦室/洗手間相通門（追逐環路）
  wallRun(30.25,-20,30.25,-14.2,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(30.25,-14.2,30.25,-9.8,{model:"wall-doorway",tileW:4.4,gap:1.98,variant:"in",tint:TINT_IN});
  wallRun(30.25,-9.8,30.25,-4.4,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(30.25,4.4,30.25,9.8,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(30.25,9.8,30.25,14.2,{model:"wall-doorway",tileW:4.4,gap:1.98,variant:"in",tint:TINT_IN});
  wallRun(30.25,14.2,30.25,20,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(30.25,-4.4,30.25,4.4,{model:"wall-doorway",tileW:8.8,gap:4.0,variant:"out",tint:TINT_OUT});
  wallRun(30.25,-20,30.25,20,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  signBoard(29.95,3.02,0,-Math.PI/2,2.6,.55,(g,w,h)=>{
    g.fillStyle="#160a0c";g.fillRect(0,0,w,h);g.strokeStyle="#d9a441";g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
    g.fillStyle="#ffd76a";g.font="bold 62px sans-serif";g.textAlign="center";g.fillText("新翼 EAST WING →",w/2,h/2+22);
  },0x5a3a2c);
  /* ---- 新翼（東翼擴建）：x 30..66，z -24..24，6 間新房 + 長走廊 ---- */
  wallRun(30,-24.25,66,-24.25,{pattern:"window",variant:"out",tint:TINT_OUT,fallbackColor:0x39434e});
  wallRun(30,24.25,66,24.25,{pattern:"window",variant:"out",tint:TINT_OUT,fallbackColor:0x39434e});
  wallRun(30,-24.25,66,-24.25,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  wallRun(30,24.25,66,24.25,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  wallRun(30.25,-24,30.25,-20,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(30.25,20,30.25,24,{pattern:"window",variant:"out",tint:TINT_OUT});
  // 新翼東牆：最終逃生門
  wallRun(66.25,-24,66.25,-2.2,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(66.25,2.2,66.25,24,{pattern:"window",variant:"out",tint:TINT_OUT});
  wallRun(66.25,-2.2,66.25,2.2,{model:"wall-doorway",tileW:4.4,variant:"out",tint:TINT_OUT});
  wallRun(66.25,-24,66.25,24,{pattern:"window",variant:"out",tint:TINT_OUT,y0:3.4,collider:false});
  // 新翼走廊牆 + 房門口
  [-4,4].forEach(z=>{
    [[30,33.8],[38.2,45.8],[50.2,57.8],[62.2,66]].forEach(seg=>
      wallRun(seg[0],z,seg[1],z,{variant:"cor",tint:TINT_COR,fallbackColor:0x46525f}));
    [36,48,60].forEach(dx=>
      wallRun(dx-2.2,z,dx+2.2,z,{model:"wall-doorway",tileW:4.4,gap:1.98,variant:"cor",tint:TINT_COR,fallbackColor:0x46525f}));
  });
  // 新翼房間間隔牆（相通門做環路）
  [42,54].forEach(x=>{
    [-14,14].forEach(cz=>{
      const zA=cz<0?-24:4,zB=cz<0?-4:24;
      wallRun(x,zA,x,cz-2.2,{variant:"in",tint:TINT_IN});
      wallRun(x,cz+2.2,x,zB,{variant:"in",tint:TINT_IN});
      wallRun(x,cz-2.2,x,cz+2.2,{model:"wall-doorway",tileW:4.4,gap:1.98,variant:"in",tint:TINT_IN});
    });
  });
  // 走廊牆 + 課室門口磚
  [-4,4].forEach(z=>{
    [[-30,-24.2],[-19.8,-9.2],[-4.8,4.8],[9.2,19.8],[24.2,30]].forEach(seg=>
      wallRun(seg[0],z,seg[1],z,{variant:"cor",tint:TINT_COR,fallbackColor:0x46525f}));
    [-22,-7,7,22].forEach(dx=>
      wallRun(dx-2.2,z,dx+2.2,z,{model:"wall-doorway",tileW:4.4,gap:1.98,variant:"cor",tint:TINT_COR,fallbackColor:0x46525f}));
    const roomNames=north0=>north0?
      [["圖書館","LIBRARY","#d9a441"],["音樂室","MUSIC","#b07dff"],["科學實驗室","SCIENCE LAB","#39d5e8"],["電腦室","COMPUTER","#6a9dff"]]:
      [["課室 1A","CLASS 1A","#5dd98a"],["美術室","ART ROOM","#ff7ac2"],["校務處","OFFICE · 保險絲","#ffd23c"],["洗手間","TOILETS","#3ce8c9"]];
    [-22,-7,7,22].forEach((dx,i)=>{
      const north=z<0,rn=roomNames(north)[i];
      signBoard(dx,2.92,z+(north?.28:-.28),north?0:Math.PI,1.9,.46,(g,w,h)=>{
        g.fillStyle="#10141c";g.fillRect(0,0,w,h);g.strokeStyle=rn[2];g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
        g.fillStyle="#f5eee0";g.font="bold 56px sans-serif";g.textAlign="center";
        g.fillText(rn[0],w/2,62);
        g.fillStyle=rn[2];g.font="bold 30px sans-serif";g.fillText(rn[1],w/2,104);
      });
      // 互動雙葉房門：撳互動開/閂；電腦室係藍鎖門
      makeDoor(dx,z,"x",rn[0],{swing:north?-1:1,lock:(north&&dx===22)?"blue":null});
    });
  });
  // 課室間隔牆：西/中兩道有相通門（追逐環路，房唔再係死胡同）；東翼間隔牆封死，靠閘/通風管
  [-14.5,0].forEach(x=>{
    [-12,12].forEach(cz=>{
      const zA=cz<0?-20:4,zB=cz<0?-4:20;
      wallRun(x,zA,x,cz-2.2,{variant:"in",tint:TINT_IN});
      wallRun(x,cz+2.2,x,zB,{variant:"in",tint:TINT_IN});
      wallRun(x,cz-2.2,x,cz+2.2,{model:"wall-doorway",tileW:4.4,gap:1.98,variant:"in",tint:TINT_IN});
      makeDoor(x,cz,"z","相通門",{swing:1});
      signBoard(x-.28,2.55,cz,-Math.PI/2,1.5,.4,(g,w,h)=>{
        g.fillStyle="#10141c";g.fillRect(0,0,w,h);g.strokeStyle="#5dd98a";g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);
        g.fillStyle="#bff5d2";g.font="bold 48px sans-serif";g.textAlign="center";g.fillText("相通門 →",w/2,h/2+17);
      });
      signBoard(x+.28,2.55,cz,Math.PI/2,1.5,.4,(g,w,h)=>{
        g.fillStyle="#10141c";g.fillRect(0,0,w,h);g.strokeStyle="#5dd98a";g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);
        g.fillStyle="#bff5d2";g.font="bold 48px sans-serif";g.textAlign="center";g.fillText("← 相通門",w/2,h/2+17);
      });
    });
  });
  wallRun(14.5,-20,14.5,-4,{variant:"in",tint:TINT_IN});
  wallRun(14.5,4,14.5,20,{variant:"in",tint:TINT_IN});
  /* ---- 新翼房門 + 門牌（校長室紅鎖 / 飯堂黃鎖 / 醫務室綠鎖） ---- */
  const EAST_ROOMS=[
    {x:36,z:-14,name:"課室 2A",en:"CLASS 2A",color:"#5dd98a"},
    {x:48,z:-14,name:"校長室",en:"PRINCIPAL · 紅門",color:"#ff4438",lock:"red"},
    {x:60,z:-14,name:"樓梯間",en:"STAIRS · 雜物",color:"#c9a86a"},
    {x:36,z:14,name:"飯堂",en:"CANTEEN · 黃門",color:"#ffd23c",lock:"yellow"},
    {x:48,z:14,name:"禮堂",en:"GYM HALL",color:"#ff9a3c"},
    {x:60,z:14,name:"醫務室",en:"NURSE · 綠門",color:"#4dff88",lock:"green"}
  ];
  EAST_ROOMS.forEach(rd=>{
    const north=rd.z<0,dz=north?-4:4;
    makeDoor(rd.x,dz,"x",rd.name,{swing:north?-1:1,lock:rd.lock||null});
    signBoard(rd.x,2.92,dz+(north?.28:-.28),north?0:Math.PI,2.1,.46,(g,w,h)=>{
      g.fillStyle="#10141c";g.fillRect(0,0,w,h);g.strokeStyle=rd.color;g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
      g.fillStyle="#f5eee0";g.font="bold 56px sans-serif";g.textAlign="center";g.fillText(rd.name,w/2,62);
      g.fillStyle=rd.color;g.font="bold 30px sans-serif";g.fillText(rd.en,w/2,104);
    });
  });
  // 新翼相通門 + 舊翼接新翼相通門
  [42,54].forEach(x=>[-14,14].forEach(cz=>makeDoor(x,cz,"z","相通門",{swing:1})));
  makeDoor(30.25,-12,"z","電腦室相通門",{swing:1});
  makeDoor(30.25,12,"z","洗手間相通門",{swing:1});

  /* ---- 校門區：鐵欄 + 閘門模型 + 磚柱 + 燈籠 + 校名牌 ---- */
  fenceRun(-36,-20,-36,-2.1);
  fenceRun(-36,2.1,-36,20);
  fenceRun(-56,-20,-30,-20);
  fenceRun(-56,20,-30,20);
  fenceRun(-56,-20,-56,20);
  [-2.45,2.45].forEach(z=>{
    addProp("column",-36,0,z,0,3.15,"h",{tint:0xb07a5e,fallbackColor:0x5d4038});
    addProp("lantern-glass",-36,3.18,z,0,.58,"h",{emissive:0xffa63c,emissiveIntensity:1.2,shadow:false,fallbackColor:0xffc93c});
    colliders.push({minX:-36.45,maxX:-35.55,minZ:z-.45,maxZ:z+.45});
  });
  // 兩扇開住嘅鐵閘門模型
  // 閘門開到盡貼住圍欄內側（唔擋入口），碰撞同可見鐵板一致
  [3.15,-3.15].forEach(z=>{
    addProp("iron-fence",-35.55,0,z,Math.PI/2,2.5,"h",{tint:0xaab8c4,stretch:[.7,1,1],fallbackColor:0x2c343c});
    colliders.push({minX:-35.78,maxX:-35.32,minZ:z-1,maxZ:z+1});
  });
  signBoard(-36,2.82,0,-Math.PI/2,3.55,.66,(g,w,h)=>{
    g.fillStyle="#1c0709";g.fillRect(0,0,w,h);g.strokeStyle="#d9a441";g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
    g.fillStyle="#ffd76a";g.font="bold 46px serif";g.textAlign="center";
    g.fillText("夜校 NIGHT SCHOOL",w/2,h/2+17);
  },0x7a2a24);
  const gateLight=new THREE.PointLight(0xffb45e,15,15,1.7);gateLight.position.set(-36,3.4,0);scene.add(gateLight);gateLightObj=gateLight;
  flickerLights.push({light:gateLight,base:15,seed:4.2});
  // 校舍門面招牌 + 大鐘
  signBoard(-30.62,4.55,0,-Math.PI/2,5.2,.95,(g,w,h)=>{
    g.fillStyle="#160a0c";g.fillRect(0,0,w,h);g.strokeStyle="#d9a441";g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
    g.fillStyle="#f5eee0";g.font="bold 76px serif";g.textAlign="center";
    g.fillText("夜 校",w/2-70,h/2+27);
    g.fillStyle="#ff4438";g.font="bold 44px sans-serif";g.fillText("23:59",w/2+150,h/2+16);
  },0x5a3a2c);
  signBoard(-30.62,2.95,0,-Math.PI/2,3.4,.55,(g,w,h)=>{
    g.fillStyle="#0d2a18";g.fillRect(0,0,w,h);g.fillStyle="#4dff88";
    g.font="bold 54px sans-serif";g.textAlign="center";g.fillText("入 口  ENTRANCE",w/2,h/2+19);
  },0x2c4a38);
  // 入口開住嘅雙門板模型
  addProp("door-panel",-29.88,0,2.62,0,2.12,"h",{tint:0x7fae8e,fallbackColor:0x1d4a30});
  addProp("door-panel",-29.88,0,-2.62,0,2.12,"h",{tint:0x7fae8e,fallbackColor:0x1d4a30});
  for(let i=0;i<3;i++)addProp("path-stone",-31.6-i*1.1,.015,0,Math.PI/2,1.7,"w",{tint:0x7d8894,shadow:false});

  /* ---- 校門外 / 前院：街燈、樹、灌木、長椅、指示牌（全部模型） ---- */
  // 前院/校門街燈：Ali 俾嘅 street_light_lamp 模型（黑柱 + 白燈罩，啞面），閃爍暖光
  const lampGlowTex=canvasTex(128,128,c=>{const gr=c.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,"rgba(255,205,120,.95)");gr.addColorStop(.4,"rgba(255,170,80,.3)");
    gr.addColorStop(1,"rgba(255,170,80,0)");c.fillStyle=gr;c.fillRect(0,0,128,128);});
  [[-43,3.3],[-43,-3.3],[-33.6,3.3],[-33.6,-3.3]].forEach((p,i)=>{
    addProp("street-light",p[0],0,p[1],p[1]>0?Math.PI:0,3.9,"h",
      {emissive:0xffc06a,emissiveIntensity:1.25,emissiveWhiteOnly:true,fallbackColor:0x2c3138,shadow:false});
    colliders.push({minX:p[0]-.3,maxX:p[0]+.3,minZ:p[1]-.3,maxZ:p[1]+.3});
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:lampGlowTex,transparent:true,
      depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));
    glow.scale.set(1.9,1.9,1);glow.position.set(p[0],3.52,p[1]);scene.add(glow);
    const pl=new THREE.PointLight(0xffc06a,11,14,1.7);pl.position.set(p[0],3.5,p[1]);scene.add(pl);
    flickerLights.push({light:pl,base:11,seed:i*9.1+2});
  });
  const treeSpots=[[-42,7.5,"tree-oak",6.2],[-42,-7.5,"tree-pine",6.8],[-40,13,"tree-pine",6],
    [-40,-13,"tree-oak",5.6],[-38,17.5,"tree-oak",6.4],[-38,-17.5,"tree-pine",6.2],
    [-33,8.5,"tree-oak",5.4],[-33,-8.5,"tree-pine",5.8],[-32,15,"tree-pine",6],
    [-32,-15,"tree-oak",5.8],[-45.5,16,"tree-oak",6.6],[-45.5,-16,"tree-pine",6.4],
    [-50,9,"tree-pine",7.5],[-50,-9,"tree-oak",7],[-41,23,"tree-oak",7],[-41,-23,"tree-pine",7.4],
    [-34,23,"tree-pine",6.8],[-34,-23,"tree-oak",7.2],[72,10,"tree-pine",7],[72,-10,"tree-oak",7],
    [-52,15,"tree-oak",6.8],[-52,-15,"tree-pine",6.8],[-46,17,"tree-pine",6.2],[-46,-17,"tree-oak",6.2]];
  treeSpots.forEach((t,i)=>{
    addProp(t[2],t[0],0,t[1],i*1.37,t[3],"h",{tint:0x5d7a5e,fallbackColor:0x1e3320,shadow:false});
    if(t[0]>-56&&t[0]<-30&&Math.abs(t[1])<20)
      colliders.push({minX:t[0]-.42,maxX:t[0]+.42,minZ:t[1]-.42,maxZ:t[1]+.42});
  });
  [[-31.3,6],[-31.3,-6],[-31.3,10.5],[-31.3,-10.5],[-31.3,15],[-31.3,-15],
   [-35.2,5.5],[-35.2,-5.5],[-44,5.8],[-44,-5.8],[-40,3.1],[-40,-3.1]].forEach((p,i)=>
    addProp("bush",p[0],0,p[1],i*.9,.95,"h",{tint:0x4d7050,fallbackColor:0x1e3320,shadow:false}));
  [[-40.5,4.9,Math.PI],[-40.5,-4.9,0],[-34,5.2,Math.PI]].forEach(p=>{
    addProp("bench-out",p[0],0,p[1],p[2],1.05,"h",{fallbackColor:0x5d4a33});
    colliders.push({minX:p[0]-.82,maxX:p[0]+.82,minZ:p[1]-.46,maxZ:p[1]+.46});
  });
  addProp("signpost",-37.6,0,3.1,-Math.PI/2,1.35,"h",{fallbackColor:0x5d4a33});
  colliders.push({minX:-37.85,maxX:-37.35,minZ:2.85,maxZ:3.35});
  addProp("pumpkin",-35.4,0,-3.1,0,.52,"h",{emissive:0x7a3c00,emissiveIntensity:.9});
  colliders.push({minX:-35.7,maxX:-35.1,minZ:-3.4,maxZ:-2.8});
  addProp("pumpkin",-44.8,0,3.4,.7,.44,"h",{emissive:0x7a3c00,emissiveIntensity:.9});
  colliders.push({minX:-45.05,maxX:-44.55,minZ:3.15,maxZ:3.65});
  // 前院路標：吉祥物海報貼校舍門面（鮮色 = 入口方向）
  signBoard(-30.62,1.95,6.2,-Math.PI/2,1.15,1.5,(g,w,h)=>drawMascotPoster(g,w,h,"歡迎返夜校","WELCOME BACK","#0e7a6a"),0x8a7a5e);

  /* ---- 房間：每間有自己身份/地標/燈光（圖書館/音樂室/實驗室/電腦室/課室/美術室/校務處/洗手間）
     比例基準：門 2.12m、枱面 .75m、椅背 .92m、櫃 1.82m、天花 3.4m；碰撞盒同模型尺寸一致 ---- */
  const ROOM_DEFS=[
    {x:-22,z:-12,type:"library", chalk:["借書唔還，校長嚟搵","保持安靜，佢聽得到"],rug:0x8a5a3a,lamp:0xffd9a0},
    {x:-7, z:-12,type:"music",   chalk:["唔好彈最後一個音","佢跟住節拍行"],rug:0x6a3a8a,lamp:0xb07dff},
    {x:7,  z:-12,type:"science", chalk:["危險化學品，唔好掂","通風管喺後牆"],rug:0x1e6a72,lamp:0x39d5e8},
    {x:22, z:-12,type:"computer",chalk:["23:59 之後唔好開機","佢喺螢幕入面望你"],rug:0x2c4a8a,lamp:0x6a9dff},
    {x:-22,z:12, type:"class",   chalk:["放學後唔好留喺學校","唔好回頭…"],rug:0x4a7a4a,lamp:0xbfd4e6},
    {x:-7, z:12, type:"art",     chalk:["幅畫入面嗰個唔係我","唔好望佢對眼"],rug:0xa83a72,lamp:0xff7ac2},
    {x:7,  z:12, type:"office",  chalk:["保險絲放喺枱面","東翼閘電源喺走廊"],rug:0x8a742c,lamp:0xffd23c},
    {x:22, z:12, type:"toilet",  chalk:["鏡入面嗰個慢半拍","唔好敲最後一格"],rug:0x1e7a6a,lamp:0x3ce8c9}
  ];
  function solidBox(x,z,hx,hz,sight){
    const c={minX:x-hx,maxX:x+hx,minZ:z-hz,maxZ:z+hz};
    colliders.push(c);if(sight)sightBlockers.push(c);return c;
  }
  function deskAt(x,z,face,opts){
    opts=opts||{};
    /* 兩款 Sketchfab 原版書枱輪換（barism09 / renderedbyzhai），兩款都連埋椅，
       唔再加獨立椅模型。barism09 模型本身斜咗 ~43°，要轉返正；
       renderedbyzhai 椅喺 -Z 邊，要轉 180° 先係學生面向黑板。 */
    const chinese=Math.abs(Math.round(x*3+z*5))%2===0;
    if(chinese)addProp("desk2",x,0,z,face+Math.PI,.85,"h",opts.tint?{tint:opts.tint}:{tint:0xe6ded2});
    else addProp("desk",x,0,z,face-.75,1,"h",opts.tint?{tint:opts.tint}:{tint:0xe6ded2});
    solidBox(x,z,.5,.54);
    const dz=face===0?-.18:.18; // 枱面喺學生對面嗰邊
    if(opts.laptop)addProp("laptop",x-.2,.75,z+dz,face,.5,"w",{emissive:0x1c3a5e,emissiveIntensity:.9,shadow:false});
    if(opts.books)addProp("books",x+.35,.75,z+dz,face+.3,.4,"w",{shadow:false});
    if(opts.candle)addProp("candle",x+.45,.75,z+dz,0,.3,"h",{emissive:0xff9a3c,emissiveIntensity:1.2,shadow:false});
  }
  function tableAt(x,z,face,opts){
    opts=opts||{};
    addProp("table",x,0,z,face,.78,"h",opts.tint?{tint:opts.tint}:{});
    solidBox(x,z,1.02,.55);
  }
  function bookcaseAt(x,z,face){
    addProp("bookcase",x,0,z,face,1.85,"h",{});
    solidBox(x,z,.46,.3,true);
  }
  ROOM_DEFS.forEach((rd,ri)=>{
    const north=rd.z<0,face=north?0:Math.PI,bz=north?-19.95:19.95;
    // 黑板貼實後牆 + 每間房自己嘅粉筆字
    addProp("plating",rd.x,.92,bz,Math.PI/2,1.9,"h",
      {tint:0x2e6a4c,stretch:[1,1,1.85],fallbackColor:0x1d3329,shadow:false});
    const chalk=canvasTex(512,128,(g)=>{g.fillStyle="#1d3329";g.fillRect(0,0,512,128);
      g.fillStyle="rgba(230,240,235,.85)";g.font="30px sans-serif";g.fillText(rd.chalk[0],26,54);
      g.font="21px sans-serif";g.fillStyle="rgba(230,240,235,.55)";g.fillText(rd.chalk[1],26,94);});
    const bp=new THREE.Mesh(new THREE.PlaneGeometry(6.7,1.68),new THREE.MeshBasicMaterial({map:chalk}));
    bp.position.set(rd.x,1.87,bz+(north?.14:-.14));if(!north)bp.rotation.y=Math.PI;scene.add(bp);
    addProp("rug",rd.x,.035,rd.z,ri%2?Math.PI/2:0,4.6,"w",{tint:rd.rug,shadow:false,fallbackColor:0x333333});
    addProp("ceiling-fan",rd.x,3.38,rd.z,0,1.8,"w",{shadow:false,fallbackColor:0x39434e});
    // 房燈：有燈罩模型先有光（motivated lighting），顏色 = 房間身份
    addProp("lamp-ceiling",rd.x,2.92,rd.z,0,.48,"h",{emissive:rd.lamp,emissiveIntensity:1,shadow:false,fallbackColor:0xdfe8ee});
    if(ri%2===0){
      const pl=new THREE.PointLight(rd.lamp,4.5,11,1.8);pl.position.set(rd.x,2.85,rd.z);scene.add(pl);
      flickerLights.push({light:pl,base:4.5,seed:ri*7.7+3});
    }
    const tz=north?-17.6:17.6;
    if(rd.type!=="toilet"&&rd.type!=="library"){
      tableAt(rd.x,tz,face);
      addProp("computer",rd.x-.45,.79,tz+(north?-.18:.18),face,.62,"w",{emissive:0x1c3a2a,emissiveIntensity:.8,shadow:false});
      addProp("keyboard",rd.x-.45,.79,tz+(north?.22:-.22),face,.5,"w",{shadow:false});
      addProp("books",rd.x+.62,.79,tz,face+.4,.42,"w",{shadow:false});
    }
    // 書櫃貼後牆（背貼牆，唔浮空）；洗手間/音樂室用其他地標代替
    if(rd.type!=="toilet"&&rd.type!=="music")
      [-5.9,5.9].forEach(off=>bookcaseAt(rd.x+off,north?-19.72:19.72,face));
    addProp("coat-rack",rd.x-6.3,0,north?-5.3:5.3,0,1.75,"h",{shadow:false});
    solidBox(rd.x-6.3,north?-5.3:5.3,.3,.3);
    addProp("plant",rd.x+6.3,0,north?-5.3:5.3,0,1.05,"h",{shadow:false});
    solidBox(rd.x+6.3,north?-5.3:5.3,.22,.22);

    if(rd.type==="library"){
      // 地標：兩張長閱讀枱 + 四面書櫃牆
      [-3.4,3.4].forEach(off=>{
        tableAt(rd.x+off,rd.z,face);
        addProp("books",rd.x+off-.5,.79,rd.z,face+.2,.45,"w",{shadow:false});
        addProp("candle",rd.x+off+.55,.79,rd.z,0,.32,"h",{emissive:0xff9a3c,emissiveIntensity:1.2,shadow:false});
        [-.6,.6].forEach(co=>{
          addProp("chair",rd.x+off+co,0,rd.z+.95,Math.PI,.92,"h",{shadow:false});
          solidBox(rd.x+off+co,rd.z+.95,.23,.23);
          addProp("chair",rd.x+off+co,0,rd.z-.95,0,.92,"h",{shadow:false});
          solidBox(rd.x+off+co,rd.z-.95,.23,.23);
        });
      });
      [-6.55,6.55].forEach(off=>[-3.4,3.4].forEach(dz=>{
        addProp("bookcase",rd.x+off,0,rd.z+dz,off<0?Math.PI/2:-Math.PI/2,1.85,"h",{});
        solidBox(rd.x+off,rd.z+dz,.3,.46,true);
      }));
    }else if(rd.type==="music"){
      // 地標：半圓椅陣 + 鮮色音箱箱
      for(let i=0;i<7;i++){
        const a=Math.PI*(.15+.7*i/6),cx=rd.x+Math.cos(a)*3.6,cz=rd.z+Math.sin(a)*3.2;
        addProp("chair",cx,0,cz,Math.atan2(rd.x-cx,rd.z-cz)+Math.PI,.92,"h",{shadow:false});
        solidBox(cx,cz,.23,.23);
      }
      [[-5.6,-3.4,0x6a2fb8],[5.6,-3.4,0xd92b31],[-5.6,3.4,0xffd23c],[5.6,3.4,0x19b8c9]].forEach(b=>{
        addProp("box",rd.x+b[0],0,rd.z+b[1],.3,.85,"h",{tint:b[2],fallbackColor:b[2]});
        solidBox(rd.x+b[0],rd.z+b[1],.32,.32);
      });
      deskAt(rd.x-1.8,rd.z+3.4,face,{books:true});
      deskAt(rd.x+1.8,rd.z+3.4,face,{laptop:true});
      // 舊鋼琴貼西牆（深色殘舊木，啞面唔反光）
      // 鋼琴貼西牆但避開相通門（門喺 rd.z 中心，鋼琴移去北段）
      addProp("piano",rd.x-5.9,0,rd.z-4.8,Math.PI/2,1.28,"h",{tint:0xcbbca6,fallbackColor:0x2a1d12});
      solidBox(rd.x-5.9,rd.z-4.8,.48,1.1,true);
    }else if(rd.type==="science"){
      // 地標：三張實驗長枱 + 燭光燒瓶
      [-3.6,0,3.6].forEach((off,i)=>{
        tableAt(rd.x,rd.z+off,face,{tint:0xb8c4cf});
        addProp("candle",rd.x-.7,.79,rd.z+off,0,.34,"h",{emissive:0x39d5e8,emissiveIntensity:1.3,shadow:false});
        addProp("laptop",rd.x+.35,.79,rd.z+off,face,.5,"w",{emissive:0x1c3a5e,emissiveIntensity:.9,shadow:false});
        addProp("books",rd.x+.85,.79,rd.z+off,face-.3,.4,"w",{shadow:false});
      });
      [[-5.8,3.4,0x2fae62],[5.8,3.4,0xff8c1a]].forEach(b=>{
        addProp("box",rd.x+b[0],0,rd.z+b[1],.2,.7,"h",{tint:b[2],fallbackColor:b[2]});
        solidBox(rd.x+b[0],rd.z+b[1],.27,.27);
      });
      // 人體骨模型（企喺實驗室東北角支架上面，慢慢自己轉…）
      labSkeleton=addProp("skeleton",rd.x+5.3,.14,rd.z-4.4,-2.25,1.7,"h",{tint:0xf2ead8,fallbackColor:0xcfc4a8});
      const skBase=new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,.14,18),mat(0x2c3138,.95));
      skBase.position.set(rd.x+5.3,.07,rd.z-4.4);skBase.receiveShadow=true;scene.add(skBase);
      const skPole=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.5,8),mat(0x3a4048,.8));
      skPole.position.set(rd.x+5.3,.85,rd.z-4.4);scene.add(skPole);
      solidBox(rd.x+5.3,rd.z-4.4,.36,.36,true);
    }else if(rd.type==="computer"){
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)
        deskAt(rd.x-3.6+i*3.6,rd.z-3.4+j*3.4,face,{laptop:true});
    }else if(rd.type==="class"){
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        if(i===1&&j===1)continue; // 中央留空：追逐時有得繞
        deskAt(rd.x-3.6+i*3.6,rd.z-3.4+j*3.4,face,{books:(i+j)%2===0,laptop:(i+j)%3===0});
      }
    }else if(rd.type==="art"){
      [[-3.4,-2.6],[3.4,-2.6],[-3.4,2.6],[3.4,2.6]].forEach((o,i)=>{
        tableAt(rd.x+o[0],rd.z+o[1],face);
        addProp("box",rd.x+o[0]-.45,.79,rd.z+o[1],i*.6,.42,"h",
          {tint:[0xd92b31,0xffd23c,0x2f55c4,0xff7ac2][i],fallbackColor:0xd92b31,shadow:false});
        addProp("pumpkin",rd.x+o[0]+.5,.79,rd.z+o[1],i,.36,"h",
          {tint:[0xff7ac2,0x19b8c9,0xffd23c,0x7dff5d][i],fallbackColor:0xff7ac2,shadow:false});
      });
    }else if(rd.type==="office"){
      // 地標：保險絲枱（青色保險絲放枱面）+ 文件箱
      tableAt(7,15.7,face);
      deskAt(rd.x-3.6,rd.z-2.6,face,{laptop:true});
      deskAt(rd.x+3.6,rd.z-2.6,face,{books:true});
      [[-5.8,3.2],[5.8,3.2],[-5.8,4.1]].forEach((b,i)=>{
        addProp("box",rd.x+b[0],0,rd.z+b[1],i*.4,.68,"h",{});
        solidBox(rd.x+b[0],rd.z+b[1],.26,.26);
      });
      addProp("box",rd.x+5.8,.68,rd.z+3.2,-.3,.55,"h",{});
    }else if(rd.type==="toilet"){
      // 地標：儲物櫃做廁格 + 洗手枱
      [19.85,20.77,21.69,22.61,23.53,24.45].forEach(x=>{
        addProp("locker",x,0,19.68,Math.PI,1.82,"h",{tint:0x1e7a6a,fallbackColor:0x14504a});
      });
      solidBox(22.15,19.68,2.78,.3,true);
      [18.2,25.8].forEach(x=>{
        tableAt(x,5.6,face,{tint:0xd8e4ea});
        addProp("candle",x-.6,.79,5.6,0,.3,"h",{emissive:0x3ce8c9,emissiveIntensity:1.1,shadow:false});
      });
      deskAt(rd.x-3.6,rd.z,face,{chair:false});
      deskAt(rd.x+3.6,rd.z,face,{chair:false});
    }
  });
  /* ---- 新翼 6 間房佈置（每間有地標） ---- */
  EAST_ROOMS.forEach((rd,ri)=>{
    const north=rd.z<0,face=north?0:Math.PI,bz=north?-23.95:23.95;
    addProp("rug",rd.x,.035,rd.z,ri%2?Math.PI/2:0,5.2,"w",
      {tint:[0x4a7a4a,0x7a1d22,0x5a4a32,0x8a742c,0x2c4a8a,0x1e7a6a][ri],shadow:false,fallbackColor:0x333333});
    addProp("lamp-ceiling",rd.x,2.92,rd.z,0,.48,"h",
      {emissive:new THREE.Color(rd.color).getHex(),emissiveIntensity:1,shadow:false,fallbackColor:0xdfe8ee});
    if(ri%2===0){
      const pl=new THREE.PointLight(new THREE.Color(rd.color).getHex(),4.5,12,1.8);
      pl.position.set(rd.x,2.85,rd.z);scene.add(pl);
      flickerLights.push({light:pl,base:4.5,seed:ri*11.3+5});
    }
    signBoard(rd.x,2.1,bz+(north?.16:-.16),north?0:Math.PI,3.4,.8,(g,w,h)=>{
      g.fillStyle="#1d3329";g.fillRect(0,0,w,h);g.fillStyle="rgba(230,240,235,.88)";
      g.font="bold 54px sans-serif";g.textAlign="center";
      g.fillText(["2A 班規：唔好夜晚返嚟","校長唔喺度。真係唔喺度？","二樓封鎖，唔好上","今日餐單：唔好食","禮堂缺口，唔好跌落去","瞓低休息，佢會嚟探你"][ri],w/2,h/2+19);
    },0x2c4a38);
    if(rd.name==="課室 2A"){
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        if(i===1&&j===1)continue;
        deskAt(rd.x-3.4+i*3.4,rd.z-4.6+j*4.6,face,{books:(i+j)%2===0,laptop:(i+j)%3===1});
      }
      bookcaseAt(rd.x-5.2,north?-23.7:23.7,face);bookcaseAt(rd.x+5.2,north?-23.7:23.7,face);
    }else if(rd.name==="校長室"){
      tableAt(rd.x,-20.6,face,{tint:0x6a3a2c});
      addProp("chair",rd.x,0,-21.7,0,.98,"h",{tint:0x7a1d22});
      solidBox(rd.x,-21.7,.26,.26);
      addProp("computer",rd.x-.45,.79,-20.75,face,.62,"w",{emissive:0x3a0d0d,emissiveIntensity:.9,shadow:false});
      addProp("candle",rd.x+.7,.79,-20.6,0,.34,"h",{emissive:0xff4438,emissiveIntensity:1.3,shadow:false});
      bookcaseAt(rd.x-5.2,-23.7,face);bookcaseAt(rd.x+5.2,-23.7,face);
      // 保險箱（密碼紙開，入面有逃生匙）
      safeMesh=addProp("box",44.6,0,-22.9,.15,1.05,"h",{tint:0x39434e,fallbackColor:0x22262c});
      solidBox(44.6,-22.9,.5,.5,true);
      signBoard(44.6,1.55,-23.85,0,1.5,.45,(g,w,h)=>{
        g.fillStyle="#10141c";g.fillRect(0,0,w,h);g.strokeStyle="#ffd23c";g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
        g.fillStyle="#ffd76a";g.font="bold 58px sans-serif";g.textAlign="center";g.fillText("保險箱 SAFE",w/2,h/2+21);
      },0x39434e);
      addProp("coffin",52.8,0,-21.5,.4,2.1,"w",{});
      solidBox(52.8,-21.5,.55,.95,true);
    }else if(rd.name==="樓梯間"){
      // 樓梯地標：石級上到封鎖嘅二樓門
      for(let i=0;i<8;i++){
        const step=box(scene,63.9,0.14+i*.27,-21.5+i*1.05,3.4,.28,1.1,mat(0x4a5560,.95));
        step.receiveShadow=true;
      }
      solidBox(63.9,-17.8,1.75,4.4,true);
      signBoard(63.9,3.0,-13.4,Math.PI,2.2,.55,(g,w,h)=>{
        g.fillStyle="#1c0709";g.fillRect(0,0,w,h);g.fillStyle="#ff7b7b";
        g.font="bold 58px sans-serif";g.textAlign="center";g.fillText("二樓封鎖",w/2,h/2+21);
      },0x7a2a24);
      [[56.5,-20],[56.5,-18.6],[58,-8],[64,-7]].forEach((b,i)=>{
        addProp("box",b[0],0,b[1],i*.5,.78,"h",{});
        solidBox(b[0],b[1],.34,.34);
      });
      addProp("trashcan",55.2,0,-6.2,0,.68,"h",{tint:0x8fa5b5});solidBox(55.2,-6.2,.22,.22);
      addProp("locker",55.4,0,-22.8,0,1.82,"h",{tint:0x6a5a32,fallbackColor:0x4a3d22});
      solidBox(55.4,-22.8,.45,.3,true);
    }else if(rd.name==="飯堂"){
      [[-3.6,-4.6],[2.6,-4.6],[-3.6,.2],[2.6,.2],[-3.6,5],[2.6,5]].forEach(o=>{
        tableAt(rd.x+o[0],rd.z+o[1],face,{tint:0xd8c9a8});
        [-.6,.6].forEach(co=>{
          addProp("chair",rd.x+o[0]+co,0,rd.z+o[1]+.95,Math.PI,.92,"h",{shadow:false});
          solidBox(rd.x+o[0]+co,rd.z+o[1]+.95,.23,.23);
        });
        addProp("pumpkin",rd.x+o[0],.79,rd.z+o[1],o[0],.34,"h",{tint:0xff8c1a,fallbackColor:0xff8c1a,shadow:false});
      });
      tableAt(rd.x,22.6,face,{tint:0xb8c4cf});
      addProp("box",rd.x-2.6,0,22.6,.3,.8,"h",{tint:0xd92b31,fallbackColor:0xd92b31});solidBox(rd.x-2.6,22.6,.34,.34);
      addProp("box",rd.x+2.6,0,22.6,-.2,.8,"h",{tint:0x2fae62,fallbackColor:0x2fae62});solidBox(rd.x+2.6,22.6,.34,.34);
    }else if(rd.name==="禮堂"){
      // 籃球架地標 + 長椅 + 缺口（要木板先過到去拎鎖匙）
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,3.1,10),mat(0x39434e,.8));
      pole.position.set(48,1.55,22.9);pole.castShadow=true;scene.add(pole);
      addProp("plating",48,2.75,22.75,Math.PI/2,1.05,"h",{tint:0xe8e4d8,stretch:[1,1,1.5],fallbackColor:0xd8d2c0,shadow:false});
      const hoop=new THREE.Mesh(new THREE.TorusGeometry(.34,.035,8,24),
        new THREE.MeshStandardMaterial({color:0xff6a1a,emissive:0x7a2c00,emissiveIntensity:.7,roughness:.6}));
      hoop.rotation.x=Math.PI/2;hoop.position.set(48,2.42,22.15);scene.add(hoop);
      solidBox(48,22.9,.3,.3,true);
      addProp("pumpkin",46.8,0,21.4,0,.5,"h",{tint:0xff6a1a,fallbackColor:0xff6a1a});
      solidBox(46.8,21.4,.26,.26);
      [[43.5,7,Math.PI/2],[52.5,7,-Math.PI/2],[43.5,11,Math.PI/2],[52.5,11,-Math.PI/2]].forEach(p=>{
        addProp("bench-out",p[0],0,p[1],p[2],.95,"h",{});
        solidBox(p[0],p[1],.42,.78);
      });
      // 缺口：黑色深坑 + 紅邊，木板未鋪之前過唔到
      const pit=new THREE.Mesh(new THREE.PlaneGeometry(11.6,1.7),new THREE.MeshBasicMaterial({color:0x010203}));
      pit.rotation.x=-Math.PI/2;pit.position.set(48,.045,17);scene.add(pit);
      [-.92,.92].forEach(dz=>{
        const edge=box(scene,48,.09,17+dz,11.6,.18,.16,mat(0x8f141b,.9),false);
        edge.receiveShadow=true;
      });
      signBoard(48,1.5,15.55,Math.PI,2.4,.55,(g,w,h)=>{
        g.fillStyle="#1c0709";g.fillRect(0,0,w,h);g.fillStyle="#ffb3ab";
        g.font="bold 54px sans-serif";g.textAlign="center";g.fillText("⚠ 缺口 · 要木板",w/2,h/2+20);
      },0x7a2a24);
      gapCollider={minX:42.2,maxX:53.8,minZ:16.15,maxZ:17.85,dynamic:true,disabled:false};
      colliders.push(gapCollider);
      plankBridge=box(scene,48,.1,17,1.5,.14,2.5,mat(0xb07a42,.92));
      plankBridge.visible=false;
    }else if(rd.name==="醫務室"){
      [[-3.6,-4.5],[3.6,-4.5],[-3.6,2.5],[3.6,2.5]].forEach(o=>{
        tableAt(rd.x+o[0],rd.z+o[1],face,{tint:0xe8f2f2});
        const pillow=box(scene,rd.x+o[0]-.62,.86,rd.z+o[1],.55,.16,.7,mat(0xf5f8f8,.95),false);
        pillow.receiveShadow=true;
        addProp("medkit",rd.x+o[0]+.55,.79,rd.z+o[1],.4,.4,"w",{fallbackColor:0xd8d8d8,shadow:false});
      });
      signBoard(rd.x,2.55,23.9,Math.PI,1.6,.9,(g,w,h)=>{
        g.fillStyle="#eef6f2";g.fillRect(0,0,w,h);g.fillStyle="#d92b31";
        g.fillRect(w/2-26,34,52,h-68);g.fillRect(70,h/2-26,w-140,52);
      },0x1e7a6a);
      bookcaseAt(rd.x-5.2,23.7,face);
      addProp("plant",rd.x+5.3,0,22.9,0,1.05,"h",{shadow:false});solidBox(rd.x+5.3,22.9,.22,.22);
    }
  });
  addProp("coffin",-26.5,0,16.8,.5,2.1,"w",{});
  addProp("candle",-25.2,0,15.6,0,.34,"h",{emissive:0xff9a3c,emissiveIntensity:1.1,shadow:false});
  addProp("candle",-27.6,0,15.4,0,.28,"h",{emissive:0xff9a3c,emissiveIntensity:1.1,shadow:false});
  colliders.push({minX:-27.6,maxX:-25.4,minZ:15.9,maxZ:17.7});
  addProp("pumpkin",26.8,0,-16.9,0,.5,"h",{emissive:0x7a3c00,emissiveIntensity:.9});
  addProp("box",-28.6,0,-3.25,.3,.68,"h",{});
  addProp("box",-28.5,.68,-3.3,-.2,.55,"h",{});
  solidBox(-28.6,-3.25,.3,.3);
  addProp("trashcan",28.7,0,3.35,0,.68,"h",{tint:0x8fa5b5});
  solidBox(28.7,3.35,.22,.22);
  addProp("trashcan",-14.9,0,-3.35,0,.68,"h",{tint:0x8fa5b5});
  solidBox(-14.9,-3.35,.22,.22);
  addProp("plant",-29,0,3.3,0,1.1,"h",{});
  solidBox(-29,3.3,.24,.24);
  addProp("plant",29,0,-3.3,0,1.1,"h",{});
  solidBox(29,-3.3,.24,.24);
  // 走廊長椅貼牆（bench-out 真比例：高 .95m、長 1.53m），唔擋閘同電源箱路線
  [[-20,3.42,Math.PI],[25.5,-3.42,0]].forEach(p=>{
    addProp("bench-out",p[0],0,p[1],p[2],.95,"h",{});
    solidBox(p[0],p[1],.78,.42);
  });
  // 舊輪椅（走廊西段貼南牆）：冇人推，自己慢慢郁…
  const wcGroup=addProp("wheelchair",-24.5,0,2.95,-Math.PI/2+.15,.95,"h",{tint:0xdcd6ca,fallbackColor:0x4a4238});
  wheelchairState={group:wcGroup,baseX:-24.5,z:2.95,collider:solidBox(-24.5,2.95,.5,.42,true)};wheelchairState.collider.dynamic=true;
  // CCTV：走廊三個角位，紅燈閃，鏡頭慢慢跟住你轉（原版鏡頭向 +Z，同追蹤角度一致）
  [[-28.6,-3.55],[12.6,3.55],[28.6,-3.55],[44,-3.55],[62,3.55]].forEach((c,i)=>{
    const g=addProp("cctv",c[0],2.58,c[1],0,.55,"w",{tint:0xe8ecef,fallbackColor:0x2c3138,shadow:false});
    const ledMat=new THREE.MeshStandardMaterial({color:0x550000,emissive:0xff2222,emissiveIntensity:2.4,roughness:.5});
    const led=new THREE.Mesh(new THREE.SphereGeometry(.035,10,10),ledMat);
    led.position.set(.05,.32,.26);g.add(led);
    cctvUnits.push({group:g,ledMat:ledMat,x:c[0],z:c[1],phase:i*1.7});
  });
  // 走廊柱：視線遮斷 + 追逐繞柱位，三區唔同色做路標
  [[-14.5,0x47755c],[0,0x8a742c],[20,0x8a3a3a],[42,0x2c5a8a],[54,0x6a2fb8]].forEach(c=>{
    [-3.3,3.3].forEach(z=>{
      addProp("column",c[0],0,z,0,3.4,"h",{tint:c[1],fallbackColor:0x39434e});
      solidBox(c[0],z,.5,.5,true);
    });
  });
  // 地面路標箭咀（引導唔靠牆）：入口/校務處/電源箱/東翼閘/出口
  function floorDecal(x,z,text,color,rotZ){
    const tex=canvasTex(512,128,(g)=>{
      g.fillStyle="rgba(8,12,16,.88)";g.fillRect(0,0,512,128);
      g.strokeStyle=color;g.lineWidth=7;g.strokeRect(6,6,500,116);
      g.fillStyle=color;g.font="bold 58px sans-serif";g.textAlign="center";
      g.fillText(text,256,84);
    });
    const geo=new THREE.PlaneGeometry(2.6,.65);geo.rotateX(-Math.PI/2);
    const m=new THREE.Mesh(geo,
      new THREE.MeshBasicMaterial({map:tex,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));
    m.rotation.y=rotZ==null?-Math.PI/2:rotZ;m.position.set(x,.035,z);scene.add(m);
  }
  floorDecal(-27.2,0,"入學校 →","#5dd98a");
  floorDecal(7,2.55,"校務處 ↓ 保險絲","#ffd23c");
  floorDecal(11.6,-2.55,"⚡ 電源箱 ↑","#39d5e8");
  floorDecal(12.7,.9,"東翼閘 →","#ff6a5e");
  floorDecal(32.5,0,"新翼 →","#ffd76a");
  floorDecal(48,-2.55,"校長室 ↑ 紅門","#ff7b7b");
  floorDecal(48,2.55,"禮堂 ↓ 缺口","#ffb03a");
  floorDecal(62.5,0,"逃生門 →","#5dd98a");

  // 儲物櫃（模型）
  [[-27,3.5],[-17,-3.5],[-11,3.5],[3,-3.5],[11,3.5],[17,-3.5],[26,3.5],
   [31.5,-3.5],[41,3.5],[53,-3.5],[62,3.5]].forEach(row=>{
    const x=row[0],z=row[1];
    for(let k=0;k<3;k++)
      addProp("locker",x+k*.88,0,z,z<0?0:Math.PI,1.82,"h",{tint:0x3d5c80,fallbackColor:0x2a4258});
    const lc={minX:x-.45,maxX:x+2.21,minZ:z-.28,maxZ:z+.28};
    colliders.push(lc);sightBlockers.push(lc);
  });
  /* ---- 匿櫃位（Granny 式：入櫃偷望，佢冇見到你入去就會跟甩） ---- */
  [[-26.12,3.5],[-16.12,-3.5],[3.88,-3.5],[11.88,3.5],[17.88,-3.5],[26.88,3.5],
   [32.38,-3.5],[41.88,3.5],[53.88,-3.5],[62.88,3.5]].forEach(p=>{
    const north=p[1]<0;
    hideSpots.push({x:p[0],z:p[1],exitX:p[0],exitZ:north?-2.45:2.45,faceYaw:north?Math.PI:0});
    signBoard(p[0],2.28,p[1]+(north?-.22:.22),north?0:Math.PI,.92,.3,(g,w,h)=>{
      g.fillStyle="#0d2a18";g.fillRect(0,0,w,h);g.fillStyle="#4dff88";
      g.font="bold 52px sans-serif";g.textAlign="center";g.fillText("匿 櫃 HIDE",w/2,h/2+19);
    },0x2c4a38);
  });

  /* ---- 吉祥物海報 + 鮮色玩具（Poppy 式：越鮮色越唔對路） ---- */
  const mascotPosters=[
    [-18.5,-3.7,0,"校長抱抱你","LONG ARMS, BIG HUG","#2745a8"],
    [-4,3.7,Math.PI,"唔好跑呀","HE CAN HEAR YOU","#d92b31"],
    [11,-3.7,0,"笑一個啦","SMILE FOR PRINCIPAL","#e8a812"],
    [18.5,3.7,Math.PI,"佢喺度等你","DON'T BLINK","#6a2fb8"],
    [-29.95,-2.85,Math.PI/2,"歡迎返夜校","WELCOME BACK","#0e7a6a"],
    [29.95,-8,-Math.PI/2,"放學唔好走","STAY FOREVER","#c2187a"],
    [40,-3.7,0,"新翼冇鬼","TRUST ME","#0e7a6a"],
    [56,3.7,Math.PI,"逃生門喺前面","ALMOST THERE","#d92b31"]
  ];
  mascotPosters.forEach(p=>{
    signBoard(p[0],1.95,p[1],p[2],1.15,1.5,(g,w,h)=>drawMascotPoster(g,w,h,p[3],p[4],p[5]),0x8a7a5e);
  });
  const toyDefs=[
    [-26.8,-6.4,0xd92b31],[-26.8,-6.4,0xffd23c],[-11.8,16.8,0x2f55c4],
    [3.2,-16.8,0x2fae62],[11.8,6.4,0xff7ac2],[18.2,-6.4,0xff8c1a],
    [26.8,16.8,0x6a2fb8],[-18.2,6.4,0x19b8c9]
  ];
  toyDefs.forEach((t,i)=>{
    const stacked=i===1;
    addProp("box",t[0],stacked?.62:0,t[1],i*.7,stacked?.52:.62,"h",
      {tint:t[2],fallbackColor:t[2],shadow:false});
    addProp("pumpkin",t[0]+.85,0,t[1]+.35,i,.42,"h",
      {tint:[0xff7ac2,0x19b8c9,0xffd23c,0x7dff5d][i%4],fallbackColor:0xff7ac2,shadow:false});
    if(!stacked)solidBox(t[0],t[1],.3,.3);
    solidBox(t[0]+.85,t[1]+.35,.22,.22);
    if(i%3===0)toySpots.push({x:t[0],z:t[1]});
  });

  /* ---- 東翼電源閘 + 保險絲 + 電源箱（Poppy 式機關門） ---- */
  [-3,-1,1,3].forEach(z=>{
    const g=addProp("iron-fence",14.5,0,z,Math.PI/2,2.75,"h",
      {tint:0xb8c4cf,stretch:[.64,1,1],fallbackColor:0x39434e});
    gateMeshes.push(g);
  });
  addProp("plating",14.5,2.72,0,Math.PI/2,.5,"h",
    {tint:0xd92b31,stretch:[1,1,8],fallbackColor:0x8f141b,shadow:false});
  signBoard(14.18,2.35,0,-Math.PI/2,3.2,.55,(g,w,h)=>{
    g.fillStyle="#1c0709";g.fillRect(0,0,w,h);g.strokeStyle="#ffd23c";g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);
    g.fillStyle="#ffd76a";g.font="bold 54px sans-serif";g.textAlign="center";
    g.fillText("東翼閘 · 需要保險絲",w/2,h/2+20);
  },0x7a2a24);
  gateCollider={minX:14.3,maxX:14.7,minZ:-4,maxZ:4,disabled:false,dynamic:true};
  colliders.push(gateCollider);
  // 電源箱（閘西邊走廊牆）
  addProp("plating",panelPos.x,.72,-3.7,Math.PI/2,.95,"h",
    {tint:0xe8a812,stretch:[1,1,.72],fallbackColor:0xa8741a,shadow:false});
  signBoard(panelPos.x,1.98,-3.7,0,1.25,.42,(g,w,h)=>{
    g.fillStyle="#141005";g.fillRect(0,0,w,h);g.fillStyle="#ffd23c";
    g.font="bold 56px sans-serif";g.textAlign="center";g.fillText("⚡ 電源箱",w/2,h/2+20);
  },0x6a4a12);
  // 保險絲（南面校務處，青色發光）
  fuseMesh=addProp("key",7,.8,15.7,.6,.58,"w",
    {emissive:0x19d8e8,emissiveIntensity:1.15,tint:0x9fefff,fallbackColor:0x19d8e8,shadow:false});
  const fuseGlowTex=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,"rgba(80,230,255,.9)");gr.addColorStop(.45,"rgba(30,180,230,.32)");gr.addColorStop(1,"rgba(30,180,230,0)");
    g.fillStyle=gr;g.fillRect(0,0,128,128);});
  fuseGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:fuseGlowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  fuseGlow.scale.set(2,2,1);fuseGlow.position.set(7,.95,15.7);scene.add(fuseGlow);
  signBoard(7,2.25,19.95,Math.PI,1.7,.45,(g,w,h)=>{
    g.fillStyle="#04222a";g.fillRect(0,0,w,h);g.fillStyle="#6ff2ff";
    g.font="bold 54px sans-serif";g.textAlign="center";g.fillText("校務處 · 保險絲",w/2,h/2+19);
  },0x14505e);

  /* ---- 通風管捷徑（北面兩間課室互通，爬嗰陣好嘈） ---- */
  const ventDefs=[
    {x:7,z:-19.55,exitX:7,exitZ:-18.55,destX:22,destZ:-18.55},
    {x:22,z:-19.55,exitX:22,exitZ:-18.55,destX:7,destZ:-18.55}
  ];
  ventDefs.forEach(v=>{
    addProp("plating",v.x,.32,-19.92,Math.PI/2,1.05,"h",
      {tint:0x19b8c9,stretch:[1,1,1.25],fallbackColor:0x14505e,shadow:false});
    signBoard(v.x,1.72,-19.95,0,1.65,.45,(g,w,h)=>{
      g.fillStyle="#04222a";g.fillRect(0,0,w,h);g.strokeStyle="#19d8e8";g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);
      g.fillStyle="#6ff2ff";g.font="bold 52px sans-serif";g.textAlign="center";
      g.fillText("通風管 VENT →",w/2,h/2+19);
    },0x14505e);
    ventSpots.push(v);
  });

  /* ---- 捕獸夾（踩中：啪一聲，佢即刻知你喺邊） ---- */
  const trapDefs=[[-18,2.5],[-2,-2.6],[10,2.6],[18,-2.5],[24.5,2.4],[-25,-8.5],[3,8.5],
    [36,-2.5],[52,2.5],[62,-2.6],[48,10],[57,-8]];
  trapDefs.forEach((p,ti)=>{
    const g=new THREE.Group();g.position.set(p[0],.03,p[1]);g.rotation.y=ti*.83;scene.add(g);
    const steel=new THREE.MeshStandardMaterial({color:0x707a84,roughness:.66,metalness:.4});
    const darkSteel=new THREE.MeshStandardMaterial({color:0x323a42,roughness:.74,metalness:.35});
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.42,.46,.07,20),darkSteel);
    base.position.y=.035;base.receiveShadow=true;g.add(base);
    const plate=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.045,16),
      new THREE.MeshStandardMaterial({color:0x9aa6b0,roughness:.58,metalness:.45,emissive:0x222a33,emissiveIntensity:.5}));
    plate.position.y=.09;g.add(plate);
    const jaws=[];
    [-1,1].forEach(side=>{
      const pivot=new THREE.Group();pivot.position.set(0,.08,side*.34);g.add(pivot);
      const arc=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,8,20,Math.PI),steel);
      arc.rotation.x=Math.PI/2;arc.rotation.z=side>0?0:Math.PI;arc.position.z=-side*.02;
      arc.castShadow=true;pivot.add(arc);
      for(let i=0;i<7;i++){
        const a=(i/6)*Math.PI;
        const tooth=new THREE.Mesh(new THREE.ConeGeometry(.032,.15,6),steel);
        tooth.position.set(Math.cos(a)*.36,.07,-side*Math.sin(a)*.36+side*.34-side*.34);
        tooth.position.z=-side*(Math.sin(a)*.36)+ (side>0?0:0);
        tooth.rotation.x=side>0?-.5:.5;pivot.add(tooth);
      }
      pivot.rotation.x=side*1.18; // 張開貼地
      jaws.push({pivot:pivot,side:side});
    });
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.025,6,28),
      new THREE.MeshStandardMaterial({color:0xd92b31,emissive:0x8f141b,emissiveIntensity:.8,roughness:.6}));
    ring.rotation.x=Math.PI/2;ring.position.y=.025;g.add(ring);
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.16,.022,6,14),darkSteel);
    chain.rotation.x=Math.PI/2;chain.position.set(.55,.04,.3);g.add(chain);
    trapMeshes.push({group:g,jaws:jaws,x:p[0],z:p[1],sprung:false,resetT:0,anim:0});
  });

  /* ---- 長臂校長雕像（唔望住佢，佢就郁） ---- */
  addProp("table",statueState.x,0,statueState.z,0,.42,"h",{tint:0x5a6470,fallbackColor:0x39434e});
  signBoard(statueState.x,.24,statueState.z-.58,Math.PI,1.1,.3,(g,w,h)=>{
    g.fillStyle="#10141c";g.fillRect(0,0,w,h);g.fillStyle="#c9d6e8";
    g.font="bold 48px sans-serif";g.textAlign="center";g.fillText("唔好眨眼",w/2,h/2+17);
  },0x39434e);
  statueAvatar=makeAvatar("ghost",true,null,null,{statue:true});
  statueAvatar.group.position.set(statueState.x,.42,statueState.z);
  statueAvatar.group.rotation.y=Math.PI/2;
  statueAvatar.group.visible=false;
  statueCollider={minX:statueState.x-.46,maxX:statueState.x+.46,minZ:-.46,maxZ:.46,disabled:true,dynamic:true};
  colliders.push(statueCollider);sightBlockers.push(statueCollider);

  // 海報 + 走廊大鐘（plating 模型底板 + 文字面）
  const posterTexts=[["校規","夜晚唔准留校"],["小心","走廊唔好跑"],["通知","5 條鎖匙已遺失"],["警告","聽到腳步聲即刻匿埋"]];
  posterTexts.forEach((p,i)=>{
    const x=[-18,-11,11,18][i],z=i%2?3.7:-3.7; // 避開門口位，唔好貼住門邊擋路
    signBoard(x,1.95,z,z>0?Math.PI:0,1,1.35,(g,w,h)=>{
      g.fillStyle=i%2?"#d8d2c0":"#c8d4dc";g.fillRect(0,0,w,h);
      g.strokeStyle="#8c1d22";g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);
      g.fillStyle="#8c1d22";g.font="bold 118px sans-serif";g.textAlign="center";g.fillText(p[0],w/2,190);
      g.fillStyle="#222";g.font="bold 52px sans-serif";
      const mid=Math.ceil(p[1].length/2);
      g.fillText(p[1].slice(0,mid),w/2,320);g.fillText(p[1].slice(mid),w/2,395);
      g.fillStyle="#8c1d22";g.font="bold 40px sans-serif";g.fillText("— 夜校校務處 —",w/2,h-70);
    },0x8a7a5e);
  });
  signBoard(0,2.72,-3.7,0,.92,.92,(g,w,h)=>{
    g.fillStyle="#e8e4d8";g.beginPath();g.arc(w/2,h/2,w/2-8,0,7);g.fill();
    g.strokeStyle="#222";g.lineWidth=10;g.stroke();
    g.lineWidth=13;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2,54);
    g.moveTo(w/2,h/2);g.lineTo(w/2+86,h/2+34);g.stroke();
    g.fillStyle="#8c1d22";g.font="bold 44px sans-serif";g.textAlign="center";g.fillText("23:59",w/2,h-58);
  },0x4a3a2c);

  // 走廊天花燈模型 + 閃爍燈光
  [-22,-7,7,22,36,48,60].forEach((x,i)=>{
    addProp("lamp-ceiling",x,2.92,0,0,.48,"h",{emissive:0xbfd4e6,emissiveIntensity:.85,shadow:false,fallbackColor:0xdfe8ee});
    const pl=new THREE.PointLight(0x8fb2d4,10,15,1.7);pl.position.set(x,3.1,0);scene.add(pl);
    flickerLights.push({light:pl,base:10,seed:i*17.3});
  });

  // 最終逃生門（新翼東端）：封板 + 電源箱 + 逃生匙鎖，逐步解開
  exitDoorMesh=addProp("door",66.02,0,0,-Math.PI/2,2.65,"h",{tint:0x5da87a,fallbackColor:0x1d4a30});
  signBoard(65.78,3.02,0,-Math.PI/2,2.3,.58,(g,w,h)=>{
    g.fillStyle="#0a2e18";g.fillRect(0,0,w,h);g.fillStyle="#4dff88";
    g.font="bold 76px sans-serif";g.textAlign="center";g.fillText("逃生門 EXIT",w/2,h/2+27);
  },0x2c4a38);
  exitLight=new THREE.PointLight(0x2eff70,11,12,1.6);exitLight.position.set(64.4,2.6,0);scene.add(exitLight);
  // 封板（鎚仔打爛）
  boardsMesh=new THREE.Group();boardsMesh.position.set(65.72,0,0);scene.add(boardsMesh);
  [-.75,0,.75].forEach((dz,i)=>{
    const b=box(boardsMesh,0,.75+i*.62,dz,.14,.42,2.5,mat(0x8a6a42,.95));
    b.rotation.x=(i-1)*.14;
  });
  boardsCollider={minX:65.45,maxX:66.05,minZ:-1.35,maxZ:1.35,dynamic:true,disabled:false};
  colliders.push(boardsCollider);sightBlockers.push(boardsCollider);
  signBoard(65.6,2.35,0,-Math.PI/2,2.2,.5,(g,w,h)=>{
    g.fillStyle="#1c1408";g.fillRect(0,0,w,h);g.fillStyle="#ffb03a";
    g.font="bold 56px sans-serif";g.textAlign="center";g.fillText("封板 · 要鎚仔",w/2,h/2+20);
  },0x6a4a12);
  // 逃生門電源箱（士巴拿維修）
  addProp("plating",powerPanelPos.x,.72,-3.7,Math.PI/2,.95,"h",
    {tint:0x39d5e8,stretch:[1,1,.72],fallbackColor:0x14505e,shadow:false});
  signBoard(powerPanelPos.x,1.98,-3.7,0,1.7,.42,(g,w,h)=>{
    g.fillStyle="#04222a";g.fillRect(0,0,w,h);g.fillStyle="#6ff2ff";
    g.font="bold 50px sans-serif";g.textAlign="center";g.fillText("逃生門電源 · 要士巴拿",w/2,h/2+18);
  },0x14505e);
  buildQuestItems();

  // 鎖匙（金色模型）+ 電池燈（提燈模型）
  const keyGlowTex=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,"rgba(255,205,80,.85)");gr.addColorStop(.45,"rgba(255,170,40,.32)");gr.addColorStop(1,"rgba(255,170,40,0)");
    g.fillStyle=gr;g.fillRect(0,0,128,128);});
  KEY_POS.forEach(p=>{
    const g=addProp("key",p[0],.95,p[1],0,.62,"w",{emissive:0xffaa00,emissiveIntensity:.85,fallbackColor:0xffc93c,shadow:false});
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:keyGlowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    glow.scale.set(2.1,2.1,1);glow.position.set(p[0],1.15,p[1]);scene.add(glow);
    keyMeshes.push({group:g,light:glow,x:p[0],z:p[1],taken:false});
  });
  BAT_POS.forEach(p=>{
    const g=addProp("lantern",p[0],.04,p[1],0,.52,"h",{emissive:0xffb84d,emissiveIntensity:.75,fallbackColor:0x2fae62,shadow:false});
    batteryMeshes.push({group:g,x:p[0],z:p[1],taken:false});
  });
  // 撬棍（美術室西牆邊）+ 鎖住嘅木箱（電腦室東北角，入面有金幣）
  crowbarMesh={group:addProp("crowbar",-12.8,.03,12,.7,.66,"w",{tiltX:-Math.PI/2,tint:0xece4e4,fallbackColor:0x8a2a2a,shadow:false}),x:-12.8,z:12,taken:false};
  crateMesh={group:addProp("box",28.4,0,-16.9,.25,.92,"h",{tint:0x8a6a42,fallbackColor:0x5d4a33}),x:28.4,z:-16.9,opened:false};
  solidBox(28.4,-16.9,.42,.42,true);
  // 錄音機（圖書館閱讀枱面）：撳嚟聽上一手留低嘅錄音
  recorderMesh={group:addProp("recorder",-18.6,.79,-11.55,.5,.26,"w",{tiltX:-Math.PI/2,tint:0xf0f0f0,fallbackColor:0x22262c,shadow:false}),x:-18.6,z:-11.55};
  // 對講機（校務處枱面）：執到之後，佢行近會沙沙聲警告你
  walkieMesh={group:addProp("walkie",10.6,.79,9.15,-.4,.34,"h",{tint:0xe8e8e8,fallbackColor:0x22262c,shadow:false}),x:10.6,z:9.15,taken:false};
  // 醫療包：校務處 / 課室 1A / 電腦室各一個
  [[7,13.9],[-22,6.8],[22,-6.6],[36,18.5],[60,14]].forEach(p=>{
    const g=addProp("medkit",p[0],.03,p[1],.4,.44,"w",{emissive:0x3a0d0d,emissiveIntensity:.5,fallbackColor:0xd8d8d8,shadow:false});
    medkitMeshes.push({group:g,x:p[0],z:p[1],taken:false});
  });

  flash=new THREE.SpotLight(torchOf(save.torch).color,115,38,.53,.55,1.3);
  flash.castShadow=qualityTier>0;
  flash.shadow.mapSize.set(qualityTier===2?1024:768,qualityTier===2?1024:768);
  flash.shadow.bias=-.00018;flash.shadow.normalBias=.035;
  flash.shadow.camera.near=.4;flash.shadow.camera.far=34;
  flashTarget=new THREE.Object3D();scene.add(flashTarget);flash.target=flashTarget;scene.add(flash);
}
