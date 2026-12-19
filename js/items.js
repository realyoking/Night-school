/* 夜校 Night School v7 — v6 script#3「Piggy 任務物品」ITEM_DEFS / buildQuestItems（v6 第 1436–1472 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= Piggy 任務物品（彩色匙/工具/密碼紙，一次拎一件） ================= */
const ITEM_DEFS={
  redKey:{name:"紅匙",model:"key",fit:.55,mode:"w",color:0xff4438,pool:[[-26,-16],[-12,16],[3,-8],[18,8]]},
  blueKey:{name:"藍匙",model:"key",fit:.55,mode:"w",color:0x4da3ff,pool:[[-26,8],[-18,-16],[0,16],[33,-8]]},
  greenKey:{name:"綠匙",model:"key",fit:.55,mode:"w",color:0x4dff88,pool:[[-20,16],[-3,-16],[10,8],[48,8]]},
  yellowKey:{name:"黃匙",model:"key",fit:.55,mode:"w",color:0xffd23c,pool:[[-26,16],[5,16],[-14,-8],[12,-2.4]]},
  wrench:{name:"士巴拿",model:"crowbar",fit:.6,mode:"w",color:0xb8c4cf,pool:[[-18,8],[-7,-16],[12,16],[36,-18]]},
  plank:{name:"木板",model:"box",fit:.9,mode:"w",color:0xb07a42,pool:[[-26,-8],[0,-16],[22,16],[60,-18]]},
  hammer:{name:"鎚仔",model:"crowbar",fit:.58,mode:"w",color:0xe8a812,pool:[[-12,-16],[-20,8],[8,-6.6],[36,18]]},
  code:{name:"密碼紙",model:"books",fit:.45,mode:"w",color:0xf5eee0,pool:[[-22,-16],[-7,8],[18,-16],[44,-18]]},
  escapeKey:{name:"逃生匙",model:"key",fit:.68,mode:"w",color:0xffc93c,pool:[[46.2,-20.6]]}
};
function itemLabelSprite(name,colorHex){
  const tex=canvasTex(256,64,(g)=>{
    g.fillStyle="rgba(8,5,6,.82)";g.fillRect(28,8,200,48);
    g.strokeStyle="#"+new THREE.Color(colorHex).getHexString();g.lineWidth=4;g.strokeRect(28,8,200,48);
    g.fillStyle="#fff";g.font="bold 34px sans-serif";g.textAlign="center";g.fillText(name,128,44);
  });
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  s.scale.set(1.25,.31,1);return s;
}
function buildQuestItems(){
  Object.keys(ITEM_DEFS).forEach(kind=>{
    const def=ITEM_DEFS[kind];
    const g=addProp(def.model,0,.55,0,.6,def.fit,def.mode,
      {emissive:def.color,emissiveIntensity:.5,tint:0xffffff,fallbackColor:def.color,shadow:false,
       tiltX:kind==="wrench"||kind==="hammer"?-Math.PI/2:0});
    const label=itemLabelSprite(def.name,def.color);label.position.y=.62;g.add(label);
    const glowTex=canvasTex(128,128,(c)=>{const gr=c.createRadialGradient(64,64,0,64,64,64);
      gr.addColorStop(0,"rgba(255,255,255,.75)");gr.addColorStop(1,"rgba(255,255,255,0)");
      c.fillStyle=gr;c.fillRect(0,0,128,128);});
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:def.color,transparent:true,
      depthWrite:false,blending:THREE.AdditiveBlending}));
    glow.scale.set(1.7,1.7,1);glow.position.y=.15;g.add(glow);
    questItems.push({kind:kind,name:def.name,group:g,x:0,z:0,state:"hidden",carrier:null});
  });
}
