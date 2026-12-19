/* 夜校 Night School v7 — v6 script#5「商店 UI」（v6 第 4471–4525 行原樣拆出，classic script、global 共享，載入順序同 v6 一致） */
"use strict";
/* ================= 商店 UI ================= */
const COIN_SVG='<svg class="coin-ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#d9a441" stroke="#8a6408" stroke-width="2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#ffe89a" stroke-width="1.6"/></svg>';
function renderShop(){
  refreshCoins();
  const sg=$("skinGrid");sg.innerHTML="";
  SKINS.forEach(sk=>{
    const owned=save.skins.includes(sk.id),equipped=save.skin===sk.id;
    const d=document.createElement("div");
    d.className="shop-item"+(equipped?" equipped":"")+(owned?"":" locked");
    const thumb=thumbs[sk.model];
    d.innerHTML=(equipped?'<div class="badge">使用中</div>':"")+
      '<div class="pv">'+(thumb?'<img alt="'+sk.name+' 模型預覽" src="'+thumb+'">':'<span style="color:#a99a83;font-size:13px;align-self:center">模型載入中…</span>')+'</div>'+
      '<div class="nm">'+sk.name+'</div><div class="pr">'+(owned?"已擁有":COIN_SVG+sk.price+" 金幣")+'</div>';
    const b=document.createElement("button");
    b.textContent=equipped?"使用中 ✓":owned?"裝備":"解鎖";
    b.className=equipped?"on":owned?"":"buy";
    b.onclick=()=>{
      audio();
      if(equipped)return;
      if(!owned){
        if(save.coins<sk.price){toast("金幣唔夠！贏一局 +100，拎鎖匙 +20。");tone(200,.2,"square",.12);return;}
        save.coins-=sk.price;save.skins.push(sk.id);toast("解鎖咗「"+sk.name+"」！");sPickup();
      }
      save.skin=sk.id;persist();renderShop();refreshShowcase();updateMenuPreview();
      if(G.mode==="mp")mpSyncSelf(true);
    };
    d.appendChild(b);sg.appendChild(d);
  });
  const tg=$("torchGrid");tg.innerHTML="";
  TORCHES.forEach(t=>{
    const owned=save.torches.includes(t.id),equipped=save.torch===t.id;
    const d=document.createElement("div");
    d.className="shop-item"+(equipped?" equipped":"")+(owned?"":" locked");
    const thumb=thumbs["torch-"+t.id];
    d.innerHTML=(equipped?'<div class="badge">使用中</div>':"")+
      '<div class="pv" style="background:radial-gradient(circle at 50% 80%,'+t.css+'55,rgba(0,0,0,.25) 72%)">'+
      (thumb?'<img alt="'+t.name+' 提燈模型預覽" src="'+thumb+'">':'<span style="color:#a99a83;font-size:13px;align-self:center">模型載入中…</span>')+'</div>'+
      '<div class="nm">'+t.name+'</div><div class="pr">'+(owned?"已擁有":COIN_SVG+t.price+" 金幣")+'</div>';
    const b=document.createElement("button");
    b.textContent=equipped?"使用中 ✓":owned?"裝備":"解鎖";
    b.className=equipped?"on":owned?"":"buy";
    b.onclick=()=>{
      audio();
      if(equipped)return;
      if(!owned){
        if(save.coins<t.price){toast("金幣唔夠！贏一局 +100，拎鎖匙 +20。");tone(200,.2,"square",.12);return;}
        save.coins-=t.price;save.torches.push(t.id);toast("解鎖咗「"+t.name+"」電筒！");sPickup();
      }
      save.torch=t.id;persist();flash.color.setHex(t.color);renderShop();
    };
    d.appendChild(b);tg.appendChild(d);
  });
}
function showScr(id){["menuScr","shopScr","tutScr","lobbyScr","endScr"].forEach(s=>$(s).classList.toggle("hidden",s!==id));}
